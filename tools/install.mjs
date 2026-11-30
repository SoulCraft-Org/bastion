#!/usr/bin/env node
// Cross-platform Gitgamesh installer for Antigravity, Claude Desktop, OpenCode, Zed, Goose, and Ollama.
// Copies portable Gitgamesh skills into ~/.agents/skills/gitgamesh and optional starter configs safely.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Supported desktop AI clients that load Gitgamesh skills and AGENTS.md workflows. */
export const CLIENT_IDS = ["antigravity", "claude-desktop", "opencode", "zed", "goose", "ollama"];

/** Starter templates that --scaffold copies into an adopting repository. */
export const STARTER_MAP = {
  quality: { src: "quality", dest: "quality", kind: "dir" },
  process: { src: "process", dest: "quality/process", kind: "dir" },
  agents: { src: "agents", dest: ".", kind: "dir" },
  open: { src: "open", dest: ".", kind: "dir" },
  projects: { src: "projects", dest: ".github/projects", kind: "dir" },
  setup: { src: "setup.json", dest: "quality/setup.json", kind: "file" },
};

function claudeConfigPath(root, platform) {
  if (platform === "win32") return path.join(root, "AppData", "Roaming", "Claude", "claude_desktop_config.json");
  if (platform === "darwin") return path.join(root, "Library", "Application Support", "Claude", "claude_desktop_config.json");
  return path.join(root, ".config", "Claude", "claude_desktop_config.json");
}

function clientSpecs(home, platform) {
  const root = path.resolve(home);
  return [
    { id: "antigravity", name: "Antigravity", markers: [path.join(root, ".gemini")], configPath: path.join(root, ".gemini", "config", "mcp_config.json") },
    { id: "claude-desktop", name: "Claude Desktop", markers: [path.dirname(claudeConfigPath(root, platform))], configPath: claudeConfigPath(root, platform) },
    { id: "opencode", name: "OpenCode", markers: [path.join(root, ".config", "opencode"), path.join(root, ".local", "share", "opencode")], configPath: path.join(root, ".config", "opencode", "opencode.json") },
    { id: "zed", name: "Zed", markers: [path.join(root, ".config", "zed"), path.join(root, "Library", "Application Support", "Zed")], configPath: path.join(root, ".config", "zed", "settings.json") },
    { id: "goose", name: "Goose", markers: [path.join(root, ".config", "goose"), path.join(root, ".local", "share", "goose")], configPath: path.join(root, ".config", "goose", "config.yaml") },
    { id: "ollama", name: "Ollama", markers: [path.join(root, ".ollama")], configPath: path.join(root, ".ollama") },
  ];
}

/** Probe a user home folder for all six supported desktop AI coding clients. */
export function detectClients(home = os.homedir(), platform = process.platform) {
  return clientSpecs(home, platform).map((spec) => ({
    id: spec.id,
    name: spec.name,
    configPath: spec.configPath,
    detected: spec.markers.some((m) => existsSync(m)),
  }));
}

function copyFileSafe(srcFile, destFile, dryRun) {
  const existed = existsSync(destFile);
  if (existed && readFileSync(srcFile).equals(readFileSync(destFile))) return { copied: 0, backedUp: 0, unchanged: 1 };
  if (!dryRun) {
    mkdirSync(path.dirname(destFile), { recursive: true });
    if (existed) copyFileSync(destFile, `${destFile}.bak`);
    copyFileSync(srcFile, destFile);
  }
  return { copied: 1, backedUp: existed ? 1 : 0, unchanged: 0 };
}

function copyTreeSafe(srcDir, destDir, dryRun, stats = { copied: 0, backedUp: 0, unchanged: 0 }) {
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTreeSafe(srcPath, destPath, dryRun, stats);
    } else if (entry.isFile()) {
      const res = copyFileSafe(srcPath, destPath, dryRun);
      stats.copied += res.copied;
      stats.backedUp += res.backedUp;
      stats.unchanged += res.unchanged;
    }
  }
  return stats;
}

/** Copy portable Gitgamesh skills into <home>/.agents/skills/gitgamesh. */
export function installSkills({ home = os.homedir(), dryRun = false, sourceDir = REPO_ROOT } = {}) {
  const srcSkills = path.join(path.resolve(sourceDir), "plugin", "skills");
  if (!existsSync(srcSkills)) throw new Error(`Missing plugin/skills directory: ${srcSkills}`);
  const destSkills = path.join(path.resolve(home), ".agents", "skills", "gitgamesh");
  const stats = copyTreeSafe(srcSkills, destSkills, dryRun);
  const skillsCount = readdirSync(srcSkills, { withFileTypes: true }).filter((e) => e.isDirectory()).length;
  return { destSkills, skillsCount, dryRun, ...stats };
}

function resolveStarters(raw) {
  if (!raw) return ["quality", "process"];
  const list = Array.isArray(raw) ? raw : String(raw).split(",").map((s) => s.trim()).filter(Boolean);
  for (const item of list) if (!STARTER_MAP[item]) throw new Error(`Unknown starter: ${item}`);
  return list;
}

/** Copy selected Gitgamesh templates into a repository without deleting existing files. */
export function scaffoldRepo({ targetDir, dryRun = false, sourceDir = REPO_ROOT, starters } = {}) {
  if (!targetDir) throw new Error("targetDir is required for scaffolding");
  const resolvedTarget = path.resolve(targetDir);
  const templatesRoot = path.join(path.resolve(sourceDir), "templates");
  const list = resolveStarters(starters);
  const summary = { targetDir: resolvedTarget, dryRun, copied: 0, backedUp: 0, unchanged: 0, starters: [] };
  for (const key of list) {
    const spec = STARTER_MAP[key];
    const res = spec.kind === "file"
      ? copyFileSafe(path.join(templatesRoot, spec.src), path.join(resolvedTarget, spec.dest), dryRun)
      : copyTreeSafe(path.join(templatesRoot, spec.src), path.join(resolvedTarget, spec.dest), dryRun);
    summary.copied += res.copied;
    summary.backedUp += res.backedUp;
    summary.unchanged += res.unchanged;
    summary.starters.push(key);
  }
  return summary;
}

/** Run the full Gitgamesh skill install and optional repository scaffold cleanly. */
export function runInstall(options = {}) {
  const home = path.resolve(options.home ?? os.homedir());
  const platform = options.platform ?? process.platform;
  const dryRun = Boolean(options.dryRun);
  const sourceDir = path.resolve(options.sourceDir ?? REPO_ROOT);
  return {
    dryRun,
    skills: installSkills({ home, dryRun, sourceDir }),
    scaffold: options.scaffold ? scaffoldRepo({ targetDir: options.scaffold, dryRun, sourceDir, starters: options.starters }) : null,
    clients: detectClients(home, platform),
    ecosystem: {
      codingAgents: "SoulCraft-Org/codysseus",
      websites: "SoulCraft-Org/webseidon",
      openWeightCompute: "SoulCraft-Org/compute-crafter",
    },
  };
}

function readFlagValue(argv, index, flag) {
  const next = argv[index + 1];
  if (!next || next.startsWith("-")) throw new Error(`Missing value for ${flag}`);
  return next;
}

function parseArgs(argv) {
  const opts = { dryRun: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--home") opts.home = readFlagValue(argv, i++, arg);
    else if (arg === "--scaffold") opts.scaffold = readFlagValue(argv, i++, arg);
    else if (arg === "--starters") opts.starters = readFlagValue(argv, i++, arg);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

function printSummary(summary) {
  const mode = summary.dryRun ? "dry-run" : "applied";
  console.log(`Gitgamesh install (${mode}): ${summary.skills.skillsCount} skills -> ${summary.skills.destSkills}`);
  for (const client of summary.clients) console.log(`  - ${client.name} (${client.id}): ${client.detected ? "detected" : "not detected"}`);
  if (summary.scaffold) console.log(`Scaffolded [${summary.scaffold.starters.join(", ")}] -> ${summary.scaffold.targetDir}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      console.log("Usage: node tools/install.mjs [--dry-run] [--home <dir>] [--scaffold <repo-dir>] [--starters quality,process] [--json]");
      process.exit(0);
    }
    const result = runInstall(opts);
    if (opts.json) console.log(JSON.stringify(result, null, 2));
    else printSummary(result);
  } catch (err) {
    console.error(`install error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
