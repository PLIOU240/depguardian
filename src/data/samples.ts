import { Advisory, SampleProject } from '../types';

export const SAMPLE_PROJECTS: SampleProject[] = [
  {
    id: 'shop-api-gateway',
    name: 'shop-api-gateway',
    description: 'E-commerce Node.js API gateway handling checkout payloads & static receipts.',
    dependencies: {
      express: '4.19.2',
      lodash: '4.17.15',
      'serve-static': '1.14.1',
      semver: '7.3.5',
    },
  },
  {
    id: 'docs-markdown-portal',
    name: 'docs-markdown-portal',
    description: 'Internal developer portal rendering user-submitted Markdown & version ranges.',
    dependencies: {
      react: '18.3.1',
      marked: '4.0.9',
      semver: '7.3.5',
      lodash: '4.17.15',
    },
  },
  {
    id: 'edge-asset-proxy',
    name: 'edge-asset-proxy',
    description: 'Lightweight static asset proxy with custom path resolution & Markdown previews.',
    dependencies: {
      'serve-static': '1.14.1',
      marked: '4.0.9',
    },
  },
];

export const BUILTIN_ADVISORIES: Advisory[] = [
  {
    pkg: 'lodash',
    affectedVersion: '4.17.15',
    fixedVersion: '4.17.21',
    cve: 'CVE-2020-8203',
    severity: 'CRITICAL',
    kind: 'prototype-pollution',
    title: 'Prototype Pollution via recursive object merge',
    summary: 'Unsafe deep merge copies __proto__ keys onto shared object prototypes.',
    patchSnippet:
      'if (key === "__proto__" || key === "constructor" || key === "prototype") continue;',
  },
  {
    pkg: 'semver',
    affectedVersion: '7.3.5',
    fixedVersion: '7.5.4',
    cve: 'CVE-2022-25883',
    severity: 'HIGH',
    kind: 'redos',
    title: 'Regular Expression Denial of Service (ReDoS) in range parser',
    summary: 'Nested whitespace/token quantifiers cause exponential backtracking on crafted version strings.',
    patchSnippet:
      'const SAFE_SEMVER = /^\\d{1,5}\\.\\d{1,5}\\.\\d{1,5}$/; // linear-time validation',
  },
  {
    pkg: 'serve-static',
    affectedVersion: '1.14.1',
    fixedVersion: '1.15.0',
    cve: 'CVE-2021-32696',
    severity: 'CRITICAL',
    kind: 'path-traversal',
    title: 'Path Traversal outside static root directory',
    summary: 'Unnormalized "../" segments allow reading files outside the configured public root.',
    patchSnippet:
      'if (!normalized.startsWith(ROOT_PREFIX)) throw new Error("403 Path traversal blocked");',
  },
  {
    pkg: 'marked',
    affectedVersion: '4.0.9',
    fixedVersion: '4.3.0',
    cve: 'CVE-2022-21680',
    severity: 'HIGH',
    kind: 'xss-sanitizer',
    title: 'Unsanitized inline event handler XSS in Markdown render',
    summary: 'Raw HTML tags with onerror attributes pass through unescaped into rendered output.',
    patchSnippet:
      'const escaped = html.replace(/[<>"\'&]/g, (c) => ENTITY_MAP[c]);',
  },
];
