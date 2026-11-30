// Tests for tools/install.mjs: client detection, skill copying, dry-run safety, and repo scaffolding.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CLIENT_IDS, detectClients, installSkills, runInstall, scaffoldRepo } from "../tools/install.mjs";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");

test("detectClients finds all six supported desktop clients across markers", () => {
  const home = mkdtempSync(join(tmpdir(), "gitgamesh-detect-"));
  try {
    mkdirSync(join(home, ".gemini"), { recursive: true });
    mkdirSync(join(home, ".config", "opencode"), { recursive: true });
    mkdirSync(join(home, ".ollama"), { recursive: true });
    const found = detectClients(home, "darwin");
    assert.deepEqual(found.map((c) => c.id), CLIENT_IDS);
    assert.equal(found.find((c) => c.id === "antigravity")?.detected, true);
    assert.equal(found.find((c) => c.id === "opencode")?.detected, true);
    assert.equal(found.find((c) => c.id === "ollama")?.detected, true);
    assert.equal(found.find((c) => c.id === "zed")?.detected, false);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("installSkills honors dry-run, copies skills, and backs up overwritten edits", () => {
  const home = mkdtempSync(join(tmpdir(), "gitgamesh-skills-"));
  try {
    const dry = installSkills({ home, dryRun: true, sourceDir: ROOT });
    assert.equal(dry.dryRun, true);
    assert.ok(dry.skillsCount >= 2);
    assert.equal(existsSync(dry.destSkills), false);

    const applied = installSkills({ home, dryRun: false, sourceDir: ROOT });
    const skillFile = join(applied.destSkills, "fortify-github", "SKILL.md");
    assert.ok(existsSync(skillFile));

    writeFileSync(skillFile, "custom-local-edit\n");
    const updated = installSkills({ home, dryRun: false, sourceDir: ROOT });
    assert.equal(updated.backedUp, 1);
    assert.equal(readFileSync(`${skillFile}.bak`, "utf8"), "custom-local-edit\n");
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("scaffoldRepo and CLI --json output complete without mutating on --dry-run", () => {
  const work = mkdtempSync(join(tmpdir(), "gitgamesh-cli-"));
  const home = join(work, "home");
  const repo = join(work, "repo");
  try {
    mkdirSync(home, { recursive: true });
    mkdirSync(repo, { recursive: true });
    const dry = runInstall({ home, dryRun: true, scaffold: repo, sourceDir: ROOT });
    assert.equal(dry.scaffold.starters.join(","), "quality,process");
    assert.equal(existsSync(join(repo, "quality")), false);

    const applied = scaffoldRepo({ targetDir: repo, dryRun: false, sourceDir: ROOT, starters: "quality" });
    assert.ok(applied.copied >= 1);
    assert.ok(existsSync(join(repo, "quality", "config.json")));

    const r = spawnSync("node", ["tools/install.mjs", "--dry-run", "--home", home, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const parsed = JSON.parse(r.stdout);
    assert.equal(parsed.dryRun, true);
    assert.equal(parsed.clients.length, 6);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
