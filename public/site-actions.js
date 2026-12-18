// Registers DepGuardian's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Each action wraps window.__depguardianPage, which the React page sets to the same
// operations its buttons use, so the assistant and the manual UI share one state.

function page() {
  const bridge = typeof window !== "undefined" ? window.__depguardianPage : null;
  if (!bridge) {
    return null;
  }
  return bridge;
}

function notReady() {
  return { ok: false, reason: "The DepGuardian page is still loading. Try again in a moment." };
}

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.selectProjectAction());
    actions.register(SiteActions.scanProjectAction());
    actions.register(SiteActions.verifyFindingAction());
    actions.register(SiteActions.applyFixAction());
  }

  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read the three sample projects (ids, descriptions, dependencies), the current project and its dependencies, whether it has been scanned, and the current findings with their status and evidence. Call it before answering about projects, dependencies or findings, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => {
        const bridge = page();
        return bridge ? bridge.getState() : notReady();
      },
    };
  }

  static selectProjectAction() {
    return {
      name: "select_project",
      description: "Call it only when the visitor asks to look at a different sample project, with an id from website_get_site_state. Selects that project on the page and clears previous findings. Returns the selected project and its dependencies. Does not scan.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["projectId"],
        properties: {
          projectId: {
            type: "string",
            enum: ["shop-api-gateway", "docs-markdown-portal", "edge-asset-proxy"],
            description: "Sample project id from website_get_site_state.",
          },
        },
      },
      execute: (args) => {
        const bridge = page();
        return bridge ? bridge.selectProject(args.projectId) : notReady();
      },
    };
  }

  static scanProjectAction() {
    return {
      name: "scan_project",
      description: "Scan the current sample project's dependencies against the built-in advisories and show the findings on the page. Call it when the visitor asks what is vulnerable, after selecting the project they mean. Returns the finding count and each finding's id, package, versions, CVE and severity.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => {
        const bridge = page();
        return bridge ? bridge.scanProject() : notReady();
      },
    };
  }

  static verifyFindingAction() {
    return {
      name: "verify_finding",
      description: "Run the harmless in-browser proof-of-concept check for one finding, with a finding id from website_scan_project or website_get_site_state, and show the evidence on the page. Returns the PoC input, output, assertion and whether it is exploitable.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["findingId"],
        properties: {
          findingId: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "Finding id from the scan results, such as shop-api-gateway:CVE-2020-8203.",
          },
        },
      },
      execute: (args) => {
        const bridge = page();
        return bridge ? bridge.verifyFinding(args.findingId) : notReady();
      },
    };
  }

  static applyFixAction() {
    return {
      name: "apply_fix_and_reverify",
      description: "Apply the simulated dependency upgrade for one finding in this page and re-run the proof-of-concept check to prove the fix. First call website_get_site_state or website_scan_project in this turn to get a current finding id. The browser asks the visitor to confirm before it runs. Nothing outside this page changes. Returns the patch plan and the after-fix evidence.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["findingId"],
        properties: {
          findingId: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "Finding id from the scan results, such as shop-api-gateway:CVE-2020-8203.",
          },
        },
      },
      execute: (args) => {
        const bridge = page();
        return bridge ? bridge.applyFixAndReverify(args.findingId) : notReady();
      },
    };
  }
}

export const registerActions = SiteActions.registerActions;
