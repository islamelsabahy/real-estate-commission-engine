# Rule Priority

Recommended order of specificity:

1. Contract-specific approved override
2. Project + channel + beneficiary rule
3. Project + beneficiary rule
4. Channel + beneficiary rule
5. Beneficiary default rule
6. Global fallback rule

## Conflict Rule

If more than one rule applies at the same priority:
- stop automated calculation,
- mark as `RULE_CONFLICT`,
- route for review.
