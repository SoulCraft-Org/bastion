// Cloudflare Worker serving Gitgamesh 3D Walls of Uruk assets and fortification blueprint API.
import { CLIENTS, PLANS, QUESTS, scoreFortress } from "../public/quests.mjs";

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join("; ");

const BASE_HEADERS = {
  "content-security-policy": CSP,
  "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

/** Wrap a Response with strict security headers and prevent caching of dynamic API JSON. */
function withSecurityHeaders(res, isApi = false) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(BASE_HEADERS)) headers.set(k, v);
  if (isApi) headers.set("cache-control", "no-store");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

/** Return a JSON Response stamped with security headers. */
function jsonResponse(data, status = 200) {
  return withSecurityHeaders(
    new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } }),
    true,
  );
}

/** Build a zero-overage CLI fortification blueprint from requested switches and desktop client. */
function buildBlueprint(payload) {
  const body = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
  const scope = ["repo", "org", "user", "enterprise"].includes(body.scope) ? body.scope : "org";
  const target = String(body.target || "SoulCraft-Org").replace(/[^a-zA-Z0-9._/-]/g, "").slice(0, 80) || "SoulCraft-Org";
  const client = CLIENTS.find((c) => c.id === body.client) ?? CLIENTS[0];
  const requested = Array.isArray(body.switches) ? body.switches.map(String) : [];
  const refused = requested.filter((id) => id.includes("overage") || id.includes("ai_detection"));
  const cleanSwitches = requested.filter((id) => !refused.includes(id));
  const score = scoreFortress(cleanSwitches);
  const setupCmd = scope === "repo"
    ? `node tools/apply_setup.mjs --repo ${target} --apply --check`
    : `node tools/apply_setup.mjs --${scope} ${target} --apply --check`;
  return {
    ok: true,
    scope,
    target,
    client: client.name,
    overageHardStopUsd: 0,
    preventFurtherUsage: true,
    refused,
    score,
    commands: [client.cli, setupCmd],
  };
}

/** Handle /api/* routes for health, quests, plans, and fortification blueprints. */
async function routeApi(request, pathname) {
  if (pathname === "/api/health") {
    return jsonResponse({ ok: true, game: "gitgamesh", theme: "Walls of Uruk", quests: QUESTS.length, plans: PLANS.length });
  }
  if (pathname === "/api/quests") return jsonResponse({ quests: QUESTS, clients: CLIENTS });
  if (pathname === "/api/plans") return jsonResponse({ plans: PLANS, overageHardStopUsd: 0 });
  if (pathname === "/api/blueprint") {
    if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method Not Allowed" }, 405);
    try {
      const payload = await request.json();
      return jsonResponse(buildBlueprint(payload));
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
    }
  }
  return null;
}

/** Cloudflare Worker entrypoint serving /api routes and static assets under ./public. */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const apiRes = await routeApi(request, url.pathname);
    if (apiRes) return apiRes;
    if (env?.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      return withSecurityHeaders(assetRes, false);
    }
    return withSecurityHeaders(new Response("Not Found", { status: 404 }), false);
  },
};
