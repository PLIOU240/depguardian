import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import { SAMPLE_PROJECTS } from '../data/samples';
import { AgentBus } from '../runtime/bus';
import { runScannerAgent } from '../agents/scanner';
import { runVerifierAgent } from '../agents/verifier';
import { runFixerAgent } from '../agents/fixer';
import {
  AgentMessage,
  PatchPlan,
  PocEvidence,
  SampleProject,
  VulnerabilityFinding,
} from '../types';

interface GuardianState {
  selectedProjectId: string;
  dependencies: Record<string, string>;
  findings: VulnerabilityFinding[];
  selectedFindingId: string | null;
  messages: AgentMessage[];
  scanned: boolean;
}

type GuardianAction =
  | { type: 'SELECT_PROJECT'; project: SampleProject }
  | { type: 'SET_SCAN_RESULTS'; findings: VulnerabilityFinding[] }
  | { type: 'SELECT_FINDING'; id: string }
  | { type: 'SET_BEFORE_EVIDENCE'; findingId: string; evidence: PocEvidence }
  | {
      type: 'SET_FIXED_RESULT';
      findingId: string;
      patchPlan: PatchPlan;
      afterEvidence: PocEvidence;
      updatedDependencies: Record<string, string>;
    }
  | { type: 'PUSH_MESSAGE'; message: AgentMessage }
  | { type: 'CLEAR_MESSAGES' };

function createInitialState(): GuardianState {
  const first = SAMPLE_PROJECTS[0];
  return {
    selectedProjectId: first.id,
    dependencies: { ...first.dependencies },
    findings: [],
    selectedFindingId: null,
    messages: [],
    scanned: false,
  };
}

function guardianReducer(state: GuardianState, action: GuardianAction): GuardianState {
  switch (action.type) {
    case 'SELECT_PROJECT':
      return {
        ...state,
        selectedProjectId: action.project.id,
        dependencies: { ...action.project.dependencies },
        findings: [],
        selectedFindingId: null,
        scanned: false,
      };

    case 'SET_SCAN_RESULTS':
      return {
        ...state,
        findings: action.findings,
        selectedFindingId: action.findings[0]?.id ?? null,
        scanned: true,
      };

    case 'SELECT_FINDING':
      return { ...state, selectedFindingId: action.id };

    case 'SET_BEFORE_EVIDENCE':
      return {
        ...state,
        findings: state.findings.map((f) =>
          f.id === action.findingId
            ? {
                ...f,
                status: action.evidence.exploitable ? 'exploitable' : 'fixed',
                beforeEvidence: action.evidence,
              }
            : f,
        ),
      };

    case 'SET_FIXED_RESULT':
      return {
        ...state,
        dependencies: action.updatedDependencies,
        findings: state.findings.map((f) =>
          f.id === action.findingId
            ? {
                ...f,
                installedVersion: action.patchPlan.toVersion,
                status: action.afterEvidence.exploitable ? 'exploitable' : 'fixed',
                patchPlan: action.patchPlan,
                afterEvidence: action.afterEvidence,
              }
            : f,
        ),
      };

    case 'PUSH_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, action.message],
      };

    case 'CLEAR_MESSAGES':
      return { ...state, messages: [] };
  }
}

interface GuardianContextValue {
  state: GuardianState;
  currentProject: SampleProject;
  selectProject: (projectId: string) => void;
  scanCurrentProject: () => void;
  selectFinding: (findingId: string) => void;
  verifyFinding: (findingId: string) => void;
  fixAndReverify: (findingId: string) => void;
  clearLogs: () => void;
}

const GuardianContext = createContext<GuardianContextValue | null>(null);

export function GuardianProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [state, dispatch] = useReducer(guardianReducer, undefined, createInitialState);
  const busRef = useRef<AgentBus>(new AgentBus());

  useEffect(() => {
    return busRef.current.subscribe((message) => {
      dispatch({ type: 'PUSH_MESSAGE', message });
    });
  }, []);

  const currentProject = useMemo(
    () => SAMPLE_PROJECTS.find((p) => p.id === state.selectedProjectId) ?? SAMPLE_PROJECTS[0],
    [state.selectedProjectId],
  );

  const selectProject = useCallback((projectId: string) => {
    const found = SAMPLE_PROJECTS.find((p) => p.id === projectId);
    if (found) {
      dispatch({ type: 'SELECT_PROJECT', project: found });
    }
  }, []);

  const scanCurrentProject = useCallback(() => {
    const findings = runScannerAgent(currentProject, state.dependencies, busRef.current);
    dispatch({ type: 'SET_SCAN_RESULTS', findings });
  }, [currentProject, state.dependencies]);

  const selectFinding = useCallback((findingId: string) => {
    dispatch({ type: 'SELECT_FINDING', id: findingId });
  }, []);

  const verifyFinding = useCallback(
    (findingId: string) => {
      const finding = state.findings.find((f) => f.id === findingId);
      if (!finding) return;
      dispatch({ type: 'SELECT_FINDING', id: findingId });
      const evidence = runVerifierAgent(finding, false, busRef.current);
      dispatch({ type: 'SET_BEFORE_EVIDENCE', findingId, evidence });
    },
    [state.findings],
  );

  const fixAndReverify = useCallback(
    (findingId: string) => {
      const finding = state.findings.find((f) => f.id === findingId);
      if (!finding) return;
      dispatch({ type: 'SELECT_FINDING', id: findingId });

      if (!finding.beforeEvidence) {
        const before = runVerifierAgent(finding, false, busRef.current);
        dispatch({ type: 'SET_BEFORE_EVIDENCE', findingId, evidence: before });
      }

      const { patchPlan, updatedDependencies } = runFixerAgent(
        finding,
        state.dependencies,
        busRef.current,
      );
      const afterEvidence = runVerifierAgent(finding, true, busRef.current);
      dispatch({
        type: 'SET_FIXED_RESULT',
        findingId,
        patchPlan,
        afterEvidence,
        updatedDependencies,
      });
    },
    [state.findings, state.dependencies],
  );

  const clearLogs = useCallback(() => {
    dispatch({ type: 'CLEAR_MESSAGES' });
  }, []);

  // Bridge for the Open Agentic Web runtime (public/site-actions.js): the
  // assistant calls these same operations the page buttons use.
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    const page = {
      getState: () => {
        const s = stateRef.current;
        const project =
          SAMPLE_PROJECTS.find((p) => p.id === s.selectedProjectId) ?? SAMPLE_PROJECTS[0];
        return {
          projects: SAMPLE_PROJECTS.map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            dependencies: p.dependencies,
          })),
          currentProjectId: s.selectedProjectId,
          currentProject: project.name,
          dependencies: { ...s.dependencies },
          scanned: s.scanned,
          findings: s.findings.map((f) => ({
            id: f.id,
            pkg: f.pkg,
            installedVersion: f.installedVersion,
            fixedVersion: f.fixedVersion,
            cve: f.cve,
            severity: f.severity,
            kind: f.kind,
            title: f.title,
            summary: f.summary,
            status: f.status,
            beforeEvidence: f.beforeEvidence,
            afterEvidence: f.afterEvidence,
            patchPlan: f.patchPlan,
          })),
          note: 'Sample projects only. Fixes are simulated in this page; nothing is installed or changed outside it.',
        };
      },
      selectProject: (projectId: string) => {
        const found = SAMPLE_PROJECTS.find((p) => p.id === projectId);
        if (!found) return { ok: false, reason: `Unknown project id: ${projectId}`, field: 'projectId' };
        dispatch({ type: 'SELECT_PROJECT', project: found });
        return { ok: true, currentProjectId: found.id, dependencies: { ...found.dependencies } };
      },
      scanProject: () => {
        const s = stateRef.current;
        const project =
          SAMPLE_PROJECTS.find((p) => p.id === s.selectedProjectId) ?? SAMPLE_PROJECTS[0];
        const findings = runScannerAgent(project, s.dependencies, busRef.current);
        dispatch({ type: 'SET_SCAN_RESULTS', findings });
        return {
          ok: true,
          projectId: project.id,
          findingCount: findings.length,
          findings: findings.map((f) => ({
            id: f.id, pkg: f.pkg, installedVersion: f.installedVersion,
            fixedVersion: f.fixedVersion, cve: f.cve, severity: f.severity, title: f.title,
          })),
        };
      },
      verifyFinding: (findingId: string) => {
        const s = stateRef.current;
        let finding = s.findings.find((f) => f.id === findingId);
        if (!finding) {
          // Allow verifying straight after selecting: scan first, same as the UI flow.
          const project =
            SAMPLE_PROJECTS.find((p) => p.id === s.selectedProjectId) ?? SAMPLE_PROJECTS[0];
          const findings = runScannerAgent(project, s.dependencies, busRef.current);
          dispatch({ type: 'SET_SCAN_RESULTS', findings });
          finding = findings.find((f) => f.id === findingId);
        }
        if (!finding) return { ok: false, reason: `Unknown finding id: ${findingId}. Scan first and use an id from the results.`, field: 'findingId' };
        dispatch({ type: 'SELECT_FINDING', id: finding.id });
        const evidence = runVerifierAgent(finding, false, busRef.current);
        dispatch({ type: 'SET_BEFORE_EVIDENCE', findingId: finding.id, evidence });
        return { ok: true, findingId: finding.id, cve: finding.cve, evidence };
      },
      checkFix: (findingId: string) => {
        const s = stateRef.current;
        const finding = s.findings.find((f) => f.id === findingId);
        if (!finding) return { ok: false, reason: `Unknown finding id: ${findingId}. Scan first and use an id from the results.` };
        if (finding.status === 'fixed') return { ok: false, reason: `${finding.pkg} is already fixed in this page.` };
        return {
          ok: true,
          pkg: finding.pkg,
          fromVersion: finding.installedVersion,
          toVersion: finding.fixedVersion,
          cve: finding.cve,
        };
      },
      applyFixAndReverify: (findingId: string) => {
        const s = stateRef.current;
        const finding = s.findings.find((f) => f.id === findingId);
        if (!finding) return { ok: false, reason: `Unknown finding id: ${findingId}. Scan first and use an id from the results.`, field: 'findingId' };
        if (finding.status === 'fixed') return { ok: false, reason: `${finding.pkg} is already fixed in this page.`, field: 'findingId' };
        dispatch({ type: 'SELECT_FINDING', id: finding.id });
        if (!finding.beforeEvidence) {
          const before = runVerifierAgent(finding, false, busRef.current);
          dispatch({ type: 'SET_BEFORE_EVIDENCE', findingId: finding.id, evidence: before });
        }
        const { patchPlan, updatedDependencies } = runFixerAgent(finding, s.dependencies, busRef.current);
        const afterEvidence = runVerifierAgent(finding, true, busRef.current);
        dispatch({ type: 'SET_FIXED_RESULT', findingId: finding.id, patchPlan, afterEvidence, updatedDependencies });
        return { ok: true, findingId: finding.id, patchPlan, afterEvidence, dependencies: updatedDependencies };
      },
    };
    (window as unknown as { __depguardianPage?: typeof page }).__depguardianPage = page;
  }, []);

  const value = useMemo<GuardianContextValue>(
    () => ({
      state,
      currentProject,
      selectProject,
      scanCurrentProject,
      selectFinding,
      verifyFinding,
      fixAndReverify,
      clearLogs,
    }),
    [
      state,
      currentProject,
      selectProject,
      scanCurrentProject,
      selectFinding,
      verifyFinding,
      fixAndReverify,
      clearLogs,
    ],
  );

  return React.createElement(GuardianContext.Provider, { value }, children);
}

export function useGuardianStore(): GuardianContextValue {
  const ctx = useContext(GuardianContext);
  if (!ctx) {
    throw new Error('useGuardianStore must be used within GuardianProvider');
  }
  return ctx;
}
