# Test Scenarios

## Scenario 1 — Eligible Direct Sale
Expected: calculate and mark eligible.

## Scenario 2 — Threshold Not Reached
Expected: eligibility = Pending/Ineligible according to policy.

## Scenario 3 — Cancelled Contract
Expected: no new payable commission; existing paid commission triggers clawback review.

## Scenario 4 — Rule Conflict
Expected: exception, no automatic payment.

## Scenario 5 — Duplicate Commission
Expected: block duplicate creation.

## Scenario 6 — Manual Override
Expected: preserve original calculation and require approval.

## Scenario 7 — Paid Then Cancelled
Expected: create linked negative adjustment; do not delete original.
