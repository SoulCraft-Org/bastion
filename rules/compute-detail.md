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

Canonical: Bastion `rules/compute-detail.md`, the on-demand half of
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
| Every repo calls one reusable workflow, Bastion `.github/workflows/ci-standard.yml`, pinned to a full SHA with a `# v1` comment Dependabot bumps | Bastion |
| The pool is shared: no repo gets a share or a per-repo minute guard | Bastion |
| `tools/ci_standard.py`, run in the workflow at the caller's pin, says whether a repo follows the standard | Bastion |
| It runs on GitHub's pool, or on a free self-hosted `pool` label with an exception ([POOL](../templates/ci/POOL.md)). `ubuntu-slim` takes short jobs, since Linux 1-core bills at a third of 2-core. `ubuntu-latest` takes standard ones | [runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing) |
| Hard stop: the budget `ci.budget` names. No pool runs without one | `account.json` |
| Overflow and failover: `ci-overflow.yml` accepts a lane label or comma-separated failover list, plus optional `pool` (`vars.CI_FREE_POOL`), failing over automatically at stops under `$0` caps | Bastion `templates/ci/FAILOVER.md` |
| Merge pace: merge the queue at once when it costs under half the included Actions money left, a goal. Otherwise merges a day stay under money left ÷ days to reset ÷ cost per merge. Read the money before each wave with `gh api '/organizations/<org>/settings/billing/usage/summary?product=actions'`. Cost per merge is the hosted job minutes of a merge's `main` runs, priced per runner SKU; the `timing` API reports 0 | The owner, 2026-12-06 (#736) |
| Paid security features stay off unless `ci.paid_features` lists one; the free secret scan and Dependabot stay on | `account.json` |

| Runner labels | Rule |
|---|---|
| CI jobs | run inside `ci-standard.yml`, or opt into `ci-overflow.yml` with `actions: read` for automatic failover across free pools, subsidized credits, and included GitHub minutes under `$0` caps |
| Blacksmith | a label only through that chooser, and never a sticky disk or Docker layer cache action. The `blacksmith` rule fails both, with no exception |
| Verified overflow workflows (`pages.yml`, callers of `ci-overflow.yml`) | pass `runner` from a `runner` job calling `ci-overflow.yml`, guarded by allowlisted `fromJSON(...)` lanes and fork-guarded `vars.CI_FREE_POOL` |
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
