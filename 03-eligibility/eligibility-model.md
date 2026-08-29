# Eligibility Model

Eligibility can depend on contract status, reservation status, cancellation status, collection percentage, collection amount, minimum elapsed period, unit status, customer payment standing, broker registration status, employee active status, and approval conditions.

## Example Eligibility Rule

```text
Eligible if:
- contract_status = Active
- collected_pct >= 10%
- cancellation_flag = false
```

## Results
- Eligible
- Ineligible
- Pending
- On Hold

Every result should include a reason code.
