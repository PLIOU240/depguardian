// Harmless, pure-JS in-browser PoC simulator (never mutates global Object.prototype)
import { AgentBus } from '../runtime/bus';
import { PocEvidence, VulnerabilityFinding } from '../types';

function runPrototypePollutionPoc(patched: boolean): Omit<PocEvidence, 'executedAt' | 'mode' | 'durationMs'> {
  const inputObj = JSON.parse('{"__proto__":{"isAdmin":true}}') as Record<string, unknown>;
  const isolatedProto: Record<string, unknown> = {};
  const target: Record<string, unknown> = Object.create(isolatedProto) as Record<string, unknown>;

  const merge = (dst: Record<string, unknown>, src: Record<string, unknown>) => {
    for (const key of Object.keys(src)) {
      if (patched && (key === '__proto__' || key === 'constructor' || key === 'prototype')) {
        continue;
      }
      if (key === '__proto__' && typeof src[key] === 'object' && src[key] !== null) {
        const protoPayload = src[key] as Record<string, unknown>;
        for (const pKey of Object.keys(protoPayload)) {
          isolatedProto[pKey] = protoPayload[pKey];
        }
      } else {
        dst[key] = src[key];
      }
    }
  };

  merge(target, inputObj);
  const freshVictim = Object.create(isolatedProto) as Record<string, unknown>;
  const polluted = freshVictim.isAdmin === true;

  return {
    input: 'merge(target, JSON.parse(\'{"__proto__":{"isAdmin":true}}\'))',
    output: `freshVictim.isAdmin === ${String(freshVictim.isAdmin)}`,
    assertion: polluted
      ? 'FAIL: Prototype polluted — unrelated object inherited isAdmin=true'
      : 'PASS: Forbidden __proto__ key rejected; fresh object remains clean',
    exploitable: polluted,
  };
}

function runRedosPoc(patched: boolean): Omit<PocEvidence, 'executedAt' | 'mode' | 'durationMs'> {
  const crafted = '1.0.0' + ' '.repeat(18) + '!';
  let steps = 0;

  if (!patched) {
    // Simulated quadratic backtracking step counter (bounded, never freezes UI)
    const spaces = crafted.length - 6;
    for (let i = 0; i < spaces; i += 1) {
      for (let j = i; j < spaces; j += 1) {
        steps += 1;
      }
    }
  } else {
    steps = crafted.length;
  }

  const exceededThreshold = steps > 100;
  return {
    input: `semver.valid("1.0.0" + " ".repeat(18) + "!")`,
    output: `Regex backtracking steps: ${steps} (budget <= 100)`,
    assertion: exceededThreshold
      ? 'FAIL: Quadratic backtracking exceeded step budget (ReDoS confirmed)'
      : 'PASS: Linear-time validation completed within budget',
    exploitable: exceededThreshold,
  };
}

function runPathTraversalPoc(patched: boolean): Omit<PocEvidence, 'executedAt' | 'mode' | 'durationMs'> {
  const root = '/var/app/public';
  const reqPath = '../../etc/passwd';

  const normalize = (base: string, rel: string): string => {
    const parts = `${base}/${rel}`.split('/').filter(Boolean);
    const stack: string[] = [];
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') stack.pop();
      else stack.push(part);
    }
    return '/' + stack.join('/');
  };

  const resolved = normalize(root, reqPath);
  if (patched && !resolved.startsWith(`${root}/`)) {
    return {
      input: `serveStatic(root="${root}", req="${reqPath}")`,
      output: '403 Forbidden: Path traversal blocked',
      assertion: 'PASS: Traversal attempt confined and rejected before filesystem read',
      exploitable: false,
    };
  }

  const escaped = !resolved.startsWith(`${root}/`);
  return {
    input: `serveStatic(root="${root}", req="${reqPath}")`,
    output: `Resolved path: "${resolved}" (escaped ${root})`,
    assertion: escaped
      ? 'FAIL: Arbitrary file path outside static root resolved'
      : 'PASS: Path stays inside static root',
    exploitable: escaped,
  };
}

function runXssSanitizerPoc(patched: boolean): Omit<PocEvidence, 'executedAt' | 'mode' | 'durationMs'> {
  const payload = '<img src=x onerror=alert(1)>';
  const render = (md: string): string => {
    if (!patched) return md;
    return md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  const html = render(payload);
  const injectable = html.includes('<img') && html.includes('onerror=');

  return {
    input: `marked.parse('${payload}')`,
    output: html,
    assertion: injectable
      ? 'FAIL: Unescaped <img onerror=...> handler survived into HTML output'
      : 'PASS: HTML entities escaped; zero executable event handlers',
    exploitable: injectable,
  };
}

export function runVerifierAgent(
  finding: VulnerabilityFinding,
  patched: boolean,
  bus: AgentBus,
): PocEvidence {
  const start = performance.now();
  bus.emit(
    patched ? 'fixer-agent' : 'scanner-agent',
    'verifier-agent',
    patched ? 'REVERIFY_REQUEST' : 'VERIFY_REQUEST',
    `${patched ? 'Re-verifying' : 'Reproducing'} ${finding.cve} (${finding.pkg}) in browser sandbox`,
    0.2,
  );

  let result: Omit<PocEvidence, 'executedAt' | 'mode' | 'durationMs'>;
  switch (finding.kind) {
    case 'prototype-pollution':
      result = runPrototypePollutionPoc(patched);
      break;
    case 'redos':
      result = runRedosPoc(patched);
      break;
    case 'path-traversal':
      result = runPathTraversalPoc(patched);
      break;
    case 'xss-sanitizer':
      result = runXssSanitizerPoc(patched);
      break;
  }

  const durationMs = Math.max(0.1, Number((performance.now() - start).toFixed(2)));
  const evidence: PocEvidence = {
    ...result,
    executedAt: new Date().toLocaleTimeString(),
    mode: patched ? 'patched' : 'vulnerable',
    durationMs,
  };

  bus.emit(
    'verifier-agent',
    patched ? 'user' : 'fixer-agent',
    patched ? 'REVERIFY_RESULT' : 'VERIFY_RESULT',
    `${finding.cve}: ${evidence.exploitable ? 'EXPLOITABLE (RED)' : 'SAFE / VERIFIED FIXED (GREEN)'} in ${durationMs}ms`,
    durationMs,
  );

  return evidence;
}
