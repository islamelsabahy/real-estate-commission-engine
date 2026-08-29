# Duplicate Detection

Potential duplicate key:

```text
contract_id
+ beneficiary_type
+ beneficiary_id
+ rule_id
+ commission_event
```

Before creating a new commission, verify no active commission already exists for the same key unless the rule explicitly supports multiple milestones.
