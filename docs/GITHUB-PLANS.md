# GitHub Plans and Budgets Guide

```mermaid
flowchart TD
  ZERO["100% Free API Switches (Auto-Enable)"] --> SAFE["Public Security + Governance"]
  FLAT["High-Value Flat Monthly Plans"] --> TEAM["Pro $4/mo, Team $4/user/mo, Secret $19, Copilot $10/mo"]
  HOLD["Situational / Hold Tiers"] --> ENT["Enterprise $21/user/mo, Code Security $30/mo private"]
  STOP["Pay-Per-Use Overages ($0 Hard Stop)"] --> BLOCK["Actions, AI Credits, Codespaces, LFS Overages"]
```

Gitgamesh enables free API controls via `tools/apply_setup.mjs`. It highlights high-value flat monthly subscriptions and refuses metered overages at a zero-dollar hard stop (GitHub Docs, `2026-11-29`).

## Plan & Feature Rating

| Feature / Tier | Cost (`2026-11-29`) | Rating | Gitgamesh Default | Notes |
| --- | --- | --- | --- | --- |
| Dependency graph, Dependabot alerts & updates | `$0` | Auto-enable | On (`optional: false`) | Free across all public and private repos |
| CodeQL default setup, secret scanning, push protection | `$0` public (`$19`-`$30` private) | Auto-enable (public) | On (public) | PR scans and push checks on OSS |
| Org 2FA, Web DCO sign-off, SHA pinning, read-only tokens | `$0` | Auto-enable | On (`org`, `repo`) | Applied via REST org setup |
| **GitHub Pro** (Personal) | `$4/mo` flat | **High-value** | Highlight | Included `3,000` min/mo (`GitHub Pricing`, `2026-11-29`) |
| **GitHub Team** (Org) | `$4/user/mo` flat | **High-value** | Highlight | Org rulesets across all repos + code owners |
| **GitHub Secret Protection** (Private) | `$19/active committer/mo` | **High-value** | Conditional on hard cap | Push protection on private repos when cap set |
| **GitHub Copilot Pro** | `$10/mo` flat | **High-value** | Highlight with `$0` cap | Flat rate completion/chat when premium overage cap is `$0` |
| **GitHub Enterprise Cloud** | `$21/user/mo` flat | **Hold / Situational** | Optional hold | Only needed for SAML SSO, SCIM, or EMU |
| **GitHub Code Security** (Private) | `$30/active committer/mo` | **Hold / Situational** | Optional hold | Free on public repos; hold for private compliance mandates |
| AI secret detection, metered Actions, LFS, Codespaces, Models | Per-use | **Refuse (`$0` cap)** | **Never auto-enable** | `paid.kind: "per_use"` rejected (`prevent_further_usage: true`) |

## Verify Before Writing

| Command | Scope | Source |
| --- | --- | --- |
| `node tools/apply_setup.mjs --user <login>` | Personal plan & privacy checks | [`templates/setup/user/account.json`](../templates/setup/user/account.json) |
| `node tools/apply_setup.mjs --org <org>` | Org switches + `$0` budget audit | [`templates/setup/org/organization.json`](../templates/setup/org/organization.json) |
| `node tools/apply_setup.mjs --enterprise <slug>` | Enterprise guardrails & holds | [`templates/setup/enterprise/enterprise.json`](../templates/setup/enterprise/enterprise.json) |
| `node tools/apply_setup.mjs --repo <owner/repo> --apply` | Apply safe free switches only | [`templates/setup.json`](../templates/setup.json) |
