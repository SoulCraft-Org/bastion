# Automatic CI failover

Free pools run first, subsidized credits take overflow next, and included GitHub minutes catch the rest under `$0` caps. Never fall back to pay-per-credit billing.

```mermaid
flowchart LR
  C[Run] --> R{ci-overflow.yml}
  R -->|active under stop| S[Blacksmith x64 or ARM]
  R -->|stopped or unset| P{Safe CI_FREE_POOL?}
  P -->|same-repo run| F[Free pool]
  P -->|unset or fork PR| G[ubuntu-latest]
```

| Setting or guard | Role |
|---|---|
| `CI_OVERFLOW_RUNNER` | Comma-separated priority lanes (`arm_weight: 0.625`, `4,800` ARM min/mo per `$12` credit) |
| `CI_FREE_POOL` | Non-hosted free pool on same-repo runs (`pool_findings` and fork PRs enforce isolation) |
| `CI_POOL` | Org-wide reading from `ci-pool.yml` under `$0` Actions budget hard stops |
