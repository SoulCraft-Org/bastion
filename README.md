# Gitgamesh

Gitgamesh (`GIT-guh-mesh`) fortifies GitHub users, orgs, enterprises, and repos across Antigravity, Claude Desktop, OpenCode, Zed, Ollama, and Goose with any model.

| License | Publisher | Began as |
|---|---|---|
| [Apache-2.0](LICENSE) | SoulCraft | Code-OS and Git Crafter ([NOTICE](NOTICE)) |

![Gitgamesh Autonomous Workflow: six desktop peers fortifying four GitHub scopes with a $0 hard stop](docs/gitgamesh-workflow.svg)

| Part | Gives a repo |
|---|---|
| [Walls of Uruk 3D Game](game/README.md) | Worker 3D setup game with 4 scopes and `$0` overage shield |
| [Fortification Plans](docs/GITHUB-PLANS.md) | Free APIs on, flat plans rated, metered overages at `$0` |
| [Quality & Speed page](https://soulcraft-org.github.io/gitgamesh/quality/) | 13 scored tabs from dated sources |
| [Process page](https://soulcraft-org.github.io/gitgamesh/) | Process maps per tool, rule, and metric |
| [CI standard](templates/ci/README.md) | Reusable workflow on GitHub-hosted runners |
| [Plugin](plugin/README.md), [rules](rules/), [guards](tools/) | 6-app skills (`tools/install.mjs`) and session guards |
| [Prompt Guides & Brand](docs/prompts/README.md) | FIBO 2.0, LTX-2.5, Meshy, Comfy Cloud specs ([architecture](docs/gitgamesh-architecture.svg)) |


## Quickstart: 3 steps

| Step | Do |
|---|---|
| 1 | Copy starters; configure `ci.yml`, `pages.yml`, and `process/config.json` ([ci](templates/ci/README.md), [process](templates/process/README.md)) |
| 2 | Enable a ruleset on `main` requiring `ci / ci-ok` |
| 3 | Set Pages source to GitHub Actions; push to build `/quality/` and Process pages |

```bash
GC=../gitgamesh  # clone
mkdir -p quality/process .github/workflows
cp -n $GC/templates/quality/config.json quality/config.json
cp -n $GC/templates/process/config.json quality/process/config.json
cp -n $GC/templates/ci/ci.yml $GC/templates/ci/pages.yml .github/workflows/
cp -n $GC/templates/ci/dependabot.yml .github/dependabot.yml
python3 -I $GC/tools/ci_standard.py check --repo .
```

More: [cloud](skills/merging/cloud.md#lessons), [open](templates/open/README.md), [setup.json](templates/setup.json), [agents](templates/agents/README.md), [projects](templates/projects/README.md).

## The 13 tabs

| Each tab scores | Weight | Against |
|---|---|---|
| Quality, Speed and Consumption | A third each | Sourced goals ([quality/SCORING.md](quality/SCORING.md)) |

| Tab ids | Default |
|---|---|
| `code` `documentation` `issues` `pull-requests` `discussions` `actions` `projects` `security` `dependabot` `scanning` `insights` `settings` | On |
| `pages` | Off: it scores a site, so a repo's config turns it on |

Each tab: [templates/quality](templates/quality/README.md).

## The maps

```mermaid
flowchart LR
  AD[Adopt] --> DL[Delivery] --> DP[Deploy] --> ME[Measure]
  DL --> RE[Release] -->|Dependabot bump| AD
  ME --> SC[Score] -->|issue or card| DL
  DI[Discuss] -->|issue or card| DL
  CT[Contribute] --> DL
  CO[Code] --> DL
  DO[Document] --> DL
  SE[Secure] --> DL
  TR[Triage] -->|issue or card| BO[Board] --> DL
  ME -->|each miss a fix| DL
```

Each map's steps: [pages/maps](pages/maps/README.md).

## Rules for Claude sessions

| Rule | Loads | Says |
|---|---|---|
| [delegation](rules/delegation.md) | Every turn | Who decides and merges |
| [keys](rules/keys.md) | Every turn | No session handles a key |
| [compute](rules/compute.md) | Every turn | Cloud first, free credits, flat plans |
| [writing-and-gates](rules/writing-and-gates.md) | Every turn | Visual docs, plain prose |
| [compute-detail](rules/compute-detail.md), [comfy](rules/comfy.md), [gates](rules/gates.md), [keys-detail](rules/keys-detail.md) | Matching files | Pools, GPU, gates |
| [merging](skills/merging/SKILL.md) | Reviewing | Merge conditions |

| Item | Detail |
|---|---|
| Install | `tools/claude_os_sync.py apply` syncs `~/.claude`; `tools/install.mjs` installs 6 clients ([docs](https://code.claude.com/docs/en/memory), `2026-11-03`) |

## Folder map

| Folder | Holds |
|---|---|
| `actions/` | `pages` and `ci-pool` composite actions |
| `config/` | Quality config, collectors, and [account.example.json](config/account.example.json) |
| `docs/` | [Plan guide](docs/GITHUB-PLANS.md), [prompts](docs/prompts/README.md), and architecture SVGs |
| `game/` | Cloudflare Worker 3D Citadel of Uruk game ([README](game/README.md)) |
| `pages/` | Process & Metrics builder and maps (`pages/maps/`) |
| `plugin/` | Desktop-agnostic manifest and portable skills (`fortify-github`, `merging`) |
| `quality/` | Quality engine and collectors ([README](quality/README.md)) |
| `rules/`, `skills/` | Rules and canonical `merging` skill |
| `templates/` | Starters: `quality/`, `process/`, `ci/`, `open/`, `setup/` |
| `tests/`, `tools/`, `wiki/` | Test suites, guards/sync scripts, and published wiki pages |

## Help

| Need | Go to |
|---|---|
| Help, bugs, ideas | [SUPPORT.md](SUPPORT.md) |
| Changes and template fixes | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Security problems | [SECURITY.md](SECURITY.md) |
