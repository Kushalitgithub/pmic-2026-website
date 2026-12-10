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
 * Evaluate registration state from a UTC+5:45 timestamp comparison.
 * @param {number} nowMs
 * @param {{ REGISTRATION_URL: string, REGISTRATION_OPENS_AT: string, REGISTRATION_CLOSES_AT: string }} config
 */
export function getRegistrationState(nowMs, config) {
  const opensMs = Date.parse(config.REGISTRATION_OPENS_AT);
  const closesMs = Date.parse(config.REGISTRATION_CLOSES_AT);
  const validUrl = validateRegistrationUrl(config.REGISTRATION_URL);

  if (nowMs < opensMs) {
    return {
      state: 'before-open',
      statusLine: 'Opens Dec 12, 2026',
      modalTitle: 'Registration Opens Dec 12',
      modalBody: 'Registration form will open from December 12, 2026.',
      modalSub: 'Follow us on Instagram, TikTok and YouTube for updates.',
      showCountdown: true,
      openUrl: ''
    };
  }

  if (nowMs <= closesMs) {
    if (validUrl) {
      return {
        state: 'open-ready',
        statusLine: 'Registration open · closes Jan 8',
        modalTitle: '',
        modalBody: '',
        modalSub: '',
        showCountdown: false,
        openUrl: validUrl
      };
    }

    return {
      state: 'open-pending',
      statusLine: 'Registration opening soon',
      modalTitle: 'Registration Opening Soon',
      modalBody: 'Registration is opening soon. Please check back shortly.',
      modalSub: 'Follow us on Instagram, TikTok and YouTube for updates.',
      showCountdown: false,
      openUrl: ''
    };
  }

  return {
    state: 'closed',
    statusLine: 'Registration closed',
    modalTitle: 'Registration Closed',
    modalBody: 'Registration is closed. Thank you for the response. Follow us for match updates.',
    modalSub: 'Follow us on Instagram, TikTok and YouTube for updates.',
    showCountdown: false,
    openUrl: ''
  };
}
