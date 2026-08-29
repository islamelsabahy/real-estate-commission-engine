# Adjustment Model

| Field | Description |
|---|---|
| adjustment_id | Unique ID |
| original_commission_id | Source commission |
| adjustment_type | Clawback / Correction / Bonus |
| amount | Signed adjustment amount |
| reason_code | Reason |
| approval_status | Pending / Approved / Rejected |
| created_at | Timestamp |

## Example
Original paid commission: 50,000  
Approved clawback: -20,000

```text
50,000 + (-20,000) = 30,000
```
