#!/usr/bin/env node
// Cross-platform Gitgamesh installer for Antigravity, Claude Desktop, OpenCode, Zed, Goose, and Ollama.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** Supported desktop AI clients that load Gitgamesh skills and AGENTS.md workflows. */
export const CLIENT_IDS = ["antigravity", "claude-desktop", "opencode", "zed", "goose", "ollama"];
/** Starter templates copied by --scaffold into an adopting repository. */
export const STARTER_MAP = {
  quality: { src: "quality", dest: "quality", kind: "dir" },
  process: { src: "process", dest: "quality/process", kind: "dir" },
  agents: { src: "agents", dest: ".", kind: "dir" },
  open: { src: "open", dest: ".", kind: "dir" },
  projects: { src: "projects", dest: ".github/projects", kind: "dir" },
  setup: { src: "setup.json", dest: "quality/setup.json", kind: "file" },
};

function claudeDir(root, platform) {
  if (platform === "win32") return path.join(root, "AppData", "Roaming", "Claude");
  if (platform === "darwin") return path.join(root, "Library", "Application Support", "Claude");
  return path.join(root, ".config", "Claude");
}

/** Probe a user home folder for all six supported desktop AI coding clients. */
export function detectClients(home = os.homedir(), platform = process.platform) {
  const root = path.resolve(home);
  const cd = claudeDir(root, platform);
  const specs = [
    ["antigravity", "Antigravity", [path.join(root, ".gemini")], path.join(root, ".gemini", "config", "mcp_config.json")],
    ["claude-desktop", "Claude Desktop", [cd], path.join(cd, "claude_desktop_config.json")],
    ["opencode", "OpenCode", [path.join(root, ".config", "opencode"), path.join(root, ".local", "share", "opencode")], path.join(root, ".config", "opencode", "opencode.json")],
    ["zed", "Zed", [path.join(root, ".config", "zed"), path.join(root, "Library", "Application Support", "Zed")], path.join(root, ".config", "zed", "settings.json")],
    ["goose", "Goose", [path.join(root, ".config", "goose"), path.join(root, ".local", "share", "goose")], path.join(root, ".config", "goose", "config.yaml")],
    ["ollama", "Ollama", [path.join(root, ".ollama")], path.join(root, ".ollama")],
  ];
  return specs.map(([id, name, markers, configPath]) => ({ id, name, configPath, detected: markers.some((m) => existsSync(m)) }));
}

function copySafe(src, dest, dryRun) {
  const existed = existsSync(dest);
  if (existed && readFileSync(src).equals(readFileSync(dest))) return { copied: 0, backedUp: 0, unchanged: 1 };
  if (!dryRun) { mkdirSync(path.dirname(dest), { recursive: true }); if (existed) copyFileSync(dest, `${dest}.bak`); copyFileSync(src, dest); }
  return { copied: 1, backedUp: existed ? 1 : 0, unchanged: 0 };
}

function copyTree(srcDir, destDir, dryRun, stats = { copied: 0, backedUp: 0, unchanged: 0 }) {
  for (const e of readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, e.name), d = path.join(destDir, e.name);
    if (e.isDirectory()) copyTree(s, d, dryRun, stats);
    else if (e.isFile()) { const r = copySafe(s, d, dryRun); stats.copied += r.copied; stats.backedUp += r.backedUp; stats.unchanged += r.unchanged; }
  }
  return stats;
}

/** Copy portable Gitgamesh skills into <home>/.agents/skills/gitgamesh. */
export function installSkills({ home = os.homedir(), dryRun = false, sourceDir = REPO_ROOT } = {}) {
  const srcSkills = path.join(path.resolve(sourceDir), "plugin", "skills");
  if (!existsSync(srcSkills)) throw new Error(`Missing plugin/skills directory: ${srcSkills}`);
  const destSkills = path.join(path.resolve(home), ".agents", "skills", "gitgamesh");
  const skillsCount = readdirSync(srcSkills, { withFileTypes: true }).filter((e) => e.isDirectory()).length;
  return { destSkills, skillsCount, dryRun, ...copyTree(srcSkills, destSkills, dryRun) };
}

/** Copy selected Gitgamesh templates into a repository without deleting existing files. */
export function scaffoldRepo({ targetDir, dryRun = false, sourceDir = REPO_ROOT, starters } = {}) {
  if (!targetDir) throw new Error("targetDir is required for scaffolding");
  const list = !starters ? ["quality", "process"] : (Array.isArray(starters) ? starters : String(starters).split(",").map((s) => s.trim()).filter(Boolean));
  const summary = { targetDir: path.resolve(targetDir), dryRun, copied: 0, backedUp: 0, unchanged: 0, starters: [] };
  for (const key of list) {
    const spec = STARTER_MAP[key];
    if (!spec) throw new Error(`Unknown starter: ${key}`);
    const s = path.join(path.resolve(sourceDir), "templates", spec.src), d = path.join(summary.targetDir, spec.dest);
    const r = spec.kind === "file" ? copySafe(s, d, dryRun) : copyTree(s, d, dryRun);
    summary.copied += r.copied; summary.backedUp += r.backedUp; summary.unchanged += r.unchanged; summary.starters.push(key);
  }
  return summary;
}

/** Run the full Gitgamesh skill install and optional repository scaffold cleanly. */
export function runInstall(options = {}) {
  const home = path.resolve(options.home ?? os.homedir()), dryRun = Boolean(options.dryRun), sourceDir = path.resolve(options.sourceDir ?? REPO_ROOT);
  return {
    dryRun,
    skills: installSkills({ home, dryRun, sourceDir }),
    scaffold: options.scaffold ? scaffoldRepo({ targetDir: options.scaffold, dryRun, sourceDir, starters: options.starters }) : null,
    clients: detectClients(home, options.platform ?? process.platform),
  };
}

const VALUE_FLAGS = new Set(["--home", "--scaffold", "--starters"]);

function parseArgs(argv) {
  const opts = { dryRun: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--dry-run") opts.dryRun = true;
    else if (a === "--json") opts.json = true;
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (VALUE_FLAGS.has(a)) {
      const val = argv[++i];
      if (!val || val.startsWith("-")) throw new Error(`Missing value for ${a}`);
      opts[a.slice(2)] = val;
    } else throw new Error(`Invalid argument: ${a}`);
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) console.log("Usage: node tools/install.mjs [--dry-run] [--home <dir>] [--scaffold <dir>] [--starters a,b] [--json]");
    else {
      const res = runInstall(opts);
      if (opts.json) console.log(JSON.stringify(res, null, 2));
      else console.log(`Gitgamesh install (${res.dryRun ? "dry-run" : "applied"}): ${res.skills.skillsCount} skills -> ${res.skills.destSkills}`);
    }
  } catch (err) { console.error(`install error: ${err instanceof Error ? err.message : String(err)}`); process.exit(1); }
}
