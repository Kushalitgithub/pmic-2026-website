import { describe, it, expect } from 'vitest';
import { getRegistrationState, validateRegistrationUrl } from '../public/js/registration.js';

const BASE_CONFIG = {
  REGISTRATION_URL:
    'https://docs.google.com/forms/d/e/1FAIpQLSc-RnpibOHiNFFlaktzTLnjgTgvLwHWd7xun2JFv1wM_j9c5w/viewform?usp=publish-editor',
  REGISTRATION_OPENS_AT: '2026-12-12T00:00:00+05:45',
  REGISTRATION_CLOSES_AT: '2027-01-08T23:59:59+05:45'
};

describe('validateRegistrationUrl', () => {
  it('allows https URLs on docs.google.com and forms.gle', () => {
    expect(validateRegistrationUrl('https://forms.gle/abc')).toBe('https://forms.gle/abc');
    expect(validateRegistrationUrl(BASE_CONFIG.REGISTRATION_URL)).toBe(BASE_CONFIG.REGISTRATION_URL);
  });

  it('rejects non-https or disallowed hosts', () => {
    expect(validateRegistrationUrl('http://forms.gle/abc')).toBe('');
    expect(validateRegistrationUrl('https://evil.com/forms')).toBe('');
    expect(validateRegistrationUrl('javascript:alert(1)')).toBe('');
    expect(validateRegistrationUrl('')).toBe('');
  });
});

describe('getRegistrationState (mocked Nepal time UTC+5:45)', () => {
  it('Dec 11 2026 -> popup with countdown and no URL', () => {
    const now = Date.parse('2026-12-11T23:59:59+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('before-open');
    expect(res.statusLine).toBe('Opens Dec 12, 2026');
    expect(res.modalBody).toBe('Registration form will open from December 12, 2026.');
    expect(res.showCountdown).toBe(true);
    expect(res.openUrl).toBe('');
  });

  it('2026-12-12T00:00:00+05:45 -> opens the form', () => {
    const now = Date.parse('2026-12-12T00:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('open-ready');
    expect(res.statusLine).toBe('Registration open · closes Jan 8, 2027');
    expect(res.openUrl).toBe(BASE_CONFIG.REGISTRATION_URL);
  });

  it('Jan 5 2027 -> opens the form', () => {
    const now = Date.parse('2027-01-05T12:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('open-ready');
    expect(res.statusLine).toBe('Registration open · closes Jan 8, 2027');
    expect(res.openUrl).toBe(BASE_CONFIG.REGISTRATION_URL);
  });

  it('Jan 9 2027 -> still opens the form with ended status line', () => {
    const now = Date.parse('2027-01-09T00:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('after-close-form');
    expect(res.statusLine).toBe('Registration period has ended');
    expect(res.openUrl).toBe(BASE_CONFIG.REGISTRATION_URL);
  });

  it('missing or disallowed URL during open window -> opening soon popup', () => {
    const now = Date.parse('2026-12-20T12:00:00+05:45');
    const resEmpty = getRegistrationState(now, { ...BASE_CONFIG, REGISTRATION_URL: '' });
    expect(resEmpty.state).toBe('open-pending');
    expect(resEmpty.modalBody).toBe('Registration is opening soon. Please check back shortly.');
    expect(resEmpty.openUrl).toBe('');

    const resBad = getRegistrationState(now, { ...BASE_CONFIG, REGISTRATION_URL: 'https://evil.com/form' });
    expect(resBad.state).toBe('open-pending');
    expect(resBad.openUrl).toBe('');
  });
});
