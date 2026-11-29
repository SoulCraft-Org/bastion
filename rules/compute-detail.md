---
paths:
  - "**/.github/workflows/**"
  - "**/.github/scripts/**"
  - "**/ci_runner*"
  - "**/ci_standard*"
  - "**/ci-standard.json"
  - "**/wrangler.{jsonc,json,toml}"
  - "**/playwright*"
  - "**/e2e/**"
  - "**/*[Cc]omfy*"
  - "**/*[Cc]omfy*/**"
---

# Compute detail

Canonical: Git Crafter `rules/compute-detail.md`, the on-demand half of
`rules/compute.md`, whose precedence it shares. It loads when Claude opens
a file these paths match.

## Browsers and deploys

| Work | Runs on |
|---|---|
| Browsers, Playwright, e2e | The repo's e2e job, or `visual-check.yml` where one exists |
| Deploys | The host's own build on merge (`compute.deploys`) |

## The CI pool

| Fact | Source |
|---|---|
| Every repo calls one reusable workflow, Git Crafter `.github/workflows/ci-standard.yml`, pinned to a full SHA with a `# v1` comment Dependabot bumps | Git Crafter |
| The pool is shared: no repo gets a share or a per-repo minute guard | Git Crafter |
| `tools/ci_standard.py`, run in the workflow at the caller's pin, says whether a repo follows the standard | Git Crafter |
| It runs on GitHub's pool, or on a free self-hosted `pool` label with an exception ([POOL](../templates/ci/POOL.md)). `ubuntu-slim` takes short jobs, since Linux 1-core bills at a third of 2-core. `ubuntu-latest` takes standard ones | [runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing) |
| Hard stop: the budget `ci.budget` names. No pool runs without one | `account.json` |
| Overflow & failover | `ci-overflow.yml` takes one lane label or a comma-separated failover list, plus optional `pool` (`vars.CI_FREE_POOL`). When a lane nears its stop or `CI_POOL_STOP=1`, it fails over automatically to the next free pool or subsidized lane | `templates/ci/README.md` |
| Paid security features stay off unless `ci.paid_features` lists one; the free secret scan and Dependabot stay on | `account.json` |

| Runner labels | Rule |
|---|---|
| CI jobs | run inside `ci-standard.yml`, or opt into `ci-overflow.yml` with `actions: read` for automatic failover across free pools, subsidized credits, and included GitHub minutes under `$0` caps |
| Blacksmith | a label only through that chooser, and never a sticky disk or Docker layer cache action. The `blacksmith` rule fails both, with no exception |
| Verified overflow workflows (`pages.yml`, callers of `ci-overflow.yml`) | pass `runner` automatically when they call `ci-overflow.yml` in a `runner` job and guard fallback through allowlisted `fromJSON(...)` lanes plus optional `vars.CI_FREE_POOL` |
| `CI_RUNNER` | reaches a job only through the shared `cloud-test` validator |
| Any other label | needs an exception with a reason in `<repo>/.github/ci-standard.json` |

## Cloudflare CLIs

| Fact | Source |
|---|---|
| Wrangler when the project root has `wrangler.jsonc`, `wrangler.json` or `wrangler.toml`; otherwise `cf`, adding `--profile write` when a plain `cf` call hits a scope error. The default `cf` profile is read-only, so that error means the command writes | Cloudflare's [agent setup prompt](https://developers.cloudflare.com/agent-setup/prompt.md), adopted 2026-10-05; if it disagrees, it wins |

## Gates

| Gate | Covers |
|---|---|
| The deny list's `local-compute` rule (`tools/claude_deny.json`) | the plain suite, build and e2e commands; a case it misses still applies |
| [`rules/comfy.md`](comfy.md) | Comfy tiers, and Comfy's own gates. Each account's standing yes, stop and guard are `compute.comfy` fields in `~/.claude/code-os/account.json` |

## Other agents and policies

| Case | Rule |
|---|---|
| OpenCode and Goose | Follow these rules too |
| A managed policy (`/Library/Application Support/ClaudeCode/CLAUDE.md`) that allows more, such as unit tests | Yields to the stricter `rules/compute.md` |
| The options | Live in the folder `compute.options` names in `~/.claude/code-os/account.json` |
