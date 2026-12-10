import { describe, it, expect } from 'vitest';
import { scanDirectory } from '../scripts/scan-svg.mjs';

describe('scanDirectory', () => {
  it('rejects SVG containing <script>', () => {
    const { problems } = scanDirectory('tests/fixtures/svg/bad-script.svg');
    expect(problems.length).toBe(1);
    expect(problems[0].problems.some((p) => p.includes('<script>'))).toBe(true);
  });

  it('rejects event-handler attribute (on*)', () => {
    const { problems } = scanDirectory('tests/fixtures/svg/bad-onload.svg');
    expect(problems.length).toBe(1);
    expect(problems[0].problems.some((p) => p.includes('onload'))).toBe(true);
  });

  it('rejects <foreignObject>', () => {
    const { problems } = scanDirectory('tests/fixtures/svg/bad-foreignobject.svg');
    expect(problems.length).toBe(1);
    expect(problems[0].problems.some((p) => p.includes('<foreignObject>'))).toBe(true);
  });

  it('rejects external http(s) href reference', () => {
    const { problems } = scanDirectory('tests/fixtures/svg/bad-external-href.svg');
    expect(problems.length).toBe(1);
    expect(problems[0].problems.some((p) => p.includes('evil.com'))).toBe(true);
  });

  it('rejects external xlink:href to http(s)', () => {
    const { problems } = scanDirectory('tests/fixtures/svg/bad-xlink.svg');
    expect(problems.length).toBe(1);
    expect(problems[0].problems.some((p) => p.includes('evil.com'))).toBe(true);
  });

  it('rejects embedded data: script', () => {
    const { problems } = scanDirectory('tests/fixtures/svg/bad-datauri.svg');
    expect(problems.length).toBe(1);
    expect(problems[0].problems.some((p) => p.includes('data: script'))).toBe(true);
  });

  it('accepts a clean simple-icons-style SVG sprite', () => {
    const { problems } = scanDirectory('tests/fixtures/svg/clean-sprite.svg');
    expect(problems.length).toBe(0);
  });

  it('accepts the real /public SVG sprite', () => {
    const { problems, files } = scanDirectory('public');
    expect(files.length).toBeGreaterThan(0);
    expect(problems.length).toBe(0);
  });
});
