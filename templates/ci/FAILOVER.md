# Automatic CI failover

Free pools run first, subsidized credits take overflow next, and included GitHub minutes catch the rest under `$0` caps. Never fall back to pay-per-credit billing.

```mermaid
flowchart LR
  C[Workflow run] --> R{ci-overflow.yml}
  R -->|CI_OVERFLOW_RUNNER active under stop| S[Blacksmith x64 or ARM]
  R -->|Stopped or unset| P{Safe CI_FREE_POOL?}
  P -->|Same-repo PR or push| F[Self-hosted free pool]
  P -->|Unset or fork PR| G[ubuntu-latest or ubuntu-slim]
```

## Variables

| Variable | Value | Behavior |
|---|---|---|
| `CI_OVERFLOW_RUNNER` | `blacksmith-2vcpu-ubuntu-2404,blacksmith-2vcpu-ubuntu-2404-arm` | Comma-separated priority list (`arm_weight: 0.625`, `4,800` ARM min/mo per `$12` credit) |
| `CI_FREE_POOL` | Non-hosted self-hosted label (e.g. Hugging Face Space, Modal, Oracle ARM) | Used on same-repo runs when metered lanes hit stop; fork PRs ignore it |
| `CI_POOL` | Org reading from `ci-pool.yml` | Short-circuits per-repo API reads across all org repos |

## Safety

| Guard | Rule |
|---|---|
| Fork PR isolation | Fork PRs strip `CI_FREE_POOL` and `pool` inputs automatically and fall back to GitHub runners |
| Hosted exclusion | `pool_findings` and `ci_overflow.py` reject hosted prefixes and unguarded expressions |
| Hard caps | Org `$0` Actions budget with `prevent_further_usage` stops billing past included quotas |
