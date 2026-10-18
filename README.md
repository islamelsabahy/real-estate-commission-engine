# Real Estate Commission Engine

A public-safe reference framework for calculating, approving, tracking, and auditing real-estate sales commissions.

This repository is designed around fictional examples only. It does not contain real company, project, employee, broker, customer, contract, or financial data.


## Live engine / المحرك التفاعلي

**Live:** https://islamelsabahy.github.io/real-estate-commission-engine/

The rules documented here now run as a working engine:

- **Rule selection by specificity** ([`01-business-rules/rule-priority.md`](01-business-rules/rule-priority.md)): contract override → project + channel → project → channel → beneficiary default, within effective dates. Two rules at the same rank raise `EXC-002` and nothing is chosen silently.
- **Eligibility with reason codes** ([`03-eligibility/reason-codes.md`](03-eligibility/reason-codes.md)): cancelled, inactive, broker not approved, collection threshold not reached.
- **Calculation** for net-contract, collected and fixed bases ([`02-calculation-engine`](02-calculation-engine)), rounded to two decimals at the end. Every line stores the rule, rank, basis, rate, amount, code and calculation version.
- **Ledger reconciliation:** recalculation differences become linked adjustments; commissions on cancelled contracts become clawbacks ([`05-clawbacks`](05-clawbacks)) without deleting the original. Duplicate commissions (`EXC-008`) and payment before approval (`EXC-007`) are flagged ([`07-exceptions`](07-exceptions)).
- **Per-beneficiary statements:** eligible, already paid, clawback, payable now, pending and on hold.
- **Editable CSV tables** (rules, contracts, existing ledger) or file upload. Demo data is designed to trigger every case. Arabic/English, CSV export, print. Optional AI layer: paste your own Anthropic API key to draft the monthly approval memo (the key is never stored).

Engine: `docs/app/commission.js`. Tests: `node tests/test_commission.js`, including the worked example from the calculation model (5,000,000 × 1.25% = 62,500).

## Core Capabilities

- Commission rule definition
- Rule effective dates
- Salesperson commissions
- Team commissions
- Broker commissions
- Eligibility conditions
- Collection-based milestones
- Approval workflow
- Payment status tracking
- Reversals and clawbacks
- Manual override governance
- Audit trail
- Exception handling
- Scenario testing

## Commission Lifecycle

```text
Transaction
   ↓
Rule Selection
   ↓
Basis Calculation
   ↓
Eligibility Check
   ↓
Commission Calculation
   ↓
Validation
   ↓
Approval
   ↓
Payable
   ↓
Paid
   ↓
Post-Payment Monitoring
   ↓
Clawback / Adjustment if required
```

## Key Formula

```text
Commission Amount = Eligible Basis Amount × Approved Commission Rate
```

## Guiding Principles

1. Every commission must reference an approved rule.
2. Rules must have effective dates.
3. Eligibility and calculation are separate steps.
4. Approval and payment are separate statuses.
5. Manual overrides require reason and approver.
6. Cancellation must trigger a re-evaluation.
7. Paid commissions must remain auditable after reversals.
8. No public sample may contain actual operational data.
9. All scenarios must be reproducible.
10. The engine should prefer deterministic calculations over free-text logic.

## Roadmap

- [x] Rule model
- [x] Calculation framework
- [x] Eligibility framework
- [x] Approval workflow
- [x] Clawback framework
- [x] Audit trail model
- [x] Exception catalog
- [x] Reporting KPIs
- [x] Fictional sample data
- [x] Test scenarios
- [ ] Runnable Python engine
- [ ] REST API
- [ ] Database schema
- [ ] Rules UI
- [ ] Approval dashboard
- [ ] Accounting integration adapter

## Author

Eng. Islam El-Sherbiny  
Real Estate Technology · ERP/Odoo · Digital Transformation · AI & Automation
