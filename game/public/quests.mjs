// Static data definitions for the Gitgamesh 3D Walls of Uruk fortification quests and plan tiers.

/** The four concentric Walls of Uruk mapped to GitHub fortification scopes. */
export const QUESTS = [
  {
    id: "repo",
    ring: 1,
    wall: "Outer Wall",
    title: "Repository Ramparts",
    scope: "--repo owner/name",
    rewardXp: 250,
    switches: [
      { id: "repo.auto_merge", label: "Auto-Merge & Squash Only", kind: "free", api: "PATCH repos/{owner}/{repo}" },
      { id: "security.dependabot_alerts", label: "Dependabot Alerts & Updates", kind: "free", api: "PUT vulnerability-alerts" },
      { id: "security.code_scanning", label: "CodeQL Default Setup (Public Free)", kind: "free", api: "PATCH code-scanning/default-setup" },
      { id: "actions.sha_pinning", label: "Full 40-Hex SHA Action Pinning", kind: "free", api: "repos/{owner}/{repo}/actions/permissions" },
    ],
  },
  {
    id: "org",
    ring: 2,
    wall: "Middle Wall",
    title: "Organization Bulwark",
    scope: "--org org-name",
    rewardXp: 350,
    switches: [
      { id: "org.web_signoff", label: "Org-Wide Web DCO Sign-Off", kind: "free", api: "PATCH orgs/{org}" },
      { id: "org.two_factor", label: "Org Two-Factor Enforcement", kind: "free", api: "PATCH orgs/{org}" },
      { id: "org.actions_read_only", label: "Read-Only Workflow Tokens", kind: "free", api: "PUT orgs/{org}/actions/permissions/workflow" },
      { id: "org.team_plan", label: "GitHub Team ($4/user/mo + $0 Cap)", kind: "flat", api: "orgs/{org}/settings/billing/budgets" },
    ],
  },
  {
    id: "user",
    ring: 3,
    wall: "Inner Citadel Wall",
    title: "Account Sanctum",
    scope: "--user login",
    rewardXp: 200,
    switches: [
      { id: "user.email_private", label: "Private Noreply Commit Email", kind: "free", api: "Settings, Emails" },
      { id: "user.two_factor", label: "Hardware / TOTP 2FA Gate", kind: "free", api: "Settings, Security" },
      { id: "user.plan_pro", label: "GitHub Pro ($4/mo Flat Value)", kind: "flat", api: "GET user" },
      { id: "user.copilot_pro", label: "Copilot Pro ($10/mo + $0 Overage)", kind: "flat", api: "Settings, Copilot" },
    ],
  },
  {
    id: "enterprise",
    ring: 4,
    wall: "Ziggurat Core",
    title: "Enterprise & $0 Shield",
    scope: "--enterprise slug",
    rewardXp: 400,
    switches: [
      { id: "enterprise.actions_read_only", label: "Enterprise Read-Only Tokens", kind: "free", api: "PUT enterprises/{slug}/actions/permissions/workflow" },
      { id: "enterprise.actions_sha_pinning", label: "Enterprise SHA Action Pinning", kind: "free", api: "enterprises/{slug}/actions/permissions" },
      { id: "enterprise.plan_enterprise", label: "Enterprise Cloud ($21/user/mo Hold)", kind: "hold", api: "Hold unless SAML/EMU required" },
      { id: "enterprise.overage_metered", label: "Pay-Per-Use Overage Block ($0)", kind: "refused", api: "prevent_further_usage: true" },
    ],
  },
];

/** The six supported desktop AI clients managed by tools/install.mjs. */
export const CLIENTS = [
  { id: "antigravity", name: "Antigravity", configPath: "~/.gemini/antigravity/", cli: "node tools/install.mjs --clients antigravity --apply" },
  { id: "claude-desktop", name: "Claude Desktop", configPath: "~/.agents/skills/gitgamesh", cli: "node tools/install.mjs --clients claude-desktop --apply" },
  { id: "opencode", name: "OpenCode", configPath: "~/.config/opencode/", cli: "node tools/install.mjs --clients opencode --apply" },
  { id: "zed", name: "Zed", configPath: "~/.config/zed/", cli: "node tools/install.mjs --clients zed --apply" },
  { id: "ollama", name: "Ollama", configPath: "~/.ollama/gitgamesh.json", cli: "node tools/install.mjs --clients ollama --apply" },
  { id: "goose", name: "Goose", configPath: "~/.config/goose/", cli: "node tools/install.mjs --clients goose --apply" },
];

/** Plan and budget recommendations matching docs/GITHUB-PLANS.md (2026-11-29). */
export const PLANS = [
  { id: "free", name: "Free Public API Switches", price: "$0", tier: "auto", summary: "Dependabot, CodeQL public, secret scan, 2FA, Web DCO, SHA pins enabled by default" },
  { id: "pro", name: "GitHub Pro", price: "$4/mo flat", tier: "value", summary: "High-value personal upgrade with 3,000 Actions minutes and private repo rules" },
  { id: "team", name: "GitHub Team", price: "$4/user/mo flat", tier: "value", summary: "High-value org tier enabling org-wide rulesets and required status checks" },
  { id: "secret", name: "Secret Protection", price: "$19/committer/mo", tier: "value", summary: "Push protection on private repos when paired with hard license budget cap" },
  { id: "copilot-pro", name: "Copilot Pro", price: "$10/mo flat", tier: "value", summary: "Flat monthly assistant tier; lock premium overage budget to $0" },
  { id: "enterprise", name: "Enterprise Cloud", price: "$21/user/mo flat", tier: "hold", summary: "Situational hold unless SAML SSO, SCIM provisioning, or EMU are required" },
  { id: "code-sec", name: "Code Security Private", price: "$30/committer/mo", tier: "hold", summary: "Free on public repos; hold on private repos unless compliance mandates it" },
  { id: "overage", name: "Metered Pay-Per-Use", price: "$0 Hard Stop", tier: "refused", summary: "Always refused; keep prevent_further_usage=true across Actions, AI, LFS" },
];

/** Compute fortification progress and active wall count from checked switch IDs. */
export function scoreFortress(enabledIds) {
  const on = new Set(enabledIds);
  const allFree = QUESTS.flatMap((q) => q.switches.filter((s) => s.kind === "free")).map((s) => s.id);
  const freeOn = allFree.filter((id) => on.has(id)).length;
  const wallsComplete = QUESTS.filter((q) => q.switches.filter((s) => s.kind === "free").every((s) => on.has(s.id))).length;
  const pct = allFree.length ? Math.round((freeOn / allFree.length) * 100) : 0;
  return { freeOn, freeTotal: allFree.length, wallsComplete, totalWalls: QUESTS.length, pct };
}
