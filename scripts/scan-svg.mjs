/**
 * scripts/scan-svg.mjs
 *
 * Build-time SVG safety scan. Fails the build (exit 1) if ANY .svg under a given
 * directory contains:
 *   - <script> elements
 *   - event-handler attributes (on*)
 *   - <foreignObject>
 *   - external references (href / xlink:href to http(s))
 *   - embedded data: scripts (data: with javascript/vbscript/ecmascript)
 *
 * Usage:
 *   node scripts/scan-svg.mjs [dir]     # dir defaults to ./public
 *   import { scanDirectory } from './scripts/scan-svg.mjs';
 */

import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_DIR = path.join(process.cwd(), 'public');

const EVENT_HANDLER_RE = /^on[A-Za-z]+$/;

function collectSvgs(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectSvgs(full, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.svg')) out.push(full);
  }
  return out;
}

function hasDataUriScript(attrValue) {
  if (!attrValue) return false;
  const lower = attrValue.toLowerCase().trim();
  if (!lower.startsWith('data:')) return false;
  // Embedded script mime types (javascript/vbscript/ecmascript)
  if (/^(data:(?:application|text)\/(?:x-)?(?:javascript|ecmascript|vbscript)\s*:)/i.test(lower)) return true;
  // Any data: URI that contains a <script> element
  if (lower.includes('<script')) return true;
  return false;
}

function scanFile(file) {
  const content = fs.readFileSync(file, 'utf8');
  const problems = [];

  // 1. <script> element
  if (/<script\b/i.test(content)) problems.push('<script> element present');

  // 2. foreignObject
  if (/<foreignobject\b/i.test(content)) problems.push('<foreignObject> element present');

  // 3. event-handler attributes (on*)
  const onAttrMatches = content.match(/\bon[a-zA-Z]+=("([^"]*)"|'([^']*)'|[^\s>]+)/gi);
  if (onAttrMatches && onAttrMatches.length)
    problems.push(`event-handler attribute(s): ${onAttrMatches.join(', ')}`);

  // 4. external http(s) href / xlink:href
  const hrefMatches = content.match(/\b(href|xlink:href)=("([^"]*)"|'([^']*)'|([^\s>]+))/gi);
  for (const m of hrefMatches || []) {
    const value = m.split('=').slice(1).join('=').replace(/^["']|["']$/g, '');
    if (/^https?:\/\//i.test(value)) problems.push(`external http(s) reference: ${value}`);
  }

  // 5. data: scripts
  const dataMatches = content.match(/\b(href|xlink:href|src)=("([^"]*)"|'([^']*)'|([^\s>]+))/gi);
  for (const m of dataMatches || []) {
    const value = m.split('=').slice(1).join('=').replace(/^["']|["']$/g, '');
    if (hasDataUriScript(value)) problems.push(`embedded data: script: ${value.slice(0, 80)}`);
  }

  return problems;
}

/**
 * Scan every .svg under `dir`. Returns { files, problems: [{file, problems}] }.
 * Caller decides whether to fail.
 */
export function scanDirectory(dir = DEFAULT_DIR) {
  let files = [];
  if (fs.existsSync(dir) && fs.statSync(dir).isFile()) {
    if (path.extname(dir).toLowerCase() === '.svg') files = [dir];
  } else {
    files = collectSvgs(dir, []);
  }
  const results = [];
  for (const file of files) {
    const problems = scanFile(file);
    if (problems.length) results.push({ file, problems });
  }
  return { files, problems: results };
}

function main() {
  const dir = process.argv[2] || DEFAULT_DIR;
  if (!fs.existsSync(dir)) {
    console.error(`scan-svg: directory not found: ${dir}`);
    process.exit(1);
  }

  const { files, problems } = scanDirectory(dir);
  let failed = 0;
  for (const { file, problems: p } of problems) {
    failed += 1;
    console.error(`SVG SAFETY FAIL: ${file}`);
    for (const problem of p) console.error(`  - ${problem}`);
  }

  if (failed) {
    console.error(`\nscan-svg: ${failed} unsafe SVG file(s). Build aborted.`);
    process.exit(1);
  }

  console.log(`scan-svg: ${files.length} SVG file(s) scanned, all safe.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
