# Process maps

| This folder | Detail |
| --- | --- |
| Holds | the template's process maps, one `<id>.json` each |
| Every step names | a tool, a rule and one metric on the repo's Quality page |
| Rest of the format | `comment_format` in [maps.json](../../maps.json) |
| Checked by | [checks.mjs](../checks.mjs) |

```mermaid
flowchart LR
  L[pages/maps/*.json<br/>the library] --> R[library.mjs<br/>resolveMaps]
  M[a repo's maps file<br/>use + overrides] --> R
  R --> C[checks.mjs<br/>checkMaps] --> P[Process page<br/>one panel per step]
  Q[the repo's Quality run<br/>latest.json, else local.json] -->|each step's metric, read at build| P
```

| Map | Steps, each scored by one template metric |
| --- | --- |
| [delivery.json](delivery.json) | plan, build, ci, review, merge |
| [board.json](board.json) | card, split, start, finish, done, watch |
| [deploy.json](deploy.json) | build, ship, verify, restore |
| [adopt.json](adopt.json) | copy, require, update, check, current |
| [measure.json](measure.json) | collect, score, page, goal, fix |
| [code.json](code.json) | measure, simplify, delete, explain, check, hold |
| [triage.json](triage.json) | intake, issue, card, fix, link (a fork: issue and card sit side by side) |
| [secure.json](secure.json) | keys, scan, model, report, alerts |
| [document.json](document.json) | write, lint, map, publish, read, load |
| [contribute.json](contribute.json) | idea, approve, review, merge, rebuild, deploy (a fork: merge or rebuild) |
| [release.json](release.json) | merge, tag, notes, bump, check, current |
| [score.json](score.json) | collect, rate, queue, issue, card (a fork: issue or card) |
| [discuss.json](discuss.json) | ask, reply, mark, issue, card, close (a fork: issue or card) |
| [fortify-user.json](fortify-user.json) | privacy, auth, speed, budget, plan |
| [fortify-org.json](fortify-org.json) | security, actions, rules, fix, budgets |
| [fortify-enterprise.json](fortify-enterprise.json) | tokens, sha, speed, eval, cap |

| Rule | Checked by |
| --- | --- |
| an `ideal` and dated `sources` | `checkLibrary`, `pages/build.mjs` |
| at most 6 steps | `MAX_STEPS` |
| a rule of 20 words at most | `MAX_RULE_WORDS`, `checkLibrary` only |
| `rule_ref` an https link | `checkLibrary` |
| quality, speed and consumption steps | `checkLibrary`; `tests/pages-docs.test.mjs` |
| `at: [col, row]` draws a fork cleanly | `checkMaps` |
| `actor` (`ACTORS` in `pages/draw.mjs`) on all steps | `checkMaps`, `checkLibrary` |
| `time_bar` (optional) stacked bar of step hours | `checkMaps`, `tests/pages-build.test.mjs` |
| values come from own Quality run (`withOwnRun`), not stale `data/org.json` | `tests/pages-build.test.mjs` |

## In a repo's maps file

| Entry | Effect |
| --- | --- |
| `{ "use": "delivery" }` | the library map as written |
| `{ "use": "delivery", "steps": { "review": { "rule": "…" } } }` | changes `name`, `why`, `ideal`, `sources`, `critical_path`, `time_bar` (null drops it); a step's `name`, `short`, `actor`, `tools`, `rule`, `rule_ref`, `metric`, `icon`, `gates`, `gates_from`, by step id |
| `{ "use": "delivery", "steps": { "plan": { "drop": true } } }` | the step is off. It leaves the critical path |
| a map with its own `id` and `steps` | the repo's own map |
| an unknown map, step or key | usage error (`pages/library.mjs`) |

| A step's metric | Then |
| --- | --- |
| An id on the repo's Quality page | read from its own run |
| On a tab the repo drops | drop that step too |

Gitgamesh's `maps.json` is an instance.
