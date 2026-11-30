// Interactive frontend controller for Gitgamesh: Walls of Uruk 3D fortification game.
import { CLIENTS, PLANS, QUESTS, scoreFortress } from "./quests.mjs";

const selected = new Set(QUESTS.flatMap((q) => q.switches.filter((s) => s.kind === "free").map((s) => s.id)));
let activeClient = CLIENTS[0].id;
let paused = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
let yaw = 0.35;
let pitch = -0.14;
let renderer = null;

function drawWalls(ctx, w, h, stats) {
  ctx.clearRect(0, 0, w, h);
  const cx = w * 0.5;
  const cy = h * 0.54;
  QUESTS.forEach((q, idx) => {
    const r = 68 + idx * 34;
    const isBuilt = q.switches.filter((s) => s.kind === "free").every((s) => selected.has(s.id));
    ctx.beginPath();
    ctx.strokeStyle = isBuilt ? "#f59e0b" : "#334155";
    ctx.lineWidth = isBuilt ? 5 : 2.5;
    ctx.setLineDash(isBuilt ? [] : [10, 6]);
    ctx.ellipse(cx, cy, r * 1.35, r * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.fillText(`Fortified Free Controls: ${stats.freeOn}/${stats.freeTotal} (${stats.pct}%)`, 18, 28);
}

function renderStats() {
  const stats = scoreFortress(selected);
  document.getElementById("wall-score").textContent = `${stats.wallsComplete} / ${stats.totalWalls} Walls (${stats.pct}%)`;
  const wCanvas = document.getElementById("walls-canvas");
  const ctx = wCanvas.getContext("2d");
  if (ctx) drawWalls(ctx, wCanvas.width, wCanvas.height, stats);
}

function renderQuests() {
  const wrap = document.getElementById("tab-walls");
  wrap.replaceChildren();
  for (const q of QUESTS) {
    const card = document.createElement("div");
    card.className = "quest-card";
    const h2 = document.createElement("h2");
    h2.textContent = `Ring ${q.ring}: ${q.wall} (${q.title})`;
    card.appendChild(h2);
    for (const sw of q.switches) {
      const row = document.createElement("label");
      row.className = "switch-row";
      const left = document.createElement("span");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = selected.has(sw.id);
      box.disabled = sw.kind === "refused";
      box.addEventListener("change", () => {
        if (box.checked) selected.add(sw.id);
        else selected.delete(sw.id);
        renderStats();
      });
      left.append(box, ` ${sw.label}`);
      const badge = document.createElement("span");
      badge.className = `badge ${sw.kind}`;
      badge.textContent = sw.kind.toUpperCase();
      row.append(left, badge);
      card.appendChild(row);
    }
    wrap.appendChild(card);
  }
}

function renderPlans() {
  const wrap = document.getElementById("tab-plans");
  wrap.replaceChildren();
  for (const p of PLANS) {
    const card = document.createElement("div");
    card.className = "plan-card";
    const h3 = document.createElement("h3");
    h3.textContent = `${p.name} (${p.price})`;
    const badge = document.createElement("span");
    badge.className = `badge ${p.tier === "auto" ? "free" : p.tier}`;
    badge.textContent = p.tier.toUpperCase();
    const desc = document.createElement("p");
    desc.className = "subtitle";
    desc.textContent = p.summary;
    card.append(h3, badge, desc);
    wrap.appendChild(card);
  }
}

function renderClients() {
  const bar = document.getElementById("client-bar");
  bar.replaceChildren();
  for (const c of CLIENTS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn client-chip${c.id === activeClient ? " active" : ""}`;
    btn.textContent = c.name;
    btn.addEventListener("click", () => {
      activeClient = c.id;
      renderClients();
    });
    bar.appendChild(btn);
  }
}

async function generateBlueprint() {
  const out = document.getElementById("blueprint-out");
  const scope = document.getElementById("scope-select").value;
  const target = document.getElementById("target-input").value.trim() || "SoulCraft-Org";
  out.textContent = "Computing safe fortification blueprint...";
  const res = await fetch("/api/blueprint", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ scope, target, client: activeClient, switches: [...selected] }),
  });
  const data = await res.json();
  out.textContent = [`# Client: ${data.client} · $0 Overage Cap: ${data.preventFurtherUsage}`, ...data.commands].join("\n");
}

function setupStageControls(canvas) {
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    yaw = drag.yaw + (e.clientX - drag.x) * 0.01;
    pitch = Math.max(-0.9, Math.min(0.9, drag.pitch + (e.clientY - drag.y) * 0.008));
  });
  window.addEventListener("pointerup", () => { drag = null; });
}

/** Initialize tabs, 3D GLB viewer, quests, plans, and live Worker blueprint actions. */
export async function bootGame() {
  renderQuests();
  renderPlans();
  renderClients();
  renderStats();
  document.querySelectorAll(".tab").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".tab, .tab-body").forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add("active");
  }));
  const motionBtn = document.getElementById("motion-toggle");
  motionBtn.addEventListener("click", () => {
    paused = !paused;
    motionBtn.setAttribute("aria-pressed", String(paused));
    motionBtn.textContent = paused ? "Resume motion" : "Pause motion";
  });
  document.getElementById("generate-btn").addEventListener("click", generateBlueprint);
  const glbCanvas = document.getElementById("glb-canvas");
  setupStageControls(glbCanvas);
  const statusEl = document.getElementById("glb-status");
  try {
    const [{ createGlbRenderer }, resp] = await Promise.all([import("./glb-viewer.mjs"), fetch("/assets/gitgamesh.glb")]);
    renderer = await createGlbRenderer(glbCanvas, await resp.arrayBuffer());
    statusEl.textContent = `3D Citadel Statue ready (${renderer.scene.positions.length / 3} vertices)`;
    const frame = () => {
      if (!paused) yaw += 0.008;
      renderer.render(yaw, pitch);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  } catch (err) {
    statusEl.textContent = `WebGL 2D Wall mode (${err.message})`;
  }
}

if (typeof document !== "undefined") bootGame();
