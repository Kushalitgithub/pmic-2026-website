/**
 * scripts/generate-config.mjs
 *
 * Build-time config.json generation for the fully-static deployment option (b)
 * (Netlify / Cloudflare Pages). Reads REGISTRATION_FORMS_* and SOCIAL_* from env,
 * validates them the same way the server does, and writes public/config.json.
 * The frontend falls back to /api/config; when that endpoint doesn't exist it
 * reads config.json instead (handled by frontend JS in deployment option b).
 */

import fs from 'node:fs';
import path from 'node:path';

const PUBLIC = path.join(process.cwd(), 'public');
const DATES = {
  registrationOpensAt: '2026-12-12T00:00:00+05:45',
  registrationClosesAt: '2027-01-08T23:59:59+05:45',
  grandFinalAt: '2027-01-30T10:00:00+05:45',
};

const SOCIAL_HOST_ALLOWLIST = new Set([
  'discord.gg',
  'instagram.com',
  'www.instagram.com',
  'tiktok.com',
  'www.tiktok.com',
  'youtube.com',
  'www.youtube.com',
]);
const REGISTRATION_HOST_ALLOWLIST = new Set(['docs.google.com', 'forms.gle']);

function validateUrl(value, allowlist) {
  const v = value.trim();
  if (!v) return { ok: false, reason: 'empty', url: '' };
  let parsed;
  try { parsed = new URL(v); } catch { return { ok: false, reason: 'unparseable', url: v }; }
  if (parsed.protocol !== 'https:') return { ok: false, reason: 'not https', url: v };
  if (parsed.username || parsed.password) return { ok: false, reason: 'credentials', url: v };
  if (!allowlist.has(parsed.hostname)) return { ok: false, reason: 'host not allowed', url: v };
  return { ok: true, url: v };
}

function main() {
  const interCollege = process.env.REGISTRATION_FORM_INTER_COLLEGE || '';
  const openBracket = process.env.REGISTRATION_FORM_OPEN_BRACKET || '';
  let registrationOpen = false;
  for (const [label, url] of [['REGISTRATION_FORM_INTER_COLLEGE', interCollege], ['REGISTRATION_FORM_OPEN_BRACKET', openBracket]]) {
    if (url) {
      const reg = validateUrl(url, REGISTRATION_HOST_ALLOWLIST);
      if (!reg.ok) {
        console.error(`generate-config: Invalid ${label}: ${reg.reason}`);
        process.exit(1);
      }
    }
  }
  if (interCollege || openBracket) {
    const now = Date.now();
    registrationOpen = now >= new Date(DATES.registrationOpensAt).getTime() && now <= new Date(DATES.registrationClosesAt).getTime();
  }

  const socials = {};
  for (const [key, envKey] of [['discord','SOCIAL_DISCORD'],['instagram','SOCIAL_INSTAGRAM'],['tiktok','SOCIAL_TIKTOK'],['youtube','SOCIAL_YOUTUBE']]) {
    const s = validateUrl(process.env[envKey] || '', SOCIAL_HOST_ALLOWLIST);
    if (!s.ok) {
      console.error(`generate-config: Invalid ${envKey}: ${s.reason}`);
      process.exit(1);
    }
    socials[key] = s.url;
  }

  const config = {
    registrationForms: { interCollege, openBracket },
    registrationOpen,
    registrationOpensAt: DATES.registrationOpensAt,
    registrationClosesAt: DATES.registrationClosesAt,
    grandFinalAt: DATES.grandFinalAt,
    guestsVisible: false,
    socials,
    generatedAt: new Date().toISOString(),
  };

  fs.mkdirSync(PUBLIC, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC, 'config.json'), JSON.stringify(config, null, 2), 'utf8');
  console.log('generate-config: public/config.json written.');
}

main();
