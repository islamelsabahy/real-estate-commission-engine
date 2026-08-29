# Commission Rule Model

A commission rule should include:

| Field | Description |
|---|---|
| rule_id | Unique identifier |
| rule_name | Human-readable rule |
| beneficiary_type | Salesperson / Team / Broker / Other |
| transaction_type | Sale / Reservation / Collection milestone |
| basis_type | Net Contract / Collected / Fixed |
| commission_rate | Decimal percentage if percentage-based |
| fixed_amount | Amount if fixed basis |
| minimum_collection_pct | Optional collection threshold |
| project_scope | Generic scope |
| channel_scope | Direct / Indirect / Any |
| effective_from | Start date |
| effective_to | Optional end date |
| approval_required | Yes / No |
| status | Draft / Active / Retired |

## Rule Selection

The engine should select the most specific active rule matching transaction date, beneficiary type, transaction type, scope, channel, and other approved dimensions.

If two rules have equal specificity, raise an exception rather than silently choosing one.
