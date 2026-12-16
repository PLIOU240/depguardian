# DepGuardian — Live Exploit Verifier

A browser-native 3-agent security network built for the **Agentic Web Challenge**. Instead of stopping at static CVE alerts, DepGuardian executes harmless in-browser PoC reproductions, applies simulated dependency upgrades, and re-runs verification to prove remediation (`RED -> GREEN`).

## Agent Network Architecture (`public/agent-network.json`)
The network manifest is published at `/agent-network.json` for external agent discovery:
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
Works 100% offline with zero external API keys.

## License
MIT
