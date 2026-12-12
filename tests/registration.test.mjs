import { describe, it, expect } from 'vitest';
import { getRegistrationState, validateRegistrationUrl } from '../public/js/registration.js';
import { checkFileContent } from '../scripts/check-links.mjs';

const INTER_COLLEGE_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSfLb4MtKqiRR2G1FR9kvSwqefuzLxw5KdNDYIglrdeIYhLNiA/viewform';
const OPEN_BRACKET_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSc-RnpibOHiNFFlaktzTLnjgTgvLwHWd7xun2JFv1wM_j9c5w/viewform';

const BASE_CONFIG = {
  REGISTRATION_FORMS: {
    interCollege: INTER_COLLEGE_URL,
    openBracket: OPEN_BRACKET_URL
  },
  REGISTRATION_OPENS_AT: '2026-12-12T00:00:00+05:45',
  REGISTRATION_CLOSES_AT: '2027-01-08T23:59:59+05:45'
};

describe('validateRegistrationUrl', () => {
  it('allows https URLs on docs.google.com and forms.gle', () => {
    expect(validateRegistrationUrl('https://forms.gle/abc')).toBe('https://forms.gle/abc');
    expect(validateRegistrationUrl(INTER_COLLEGE_URL)).toBe(INTER_COLLEGE_URL);
    expect(validateRegistrationUrl(OPEN_BRACKET_URL)).toBe(OPEN_BRACKET_URL);
  });

  it('rejects non-Google or non-https URLs', () => {
    expect(validateRegistrationUrl('http://forms.gle/abc')).toBe('');
    expect(validateRegistrationUrl('https://evil.com/forms')).toBe('');
    expect(validateRegistrationUrl('javascript:alert(1)')).toBe('');
    expect(validateRegistrationUrl('')).toBe('');
  });

  it('both chooser URLs pass check-links.mjs with rel="noopener noreferrer"', () => {
    const html = `
      <a href="${INTER_COLLEGE_URL}" target="_blank" rel="noopener noreferrer">Inter-College</a>
      <a href="${OPEN_BRACKET_URL}" target="_blank" rel="noopener noreferrer">Open Bracket</a>
    `;
    expect(checkFileContent(html, 'public')).toEqual([]);
  });
});

describe('getRegistrationState (mocked Nepal time UTC+5:45)', () => {
  it('Dec 11 2026 -> opens popup with countdown and no form links', () => {
    const now = Date.parse('2026-12-11T23:59:59+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('before-open');
    expect(res.statusLine).toBe('Opens Dec 12, 2026');
    expect(res.modalBody).toBe('Registration form will open from December 12, 2026.');
    expect(res.showCountdown).toBe(true);
    expect(res.showChooser).toBe(false);
    expect(res.forms).toEqual({ interCollege: '', openBracket: '' });
  });

  it('2026-12-12T00:00:00+05:45 -> chooser with 2 exact Google Form links', () => {
    const now = Date.parse('2026-12-12T00:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('open-chooser');
    expect(res.statusLine).toBe('Registration open · closes Jan 8, 2027');
    expect(res.showChooser).toBe(true);
    expect(res.forms.interCollege).toBe(INTER_COLLEGE_URL);
    expect(res.forms.openBracket).toBe(OPEN_BRACKET_URL);
  });

  it('Jan 5 2027 -> chooser with 2 exact Google Form links', () => {
    const now = Date.parse('2027-01-05T12:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('open-chooser');
    expect(res.statusLine).toBe('Registration open · closes Jan 8, 2027');
    expect(res.showChooser).toBe(true);
    expect(res.forms.interCollege).toBe(INTER_COLLEGE_URL);
    expect(res.forms.openBracket).toBe(OPEN_BRACKET_URL);
  });

  it('Jan 9 2027 -> chooser still shows with ended status line', () => {
    const now = Date.parse('2027-01-09T00:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('after-close-chooser');
    expect(res.statusLine).toBe('Registration period has ended');
    expect(res.showChooser).toBe(true);
    expect(res.forms.interCollege).toBe(INTER_COLLEGE_URL);
    expect(res.forms.openBracket).toBe(OPEN_BRACKET_URL);
  });

  it('hides one option if invalid, and shows opening soon if both are missing/invalid', () => {
    const now = Date.parse('2026-12-20T12:00:00+05:45');
    const oneInvalid = getRegistrationState(now, {
      ...BASE_CONFIG,
      REGISTRATION_FORMS: {
        interCollege: 'https://evil.com/phish',
        openBracket: OPEN_BRACKET_URL
      }
    });
    expect(oneInvalid.showChooser).toBe(true);
    expect(oneInvalid.forms.interCollege).toBe('');
    expect(oneInvalid.forms.openBracket).toBe(OPEN_BRACKET_URL);

    const bothMissing = getRegistrationState(now, {
      ...BASE_CONFIG,
      REGISTRATION_FORMS: { interCollege: '', openBracket: 'https://evil.com/form' }
    });
    expect(bothMissing.state).toBe('open-pending');
    expect(bothMissing.showChooser).toBe(false);
    expect(bothMissing.modalBody).toBe('Registration is opening soon. Please check back shortly.');
  });
});
