import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const TARGET_EXTS = new Set(['.html', '.js', '.css', '.json']);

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

describe('No stale round dates, per-day or break-day text in /public', () => {
  it('scans /public (html, js, css, json) and rejects old schedule strings', () => {
    const files = collectFiles('public');
    expect(files.length).toBeGreaterThan(0);

    const forbidden = [
      'Jan 14–20',
      'Jan 22–25',
      'Jan 27–28',
      'Jan 21, 26',
      'per day',
      'Gap days',
      'Break day'
    ];

    const violations = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const term of forbidden) {
        if (content.includes(term)) {
          violations.push(`${file}: contains "${term}"`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
