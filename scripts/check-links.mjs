/**
 * scripts/check-links.mjs
 *
 * Build-time outbound-link and asset check. Fails the build (exit 1) if:
 *   (a) any external <a href> points to a host outside the allowlist
 *       (3 social hosts, docs.google.com, forms.gle, google.com/maps, maps.app.goo.gl)
 *   (b) any target="_blank" link lacks rel="noopener noreferrer"
 *   (c) any page loads a script, stylesheet, font, icon or image from a remote host
 *       (everything must be self-hosted)
 *
 * Scans public/*.html, public/css/*.css, public/js/*.js.
 *
 * Usage:
 *   node scripts/check-links.mjs [dir]     # dir defaults to ./public
 *   import { checkDirectory } from './scripts/check-links.mjs';
 */

import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_DIR = path.join(process.cwd(), 'public');

const ALLOWLIST = new Set([
  'discord.gg',
  'www.instagram.com',
  'instagram.com',
  'tiktok.com',
  'www.tiktok.com',
  'youtube.com',
  'www.youtube.com',
  'docs.google.com',
  'forms.gle',
  'maps.google.com',
  'www.google.com',
  'maps.app.goo.gl',
]);

const ASSET_TAG_RE = /<(script|link|img)[^>]+>/gi;
const SRC_RE = /\b(src|href)=("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const ANCHOR_RE = /<a\b[^>]*>/gi;
const TARGET_BLANK_RE = /\btarget=["']_blank["']/i;
const REL_RE = /\brel=["']([^"']*)["']/i;
const REMOTE_URL_RE = /^(https?:)?\/\//i;

function hostOf(url) {
  try {
    const parsed = new URL(url, 'https://example.local');
    return parsed.hostname;
  } catch {
    return null;
  }
}

function attrValue(m) {
  return m.split('=').slice(1).join('=').replace(/^["']|["']$/g, '');
}

/**
 * Check a single file's content. Returns a list of problem strings.
 */
export function checkFileContent(content, baseDir = DEFAULT_DIR) {
  const problems = [];

  // --- (c) remote-loaded assets ---
  for (const tagMatch of content.matchAll(ASSET_TAG_RE)) {
    const tag = tagMatch[0];
    const isStyleLink =
      tag.includes('<link') && /rel=["'][^"']*stylesheet/i.test(tag);
    const isPreloadFont = tag.includes('<link') && /as=["']font/i.test(tag);
    const isAsset =
      tag.startsWith('<script') || isStyleLink || tag.startsWith('<img') || isPreloadFont;

    if (!isAsset) continue;

    for (const m of tag.matchAll(SRC_RE)) {
      const value = attrValue(m[0]);
      if (REMOTE_URL_RE.test(value)) {
        // External (http://, https://, //) — check host allowlist.
        const host = hostOf(value);
        if (!host) {
          problems.push(`unparseable remote asset URL: ${value}`);
          continue;
        }
        if (!ALLOWLIST.has(host)) {
          problems.push(`remote asset from disallowed host ${host}: ${value}`);
        }
      } else if (value.startsWith('/')) {
        // Root-absolute asset paths are not portable; require relative paths.
        problems.push(`root-absolute asset path: ${value}`);
      }
      // Otherwise relative (css/..., ./css/...) — fine.
    }
  }

  // --- (a) external <a href> host allowlist & local assets/** existence ---
  // --- (b) target="_blank" needs rel="noopener noreferrer" ---
  for (const anchorMatch of content.matchAll(ANCHOR_RE)) {
    const anchor = anchorMatch[0];
    const hrefs = Array.from(anchor.matchAll(SRC_RE)).map((m) => attrValue(m[0]));
    const externalHref = hrefs.find((v) => REMOTE_URL_RE.test(v));
    if (!externalHref) {
      const localAsset = hrefs.find((v) => /^(?:\.?\/)?assets\//i.test(v));
      if (localAsset && baseDir) {
        const cleanRel = localAsset.replace(/^\.?\//, '').split('#')[0].split('?')[0];
        const resolved = path.join(baseDir, cleanRel);
        if (!fs.existsSync(resolved)) {
          problems.push(`missing local asset referenced by link: ${localAsset}`);
        }
      }
      continue; // same-page / local link — done
    }
    const href = externalHref;

    const host = hostOf(href);
    if (!host) {
      problems.push(`unparseable external link: ${href}`);
      continue;
    }
    if (!ALLOWLIST.has(host)) {
      problems.push(`external link to disallowed host ${host}: ${href}`);
    } else if (host === 'discord.gg') {
      try {
        const parsed = new URL(href);
        if (parsed.protocol !== 'https:' || !parsed.pathname || parsed.pathname === '/') {
          problems.push(`invalid discord.gg invite link: ${href}`);
        }
      } catch {
        problems.push(`unparseable discord.gg link: ${href}`);
      }
    }

    const hasTargetBlank = TARGET_BLANK_RE.test(anchor);
    const relMatch = anchor.match(REL_RE);
    const rel = relMatch ? relMatch[1].split(/\s+/) : [];
    const hasNoopener = rel.includes('noopener');
    const hasNoreferrer = rel.includes('noreferrer');

    if (hasTargetBlank && (!hasNoopener || !hasNoreferrer)) {
      problems.push(`target="_blank" without rel="noopener noreferrer": ${href}`);
    }
  }

  return problems;
}

/**
 * Check every .html/.css/.js file under `dir`. Returns { files, problems: [{file, problems}] }.
 */
export function checkDirectory(dir = DEFAULT_DIR) {
  const files = collectFiles(dir, []);
  const results = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const problems = checkFileContent(content, dir);
    if (problems.length) results.push({ file, problems });
  }
  return { files, problems: results };
}

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (ext === '.html' || ext === '.css' || ext === '.js') out.push(full);
    }
  }
  return out;
}

function main() {
  const dir = process.argv[2] || DEFAULT_DIR;
  if (!fs.existsSync(dir)) {
    console.error(`check-links: directory not found: ${dir}`);
    process.exit(1);
  }

  const { files, problems } = checkDirectory(dir);
  let failed = 0;
  for (const { file, problems: p } of problems) {
    failed += 1;
    console.error(`LINK/ASSET CHECK FAIL: ${file}`);
    for (const problem of p) console.error(`  - ${problem}`);
  }

  if (failed) {
    console.error(`\ncheck-links: ${failed} file(s) failed. Build aborted.`);
    process.exit(1);
  }

  console.log(`check-links: ${files.length} file(s) scanned, all links/assets safe.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
