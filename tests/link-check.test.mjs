import { describe, it, expect } from 'vitest';
import { checkDirectory, checkFileContent } from '../scripts/check-links.mjs';

describe('checkFileContent', () => {
  it('passes a clean page with only allowlisted outbound links and relative/self-hosted assets', () => {
    const content = `
<html>
<link rel="stylesheet" href="css/styles.css">
<script defer src="js/main.js"></script>
<a href="https://www.instagram.com/iims_esports_club" target="_blank" rel="noopener noreferrer">Instagram</a>
<a href="https://forms.gle/x" target="_blank" rel="noopener noreferrer">Register</a>
</html>`;
    expect(checkFileContent(content)).toEqual([]);
  });

  it('fails on external link to disallowed host', () => {
    const content = '<a href="https://evil.com/phish">click</a>';
    const problems = checkFileContent(content);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]).toContain('evil.com');
  });

  it('fails on target="_blank" without rel="noopener noreferrer"', () => {
    const content = '<a href="https://www.instagram.com/iims_esports_club" target="_blank">Instagram</a>';
    const problems = checkFileContent(content);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]).toContain('noopener noreferrer');
  });

  it('passes for discord.gg link with target="_blank" rel="noopener noreferrer"', () => {
    const content = '<a href="https://discord.gg/95tUESzMg" target="_blank" rel="noopener noreferrer">Discord</a>';
    expect(checkFileContent(content, 'public')).toEqual([]);
  });

  it('fails on discord.gg link without rel="noopener noreferrer"', () => {
    const content = '<a href="https://discord.gg/95tUESzMg" target="_blank">Discord</a>';
    const problems = checkFileContent(content, 'public');
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]).toContain('noopener noreferrer');
  });

  it('fails on discord.com and other Discord-looking hosts', () => {
    for (const badUrl of [
      'https://discord.com/invite/95tUESzMg',
      'https://discordapp.com/invite/95tUESzMg',
      'https://discord-gift.com/promo'
    ]) {
      const problems = checkFileContent(`<a href="${badUrl}" target="_blank" rel="noopener noreferrer">Bad</a>`, 'public');
      expect(problems.length).toBeGreaterThan(0);
    }
  });

  it('fails on remote script asset', () => {
    const content = '<script src="https://evil.com/track.js"></script>';
    const problems = checkFileContent(content);
    expect(problems.length).toBeGreaterThan(0);
  });

  it('fails on remote stylesheet', () => {
    const content = '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=x">';
    const problems = checkFileContent(content);
    expect(problems.length).toBeGreaterThan(0);
  });

  it('fails on remote image', () => {
    const content = '<img src="https://evil.com/logo.png">';
    const problems = checkFileContent(content);
    expect(problems.length).toBeGreaterThan(0);
  });

  it('allows relative asset paths', () => {
    const content = '<link rel="stylesheet" href="css/styles.css"><img src="assets/icons/og-image.png">';
    expect(checkFileContent(content)).toEqual([]);
  });

  it('fails on root-absolute asset paths (/css/...)', () => {
    const content = '<link rel="stylesheet" href="/css/styles.css"><img src="/assets/icons/og-image.png">';
    const problems = checkFileContent(content);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]).toContain('root-absolute asset path');
  });

  it('passes when local rulebook PDF link resolves to an existing file in /public', () => {
    const content = '<a href="assets/rules/IIMS-PMIC-2026-Rulebook-v1.1.pdf" download>Rulebook</a>';
    expect(checkFileContent(content, 'public')).toEqual([]);
  });

  it('fails when local link points to a missing PDF in /public', () => {
    const content = '<a href="assets/rules/missing-rulebook.pdf" download>Missing</a>';
    const problems = checkFileContent(content, 'public');
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]).toContain('missing local asset');
  });
});

describe('checkDirectory on real /public', () => {
  it('all public html/css/js pass', () => {
    const { problems, files } = checkDirectory('public');
    expect(files.length).toBeGreaterThan(0);
    expect(problems.length).toBe(0);
  });
});
