# Calculation Model

## Percentage Rule

```text
commission_amount = eligible_basis_amount × commission_rate
```

## Fixed Rule

```text
commission_amount = fixed_amount
```

## Collection-Based Rule

```text
eligible_basis_amount = eligible_collections
commission_amount = eligible_basis_amount × commission_rate
```

## Example

Fictional contract:
- Net contract value: 5,000,000
- Approved commission rate: 1.25%

```text
5,000,000 × 0.0125 = 62,500
```

Every result should store source transaction, selected rule, rule version/effective date, basis value, rate, amount, eligibility result, timestamp, and calculation version.
