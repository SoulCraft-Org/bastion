// Unit tests for Gitgamesh Walls of Uruk Worker API, GLB binary parser, security headers, and bundle budget.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { createGlbRenderer, parseGlbScene } from "../game/public/glb-viewer.mjs";
import { CLIENTS, PLANS, QUESTS, scoreFortress } from "../game/public/quests.mjs";
import worker from "../game/src/worker.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("game GLB parses cleanly with normals, UVs, triangles, and PNG baseColor texture", () => {
  const buf = readFileSync(join(ROOT, "game", "public", "assets", "gitgamesh.glb"));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const scene = parseGlbScene(ab);
  assert.ok(scene.positions.length >= 900, "at least 300 vertices");
  assert.ok(scene.normals && scene.normals.length === scene.positions.length);
  assert.ok(scene.uvs && scene.uvs.length === (scene.positions.length / 3) * 2);
  assert.ok(scene.indices && scene.indices.length / 3 <= 25_000, "under 25k triangle budget");
  assert.equal(scene.baseColorMime, "image/png");
  assert.ok(scene.baseColorBytes?.byteLength > 200);
});

test("Worker /api/health, /api/quests, /api/plans return strict CSP headers and no-store cache", async () => {
  for (const path of ["/api/health", "/api/quests", "/api/plans"]) {
    const res = await worker.fetch(new Request(`https://gitgamesh.workers.dev${path}`), {});
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-security-policy") || "", /script-src 'self'/);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
  assert.equal(CLIENTS.length, 6);
  assert.equal(QUESTS.length, 4);
  assert.ok(PLANS.some((p) => p.tier === "refused" && p.price === "$0 Hard Stop"));
});

test("POST /api/blueprint strips metered overages and generates client setup commands", async () => {
  const req = new Request("https://gitgamesh.workers.dev/api/blueprint", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      scope: "org",
      target: "SoulCraft-Org",
      client: "zed",
      switches: ["org.web_signoff", "org.overage_ai_credits", "security.ai_detection"],
    }),
  });
  const res = await worker.fetch(req, {});
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.overageHardStopUsd, 0);
  assert.equal(data.preventFurtherUsage, true);
  assert.deepEqual(data.refused, ["org.overage_ai_credits", "security.ai_detection"]);
  assert.match(data.commands[0], /--clients zed/);
  assert.match(data.commands[1], /--org SoulCraft-Org --apply --check/);

  const fullScore = scoreFortress(QUESTS.flatMap((q) => q.switches.filter((s) => s.kind === "free").map((s) => s.id)));
  assert.equal(fullScore.wallsComplete, 4);
  assert.equal(fullScore.pct, 100);
  const emptyRes = await worker.fetch(new Request("https://gitgamesh.workers.dev/api/blueprint", { method: "POST", body: "{}" }), {});
  assert.equal((await emptyRes.json()).scope, "org");
  const getRes = await worker.fetch(new Request("https://gitgamesh.workers.dev/api/blueprint", { method: "GET" }), {});
  assert.equal(getRes.status, 405);
});

test("game frontend startup JavaScript payload stays under 15 KB and contains no inline scripts", () => {
  const startupBytes = ["quests.mjs", "app.mjs"].reduce((sum, f) => sum + readFileSync(join(ROOT, "game", "public", f)).byteLength, 0);
  assert.ok(startupBytes <= 15 * 1024, `startup JS ${startupBytes} bytes exceeds 15 KB budget`);
  const html = readFileSync(join(ROOT, "game", "public", "index.html"), "utf8");
  assert.doesNotMatch(html, /onclick=|onload=/i);
  assert.equal(typeof createGlbRenderer, "function");
});
