# Approval Workflow

Suggested states:

```text
Calculated
→ Eligibility Passed
→ Pending Approval
→ Approved
→ Payable
→ Paid
```

## Approval Record
Capture approval_id, commission_id, approval_level, approver_role, decision, decision_date, comments, previous_value, approved_value.

## Principle
A calculation can be correct but still not be approved for payment.
