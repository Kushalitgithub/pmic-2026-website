import { describe, it, expect } from 'vitest';
import { getRegistrationState, validateRegistrationUrl } from '../public/js/registration.js';

const BASE_CONFIG = {
  REGISTRATION_URL: 'https://forms.gle/test123',
  REGISTRATION_OPENS_AT: '2026-12-12T00:00:00+05:45',
  REGISTRATION_CLOSES_AT: '2027-01-08T23:59:59+05:45'
};

describe('validateRegistrationUrl', () => {
  it('allows https URLs on docs.google.com and forms.gle', () => {
    expect(validateRegistrationUrl('https://forms.gle/abc')).toBe('https://forms.gle/abc');
    expect(validateRegistrationUrl('https://docs.google.com/forms/d/e/123/viewform')).toBe(
      'https://docs.google.com/forms/d/e/123/viewform'
    );
  });

  it('rejects non-https or disallowed hosts', () => {
    expect(validateRegistrationUrl('http://forms.gle/abc')).toBe('');
    expect(validateRegistrationUrl('https://evil.com/forms')).toBe('');
    expect(validateRegistrationUrl('javascript:alert(1)')).toBe('');
    expect(validateRegistrationUrl('')).toBe('');
  });
});

describe('getRegistrationState (mocked Nepal time UTC+5:45)', () => {
  it('1. before open date: returns before-open with countdown and no URL', () => {
    const now = Date.parse('2026-12-11T23:59:59+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('before-open');
    expect(res.statusLine).toBe('Opens Dec 12, 2026');
    expect(res.modalBody).toBe('Registration form will open from December 12, 2026.');
    expect(res.showCountdown).toBe(true);
    expect(res.openUrl).toBe('');
  });

  it('2. open window with valid URL: returns open-ready with URL', () => {
    const now = Date.parse('2026-12-12T00:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('open-ready');
    expect(res.statusLine).toBe('Registration open · closes Jan 8');
    expect(res.openUrl).toBe('https://forms.gle/test123');
  });

  it('3. open window with empty or disallowed URL: returns open-pending modal', () => {
    const now = Date.parse('2026-12-20T12:00:00+05:45');
    const resEmpty = getRegistrationState(now, { ...BASE_CONFIG, REGISTRATION_URL: '' });
    expect(resEmpty.state).toBe('open-pending');
    expect(resEmpty.modalBody).toBe('Registration is opening soon. Please check back shortly.');
    expect(resEmpty.showCountdown).toBe(false);
    expect(resEmpty.openUrl).toBe('');

    const resBad = getRegistrationState(now, { ...BASE_CONFIG, REGISTRATION_URL: 'https://evil.com/form' });
    expect(resBad.state).toBe('open-pending');
    expect(resBad.openUrl).toBe('');
  });

  it('4. after close date: returns closed modal', () => {
    const now = Date.parse('2027-01-09T00:00:00+05:45');
    const res = getRegistrationState(now, BASE_CONFIG);
    expect(res.state).toBe('closed');
    expect(res.statusLine).toBe('Registration closed');
    expect(res.modalBody).toBe('Registration is closed. Thank you for the response. Follow us for match updates.');
    expect(res.showCountdown).toBe(false);
    expect(res.openUrl).toBe('');
  });
});
