# Development Activity 5 — WSES Assessment

## Assessment formula

WSES ranks each security component using the weighted completion of its SR-01 to SR-32 requirements:

$$
WSES = \frac{\sum (requirementWeight \times statusScore)}{\sum requirementWeight} \times 100
$$

Status scores:

| Status | Score |
|---|---:|
| Verified | 1.00 |
| Implemented | 0.75 |
| Partially Implemented | 0.50 |
| Planned | 0.00 |

Only automated, attack-oriented evidence is eligible for `Verified`. `Implemented` and `Verified` statuses are not treated as equivalent in the matrix.

## Implementation

- Calculations: `packages/core/src/security/wses.ts`
- Unit tests: `packages/core/src/security/wses.test.ts`
- Protected admin API: `apps/admin/src/app/api/wses/route.ts`
- Dashboard: `apps/admin/src/app/wses/page.tsx`
- Dashboard link: authenticated `apps/admin/src/app/page.tsx`

The dashboard displays:

1. Overall weighted WSES score.
2. One ranked row per security component.
3. Percentage score and progress bar.
4. Counts of Verified, Implemented, Partial, and Planned requirements.

The ranking is descending by weighted component score, then alphabetically for ties.

## Current calculated result

- Overall WSES score: **80/100**.
- Highest-ranked components: Database (100%), Web Security (100%), Authorization (84%), Authentication (80%), Storage (80%).
- Lowest-ranked component: Trust & Reviews (38%) because SR-23 remains Planned.

These values are recalculated by code rather than typed into the dashboard. Any status change in `WSES_REQUIREMENTS` changes the ranking automatically.
