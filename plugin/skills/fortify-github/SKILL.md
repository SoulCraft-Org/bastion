---
name: fortify-github
description: Enable free GitHub API settings, enforce zero-dollar metered stops, scaffold Quality and Process pages, and audit CI workflows cleanly.
---

# Fortify GitHub

Automate repository fortification and Quality telemetry using the canonical templates in this repository.

## Steps

| Stage | Command or Action | Source |
| --- | --- | --- |
| 1 Dry-run switches | `node tools/apply_setup.mjs --repo <owner>/<repo>` | [`tools/apply_setup.mjs`](../../../tools/apply_setup.mjs) |
| 2 Apply free switches | Re-run with `--apply --check` (add `--values <file.json>` for repo topics); never enable metered per-use billing without a `$0` hard stop | [`templates/setup.json`](../../../templates/setup.json) |
| 3 Check CI standard | `python3 -I tools/ci_standard.py check --repo .` | [`tools/ci_standard.py`](../../../tools/ci_standard.py) |
| 4 Add score pages | Copy `templates/quality/` and `templates/process/` and pin `actions/pages` by commit SHA | [`templates/quality/config.json`](../../../templates/quality/config.json) |

## Rules

| Rule | Guarantee |
| --- | --- |
| Free APIs on | Auto-enable all free repository, security, and workflow protections |
| Paid guard | Block pay-per-use overages with `$0` spending limits ([`rules/compute.md`](../../../rules/compute.md)) |
| Any client | Works identically across Antigravity, Claude Desktop, OpenCode, Zed, Goose, and Ollama |
