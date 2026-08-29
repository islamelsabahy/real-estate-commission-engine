# Audit Trail

Every lifecycle event should be traceable.

Recommended events:
- Rule selected
- Calculation created
- Eligibility evaluated
- Approval requested
- Approval decision
- Payment marked
- Override requested
- Override approved
- Adjustment created
- Clawback completed

Minimum audit fields: event_id, commission_id, event_type, previous_status, new_status, actor, timestamp, reason.
