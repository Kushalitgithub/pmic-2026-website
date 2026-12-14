const ALLOWED_REG_HOSTS = new Set(['docs.google.com', 'forms.gle']);

/**
 * Only allow https URLs on docs.google.com or forms.gle; otherwise treat as not set.
 */
export function validateRegistrationUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }
  if (parsed.protocol !== 'https:') return '';
  if (parsed.username || parsed.password) return '';
  if (!ALLOWED_REG_HOSTS.has(parsed.hostname)) return '';
  return parsed.toString();
}

/**
 * Evaluate registration state from UTC+5:45 timestamps.
 * From REGISTRATION_OPENS_AT onward (including after REGISTRATION_CLOSES_AT),
 * returns the validated Inter-College and Open Bracket form URLs for the chooser.
 *
 * @param {number} nowMs
 * @param {{ REGISTRATION_FORMS: { interCollege: string, openBracket: string }, REGISTRATION_OPENS_AT: string, REGISTRATION_CLOSES_AT: string }} config
 */
export function getRegistrationState(nowMs, config) {
  const opensMs = Date.parse(config.REGISTRATION_OPENS_AT);
  const closesMs = Date.parse(config.REGISTRATION_CLOSES_AT);
  const formsInput = config.REGISTRATION_FORMS || {};
  const interCollege = validateRegistrationUrl(formsInput.interCollege);
  const openBracket = validateRegistrationUrl(formsInput.openBracket);

  if (nowMs < opensMs) {
    return {
      state: 'before-open',
      statusLine: 'Opens Dec 12, 2026',
      modalTitle: 'Registration Opens Dec 12',
      modalBody: 'Registration form will open from December 12, 2026.',
      modalSub: 'Follow us on Discord, Instagram, TikTok and YouTube for updates.',
      showCountdown: true,
      showChooser: false,
      forms: { interCollege: '', openBracket: '' }
    };
  }

  const statusLine =
    nowMs <= closesMs
      ? 'Registration open · closes Jan 8, 2027'
      : 'Registration period has ended';

  if (interCollege || openBracket) {
    return {
      state: nowMs <= closesMs ? 'open-chooser' : 'after-close-chooser',
      statusLine,
      modalTitle: 'Choose Registration Type',
      modalBody: '',
      modalSub: '',
      showCountdown: false,
      showChooser: true,
      forms: { interCollege, openBracket }
    };
  }

  return {
    state: 'open-pending',
    statusLine,
    modalTitle: 'Registration Opening Soon',
    modalBody: 'Registration is opening soon. Please check back shortly.',
    modalSub: 'Follow us on Discord, Instagram, TikTok and YouTube for updates.',
    showCountdown: false,
    showChooser: false,
    forms: { interCollege: '', openBracket: '' }
  };
}
