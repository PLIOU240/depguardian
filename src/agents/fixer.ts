import { BUILTIN_ADVISORIES } from '../data/samples';
import { AgentBus } from '../runtime/bus';
import { PatchPlan, VulnerabilityFinding } from '../types';

export function runFixerAgent(
  finding: VulnerabilityFinding,
  currentDependencies: Record<string, string>,
  bus: AgentBus,
): { patchPlan: PatchPlan; updatedDependencies: Record<string, string> } {
  const start = performance.now();
  bus.emit(
    'verifier-agent',
    'fixer-agent',
    'FIX_REQUEST',
    `Generating remediation for ${finding.pkg}@${finding.installedVersion} (${finding.cve})`,
    0.2,
  );

  const advisory = BUILTIN_ADVISORIES.find((a) => a.cve === finding.cve);
  const guardSnippet =
    advisory?.patchSnippet ?? '// Upgrade package to patched release';

  const patchPlan: PatchPlan = {
    pkg: finding.pkg,
    fromVersion: finding.installedVersion,
    toVersion: finding.fixedVersion,
    diffLines: [
      `  "dependencies": {`,
      `-   "${finding.pkg}": "${finding.installedVersion}"`,
      `+   "${finding.pkg}": "${finding.fixedVersion}"`,
      `  }`,
    ],
    guardSnippet,
  };

  const updatedDependencies: Record<string, string> = {
    ...currentDependencies,
    [finding.pkg]: finding.fixedVersion,
  };

  const elapsed = performance.now() - start;
  bus.emit(
    'fixer-agent',
    'verifier-agent',
    'FIX_APPLIED',
    `Patched ${finding.pkg}: ${finding.installedVersion} → ${finding.fixedVersion}; requesting re-verification`,
    elapsed,
  );

  return { patchPlan, updatedDependencies };
}
