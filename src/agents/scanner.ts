import { BUILTIN_ADVISORIES } from '../data/samples';
import { AgentBus } from '../runtime/bus';
import { SampleProject, VulnerabilityFinding } from '../types';

export function runScannerAgent(
  project: SampleProject,
  dependencies: Record<string, string>,
  bus: AgentBus,
): VulnerabilityFinding[] {
  const start = performance.now();
  bus.emit(
    'user',
    'scanner-agent',
    'SCAN_REQUEST',
    `Scanning ${project.name} (${Object.keys(dependencies).length} dependencies)`,
    0.2,
  );

  const findings: VulnerabilityFinding[] = [];
  for (const [pkg, version] of Object.entries(dependencies)) {
    const match = BUILTIN_ADVISORIES.find(
      (adv) => adv.pkg === pkg && adv.affectedVersion === version,
    );
    if (!match) continue;
    findings.push({
      id: `${project.id}:${match.cve}`,
      pkg: match.pkg,
      installedVersion: version,
      fixedVersion: match.fixedVersion,
      cve: match.cve,
      severity: match.severity,
      kind: match.kind,
      title: match.title,
      summary: match.summary,
      status: 'unverified',
      beforeEvidence: null,
      afterEvidence: null,
      patchPlan: null,
    });
  }

  const elapsed = performance.now() - start;
  bus.emit(
    'scanner-agent',
    'verifier-agent',
    'SCAN_RESULT',
    `Found ${findings.length} vulnerable package(s): ${findings.map((f) => `${f.pkg}@${f.installedVersion}`).join(', ') || 'none'}`,
    elapsed,
  );

  return findings;
}
