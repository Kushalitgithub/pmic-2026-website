import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const TARGET_EXTS = new Set(['.html', '.js', '.css', '.json', '.svg']);

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (entry.isFile() && TARGET_EXTS.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

describe('No prize pool amounts in /public', () => {
  it('scans /public (html, js, css, json, svg) and rejects prize amounts while allowing teaser text', () => {
    const files = collectFiles('public');
    expect(files.length).toBeGreaterThan(0);

    const forbidden = [
      /prize\s*pool[^a-zA-Z0-9\n]{0,12}(?:NPR|Rs\.?)?\s*\d/i,
      /5,00,000|5,50,000|4,00,000|1,00,000/i,
      /\blakh\b/i
    ];

    const violations = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const re of forbidden) {
        const match = content.match(re);
        if (match) {
          violations.push(`${file}: matched "${match[0]}"`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
