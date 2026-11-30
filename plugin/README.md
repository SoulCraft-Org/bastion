# Gitgamesh Plugin

Progressive GitHub fortification and merge skills for six desktop AI coding clients under any model.

```mermaid
flowchart LR
  IN["node tools/install.mjs"] --> SK["~/.agents/skills/gitgamesh"]
  SK --> APPS["Antigravity, Claude Desktop, OpenCode, Zed, Goose, Ollama"]
  APPS --> GH["tools/apply_setup.mjs + actions/pages"]
```

## Skills

| Skill | Purpose | Canonical Files |
| --- | --- | --- |
| `fortify-github` | Enable free GitHub APIs, enforce `$0` metered stops, and install Quality and Process pages | [`templates/setup.json`](../templates/setup.json), [`tools/apply_setup.mjs`](../tools/apply_setup.mjs) |
| `merging` | Enforce pinned-SHA AI review, green CI, and squash merge rules | [`skills/merging/SKILL.md`](../skills/merging/SKILL.md), [`rules/delegation.md`](../rules/delegation.md) |

## Desktop Clients

| Client | Load Mechanism | Installer Action |
| --- | --- | --- |
| Antigravity, OpenCode, Goose, Ollama | Shared `~/.agents/skills/gitgamesh` and `AGENTS.md` | Copies `plugin/skills/` cleanly |
| Zed | Reads root `AGENTS.md` and shared skill folder | Copies `plugin/skills/` cleanly |
| Claude Desktop and Claude Code | Installs `gitgamesh@gitgamesh` via `.claude-plugin/marketplace.json` | Probed by `tools/install.mjs`; skills synced cleanly |

## Quick Install

```bash
node tools/install.mjs --dry-run
node tools/install.mjs
```
