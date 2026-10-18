/* Commission engine: rule selection by specificity with conflict detection, eligibility with reason codes,
 * calculation, reconciliation against the existing ledger (adjustments, clawbacks, duplicates, payment before
 * approval) and per-beneficiary statements. Implements the docs in this repo. Pure functions. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Commission = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var VERSION = "calc-1.0";
  function day(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").trim()); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null; }
  function num(v) { if (v === "" || v === null || v === undefined) return null; var x = Number(String(v).replace(/,/g, "")); return x === x ? x : null; }
  function low(v) { return String(v == null ? "" : v).trim().toLowerCase(); }
  function yes(v) { return /^(true|yes|1|y|نعم)$/i.test(String(v || "").trim()); }
  function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function parseCSV(text) {
    var rows = [], row = [], f = "", q = false, s = String(text || "").replace(/^﻿/, "");
    for (var i = 0; i < s.length; i++) { var c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; } else f += c; }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ""; }); });
    if (!rows.length) return [];
    var h = rows[0].map(function (x) { return x.trim().toLowerCase(); });
    return rows.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { o[k] = (r[i] || "").trim(); }); return o; });
  }
  // rank: 1 contract override, 2 project+channel, 3 project, 4 channel, 5 beneficiary default
  function rank(r) {
    if (r.contract_scope) return 1;
    var p = !!r.project_scope, c = low(r.channel_scope) && low(r.channel_scope) !== "any";
    return p && c ? 2 : p ? 3 : c ? 4 : 5;
  }
  function selectRule(rules, tx, btype) {
    var d = day(tx.contract_date);
    var cand = rules.filter(function (r) {
      if (low(r.status) !== "active" || low(r.beneficiary_type) !== low(btype)) return false;
      if (r.contract_scope && r.contract_scope !== tx.contract_id) return false;
      if (r.project_scope && r.project_scope !== tx.project) return false;
      var ch = low(r.channel_scope); if (ch && ch !== "any" && ch !== low(tx.channel)) return false;
      var f = day(r.effective_from), t = day(r.effective_to);
      if (d !== null && f !== null && d < f) return false; if (d !== null && t !== null && d > t) return false;
      return true;
    });
    if (!cand.length) return { rule: null, code: "EXC-001" };
    var best = Math.min.apply(null, cand.map(rank)), top = cand.filter(function (r) { return rank(r) === best; });
    if (top.length > 1) return { rule: null, code: "EXC-002", conflict: top.map(function (r) { return r.rule_id; }) };
    return { rule: top[0], rank: best };
  }
  var BENEFICIARIES = [["Salesperson", "salesperson_id"], ["Broker", "broker_id"], ["Team", "team_id"]];
  function run(data, opts) {
    opts = opts || {}; var maxRate = opts.max_rate === undefined ? 0.10 : opts.max_rate;
    var rules = data.rules || [], txs = data.transactions || [], ledger = data.ledger || [];
    var lines = [], exceptions = [], adjustments = [];
    function ex(code, sev, ref, note) { exceptions.push({ code: code, severity: sev, ref: ref, note: note || "" }); }
    var seen = {};
    ledger.forEach(function (l) { var k = [l.contract_id, low(l.beneficiary_type), l.beneficiary_id, l.rule_id].join("|"); if (seen[k]) ex("EXC-008", "Critical", l.commission_id, "duplicate of " + seen[k]); else seen[k] = l.commission_id;
      if (low(l.payment_status) === "paid" && low(l.approval_status) !== "approved") ex("EXC-007", "Critical", l.commission_id); });
    txs.forEach(function (tx) {
      var net = num(tx.net_contract_value), coll = num(tx.collected_amount) || 0, cancelled = yes(tx.cancelled) || low(tx.contract_status) === "cancelled";
      var pct = net ? 100 * coll / net : 0;
      BENEFICIARIES.forEach(function (b) {
        var bid = tx[b[1]]; if (!bid) return;
        var L = { contract_id: tx.contract_id, project: tx.project || "", channel: tx.channel || "", beneficiary_type: b[0], beneficiary_id: bid, rule_id: "", rank: null, basis_type: "", basis: null, rate: null, amount: 0, eligibility: "", code: "", version: VERSION };
        var sel = selectRule(rules, tx, b[0]);
        if (!sel.rule) { L.eligibility = "On Hold"; L.code = sel.code === "EXC-002" ? "ELG-008" : "ELG-009"; ex(sel.code, sel.code === "EXC-002" ? "Critical" : "High", tx.contract_id + "/" + b[0], sel.conflict ? sel.conflict.join(" = ") : ""); lines.push(L); return; }
        var r = sel.rule; L.rule_id = r.rule_id; L.rank = sel.rank; L.basis_type = r.basis_type;
        var rate = num(r.commission_rate), fixed = num(r.fixed_amount), bt = low(r.basis_type);
        if (bt !== "fixed" && (rate === null || rate < 0 || rate > maxRate)) { L.eligibility = "On Hold"; L.code = "ELG-009"; ex("EXC-003", "Critical", r.rule_id, "rate " + r.commission_rate); lines.push(L); return; }
        var basis = bt === "collected" ? coll : bt === "fixed" ? null : net;
        if (bt !== "fixed" && (basis === null || !(net > 0))) { L.eligibility = "On Hold"; L.code = "ELG-009"; ex("EXC-004", "Critical", tx.contract_id); lines.push(L); return; }
        L.basis = basis; L.rate = bt === "fixed" ? null : rate; var amt = bt === "fixed" ? (fixed || 0) : basis * rate;
        var min = num(r.minimum_collection_pct) || 0;
        if (cancelled) { L.eligibility = "Ineligible"; L.code = "ELG-003"; }
        else if (low(tx.contract_status) && low(tx.contract_status) !== "active") { L.eligibility = "Ineligible"; L.code = "ELG-004"; }
        else if (b[0] === "Broker" && tx.broker_approved !== undefined && tx.broker_approved !== "" && !yes(tx.broker_approved)) { L.eligibility = "On Hold"; L.code = "ELG-005"; }
        else if (pct + 1e-9 < min) { L.eligibility = "Pending"; L.code = "ELG-002"; }
        else { L.eligibility = "Eligible"; L.code = "ELG-001"; }
        L.amount = round2(amt); L.collected_pct = pct;
        // reconcile with ledger
        var key = [tx.contract_id, low(b[0]), bid, r.rule_id].join("|"), led = ledger.filter(function (l) { return [l.contract_id, low(l.beneficiary_type), l.beneficiary_id, l.rule_id].join("|") === key; })[0];
        if (led) {
          L.ledger_id = led.commission_id; var old = num(led.calculated_amount) || 0, paid = low(led.payment_status) === "paid";
          if (cancelled && (low(led.approval_status) === "approved" || paid)) { ex("EXC-006", "High", led.commission_id); adjustments.push({ type: "clawback", ledger_id: led.commission_id, contract_id: tx.contract_id, beneficiary_id: bid, amount: -old, state: paid ? "Review Required" : "Offset Pending" }); }
          else if (Math.abs(old - L.amount) > 0.005 && L.eligibility === "Eligible") adjustments.push({ type: "adjustment", ledger_id: led.commission_id, contract_id: tx.contract_id, beneficiary_id: bid, amount: round2(L.amount - old), state: "Review Required" });
          L.ledger_paid = paid; L.ledger_approved = low(led.approval_status) === "approved";
        }
        lines.push(L);
      });
    });
    var stmt = {};
    lines.forEach(function (l) { var k = l.beneficiary_type + "|" + l.beneficiary_id, s = stmt[k] = stmt[k] || { beneficiary_type: l.beneficiary_type, beneficiary_id: l.beneficiary_id, eligible: 0, pending: 0, on_hold: 0, already_paid: 0, clawback: 0, payable: 0 };
      if (l.eligibility === "Eligible") { s.eligible += l.amount; if (l.ledger_paid) s.already_paid += l.amount; }
      else if (l.eligibility === "Pending") s.pending += l.amount; else if (l.eligibility === "On Hold") s.on_hold += l.amount; });
    adjustments.forEach(function (a) { if (a.type !== "clawback") return; Object.keys(stmt).forEach(function (k) { if (stmt[k].beneficiary_id === a.beneficiary_id) stmt[k].clawback += a.amount; }); });
    Object.keys(stmt).forEach(function (k) { var s = stmt[k]; s.payable = round2(Math.max(0, s.eligible - s.already_paid + s.clawback)); });
    var tot = { eligible: 0, pending: 0, on_hold: 0, clawback: 0, payable: 0 };
    Object.keys(stmt).forEach(function (k) { var s = stmt[k]; tot.eligible += s.eligible; tot.pending += s.pending; tot.on_hold += s.on_hold; tot.clawback += s.clawback; tot.payable += s.payable; });
    var sevOrder = { Critical: 0, High: 1, Medium: 2 }; exceptions.sort(function (a, b) { return sevOrder[a.severity] - sevOrder[b.severity] || (a.code < b.code ? -1 : 1); });
    return { lines: lines, exceptions: exceptions, adjustments: adjustments, statements: Object.keys(stmt).map(function (k) { return stmt[k]; }), totals: tot, version: VERSION };
  }
  var DEMO = {
    rules: "rule_id,rule_name,beneficiary_type,basis_type,commission_rate,fixed_amount,minimum_collection_pct,project_scope,channel_scope,contract_scope,effective_from,effective_to,status\nRULE-001,Direct sales default,Salesperson,Net Contract,0.0125,,10,,Direct,,2026-01-01,,Active\nRULE-002,Broker scheme,Broker,Net Contract,0.025,,10,,Indirect,,2026-01-01,,Active\nRULE-003,Team bonus on collections,Team,Collected,0.0025,,25,,Any,,2026-01-01,,Active\nRULE-004,Launch boost Demo Heights brokers,Broker,Net Contract,0.035,,10,Demo Heights,Indirect,,2026-03-01,2026-09-30,Active\nRULE-005,Salesperson indirect support,Salesperson,Fixed,,15000,10,,Indirect,,2026-01-01,,Active\nRULE-006,Approved override C-007,Broker,Net Contract,0.03,,10,,,DEMO-C-007,2026-01-01,,Active\nRULE-007,Duplicate Gardens rule A,Broker,Net Contract,0.02,,10,Demo Gardens,,,2026-01-01,,Active\nRULE-008,Duplicate Gardens rule B,Broker,Net Contract,0.022,,10,Demo Gardens,,,2026-01-01,,Active",
    transactions: "contract_id,project,channel,contract_date,net_contract_value,collected_amount,contract_status,cancelled,salesperson_id,broker_id,team_id,broker_approved\nDEMO-C-001,Demo Heights,Direct,2026-02-10,5000000,750000,Active,false,DEMO-S-001,,TEAM-EAST,\nDEMO-C-002,Demo Heights,Indirect,2026-04-05,8000000,400000,Active,false,DEMO-S-002,DEMO-B-001,TEAM-EAST,true\nDEMO-C-003,Demo Heights,Direct,2026-03-12,6000000,1800000,Cancelled,true,DEMO-S-001,,TEAM-EAST,\nDEMO-C-004,Demo Heights,Indirect,2026-05-20,7200000,1440000,Active,false,DEMO-S-003,DEMO-B-002,TEAM-EAST,true\nDEMO-C-005,Demo Gardens,Indirect,2026-06-02,9500000,1900000,Active,false,DEMO-S-004,DEMO-B-001,TEAM-WEST,true\nDEMO-C-006,Demo Bay,Indirect,2026-07-15,6600000,990000,Active,false,DEMO-S-002,DEMO-B-003,TEAM-WEST,false\nDEMO-C-007,Demo Bay,Indirect,2026-08-01,12000000,3000000,Active,false,DEMO-S-004,DEMO-B-002,TEAM-WEST,true\nDEMO-C-008,Demo Heights,Direct,2026-10-01,5400000,540000,Active,false,DEMO-S-003,,TEAM-EAST,",
    ledger: "commission_id,contract_id,beneficiary_type,beneficiary_id,rule_id,calculated_amount,approval_status,payment_status\nDEMO-COM-001,DEMO-C-001,Salesperson,DEMO-S-001,RULE-001,62500,Approved,Paid\nDEMO-COM-002,DEMO-C-003,Salesperson,DEMO-S-001,RULE-001,75000,Approved,Paid\nDEMO-COM-003,DEMO-C-004,Broker,DEMO-B-002,RULE-004,230400,Approved,Unpaid\nDEMO-COM-004,DEMO-C-004,Broker,DEMO-B-002,RULE-004,252000,Pending,Unpaid\nDEMO-COM-005,DEMO-C-002,Salesperson,DEMO-S-002,RULE-005,15000,Pending,Paid"
  };
  return { VERSION: VERSION, DEMO: DEMO, parseCSV: parseCSV, selectRule: selectRule, rank: rank, run: run, round2: round2 };
});
