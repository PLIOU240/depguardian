export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM';

export type ExploitKind = 'prototype-pollution' | 'redos' | 'path-traversal' | 'xss-sanitizer';

export type AgentId = 'user' | 'scanner-agent' | 'verifier-agent' | 'fixer-agent';

export type FindingStatus = 'unverified' | 'exploitable' | 'fixed';

export interface SampleProject {
  id: string;
  name: string;
  description: string;
  dependencies: Record<string, string>;
}

export interface Advisory {
  pkg: string;
  affectedVersion: string;
  fixedVersion: string;
  cve: string;
  severity: Severity;
  kind: ExploitKind;
  title: string;
  summary: string;
  patchSnippet: string;
}

export interface PocEvidence {
  executedAt: string;
  mode: 'vulnerable' | 'patched';
  input: string;
  output: string;
  assertion: string;
  exploitable: boolean;
  durationMs: number;
}

export interface PatchPlan {
  pkg: string;
  fromVersion: string;
  toVersion: string;
  diffLines: string[];
  guardSnippet: string;
}

export interface VulnerabilityFinding {
  id: string;
  pkg: string;
  installedVersion: string;
  fixedVersion: string;
  cve: string;
  severity: Severity;
  kind: ExploitKind;
  title: string;
  summary: string;
  status: FindingStatus;
  beforeEvidence: PocEvidence | null;
  afterEvidence: PocEvidence | null;
  patchPlan: PatchPlan | null;
}

export interface AgentMessage {
  id: string;
  timestamp: string;
  from: AgentId;
  to: AgentId;
  type:
    | 'SCAN_REQUEST'
    | 'SCAN_RESULT'
    | 'VERIFY_REQUEST'
    | 'VERIFY_RESULT'
    | 'FIX_REQUEST'
    | 'FIX_APPLIED'
    | 'REVERIFY_REQUEST'
    | 'REVERIFY_RESULT';
  summary: string;
  durationMs: number;
}
