// Tests for tools/install.mjs: client detection, skill copying, dry-run safety, and scaffolding.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CLIENT_IDS, detectClients, installSkills, runInstall, scaffoldRepo } from "../tools/install.mjs";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");

test("detectClients finds all six supported desktop clients", () => {
  const home = mkdtempSync(join(tmpdir(), "gg-detect-"));
  try {
    for (const d of [".gemini", ".config/opencode", ".ollama"]) mkdirSync(join(home, d), { recursive: true });
    const found = detectClients(home, "darwin");
    assert.deepEqual(found.map((c) => c.id), CLIENT_IDS);
    assert.equal(found.find((c) => c.id === "antigravity")?.detected, true);
    assert.equal(found.find((c) => c.id === "opencode")?.detected, true);
    assert.equal(found.find((c) => c.id === "zed")?.detected, false);
  } finally { rmSync(home, { recursive: true, force: true }); }
});

test("installSkills honors dry-run, copies skills, and backs up local edits", () => {
  const home = mkdtempSync(join(tmpdir(), "gg-skills-"));
  try {
    const dry = installSkills({ home, dryRun: true, sourceDir: ROOT });
    assert.ok(dry.dryRun && dry.skillsCount >= 2 && !existsSync(dry.destSkills));
    const applied = installSkills({ home, dryRun: false, sourceDir: ROOT });
    const skillFile = join(applied.destSkills, "fortify-github", "SKILL.md");
    assert.ok(existsSync(skillFile));
    writeFileSync(skillFile, "local-edit\n");
    assert.equal(installSkills({ home, dryRun: false, sourceDir: ROOT }).backedUp, 1);
    assert.equal(readFileSync(`${skillFile}.bak`, "utf8"), "local-edit\n");
  } finally { rmSync(home, { recursive: true, force: true }); }
});

test("scaffoldRepo and CLI --json output work safely with --dry-run", () => {
  const work = mkdtempSync(join(tmpdir(), "gg-cli-"));
  const home = join(work, "home"), repo = join(work, "repo");
  try {
    mkdirSync(home, { recursive: true }); mkdirSync(repo, { recursive: true });
    assert.equal(runInstall({ home, dryRun: true, scaffold: repo, sourceDir: ROOT }).scaffold.starters.join(","), "quality,process");
    assert.equal(existsSync(join(repo, "quality")), false);
    assert.ok(scaffoldRepo({ targetDir: repo, dryRun: false, sourceDir: ROOT, starters: "quality" }).copied >= 1);
    assert.ok(existsSync(join(repo, "quality", "config.json")));
    const r = spawnSync("node", ["tools/install.mjs", "--dry-run", "--home", home, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).clients.length, 6);
  } finally { rmSync(work, { recursive: true, force: true }); }
});
