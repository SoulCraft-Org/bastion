# Gitgamesh: Walls of Uruk (Cloudflare 3D Game)

Interactive 3D setup explorer for Gitgamesh deployed to the `SoulCraft` Cloudflare Workers account (`e92c92e000c42067d0620faa68e27d16`).

```mermaid
flowchart LR
  UI["game/public (WebGL + GLB)"] -->|"GET /api/quests, /api/plans"| W["game/src/worker.mjs"]
  UI -->|"POST /api/blueprint"| W
  W --> CLI["node tools/install.mjs + tools/apply_setup.mjs"]
```

| File | Purpose |
| --- | --- |
| [`wrangler.jsonc`](wrangler.jsonc) | Cloudflare Worker manifest binding `./public` assets |
| [`src/worker.mjs`](src/worker.mjs) | Strict `'self'` CSP headers and `/api/{health,quests,plans,blueprint}` endpoints |
| [`public/glb-viewer.mjs`](public/glb-viewer.mjs) | Zero-dependency glTF 2.0 WebGL viewer for `assets/gitgamesh.glb` |
| [`public/quests.mjs`](public/quests.mjs) | 4-wall Uruk fortification quests, 6 desktop clients, and plan ratings |
| [`public/app.mjs`](public/app.mjs) | UI tabs, motion toggle, drag orbit, and safe CLI blueprint generator |

Run locally via `node --test tests/game.test.mjs` or preview via `npx wrangler dev --config game/wrangler.jsonc`.
