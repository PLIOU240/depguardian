# DepGuardian — Live Exploit Verifier

A browser-native 3-agent security network built for the **Agentic Web Challenge**. Instead of stopping at static CVE alerts, DepGuardian executes harmless in-browser PoC reproductions, applies simulated dependency upgrades, and re-runs verification to prove remediation (`RED -> GREEN`).

## Agent Network Architecture (`public/agent-manifest.json`)
DepGuardian is an Open Agentic Web site: `public/agent-manifest.json` lists the
`depguardian` network (`public/depguardian.hocon`, built to
`public/depguardian.network.json`), the browser runtime in `public/runtime/`
runs it in the visitor's browser with the visitor's own LLM key (BYOK, default
router Otari), and `public/site-actions.js` exposes the page operations
(`get_site_state`, `select_project`, `scan_project`, `verify_finding`,
`apply_fix_and_reverify` — the last asks the visitor to confirm first) as
`website_*` tools. Check conformance with the challenge script:
`node conformance/check_site.mjs https://pliou240.github.io/depguardian/`
from a clone of cognizant-ai-labs/agentic-web.
1. **Scanner Agent (`scanner-agent`)**: Parses `package.json` dependencies across 3 built-in sample projects and flags vulnerable versions.
2. **Verifier Agent (`verifier-agent`)**: Executes harmless, isolated pure-JS PoCs in the browser (Prototype Pollution on an isolated prototype, bounded ReDoS step counter, Path Traversal normalizer, and XSS sanitizer check) and outputs input/output/assertion evidence.
3. **Fixer Agent (`fixer-agent`)**: Generates `package.json` upgrade diffs + defensive guards, applies the patch in memory, and dispatches a `REVERIFY_REQUEST` back to `verifier-agent`.

All inter-agent messages flow through a typed in-browser `AgentBus` (`src/runtime/bus.ts`) and render live in the Runtime Bus panel.

## Quick Start
```bash
npm install
npm run dev
```
Build with strict TypeScript verification (`strict: true`, zero `any`):
```bash
npm run build
```
The scanner/verifier/fixer demo itself runs offline; the assistant chat uses the visitor's own LLM key, entered in AI model settings on the page.

## License
MIT
