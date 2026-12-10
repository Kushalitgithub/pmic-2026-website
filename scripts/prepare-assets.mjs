import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { siDiscord, siInstagram, siTiktok, siYoutube } from 'simple-icons';

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, 'public');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

async function prepareLogosAndFavicons() {
  const srcLogos = path.join(ROOT, 'assets', 'logos');
  const destLogos = path.join(PUBLIC, 'assets', 'logos');
  const destIcons = path.join(PUBLIC, 'assets', 'icons');
  ensureDir(destLogos);
  ensureDir(destIcons);

  const logoFiles = ['iims-college-logo.png', 'iec-esports-club-logo.png'];
  for (const file of logoFiles) {
    const src = path.join(srcLogos, file);
    const dest = path.join(destLogos, file);
    fs.copyFileSync(src, dest);

    const base = file.replace(/\.png$/i, '');
    await sharp(src).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(destLogos, `${base}.webp`));
    await sharp(src).avif({ quality: 80 }).toFile(path.join(destLogos, `${base}.avif`));
  }

  // Derive favicon sizes from IEC logo on dark #0A0B0E square canvas with padding
  const iecPath = path.join(srcLogos, 'iec-esports-club-logo.png');
  const sizes = [
    { name: 'favicon-16x16.png', size: 16, pad: 2 },
    { name: 'favicon-32x32.png', size: 32, pad: 4 },
    { name: 'apple-touch-icon.png', size: 180, pad: 24 },
    { name: 'icon-192.png', size: 192, pad: 24 },
    { name: 'icon-512.png', size: 512, pad: 64 }
  ];

  for (const { name, size, pad } of sizes) {
    const inner = size - pad * 2;
    const resizedLogo = await sharp(iecPath)
      .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .toBuffer();

    await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 10, g: 11, b: 14, alpha: 1 }
      }
    })
      .composite([{ input: resizedLogo, gravity: 'center' }])
      .png()
      .toFile(path.join(destIcons, name));
  }

  // Generate OG Image (1200x630) using both official logos
  const iimsPath = path.join(srcLogos, 'iims-college-logo.png');
  const iecOg = await sharp(iecPath)
    .resize(260, 260, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();
  const iimsOg = await sharp(iimsPath)
    .resize(340, 180, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const ogSvgOverlay = Buffer.from(`
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0A0B0E"/>
          <stop offset="60%" stop-color="#12141A"/>
          <stop offset="100%" stop-color="#1B1E26"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#bg)"/>
      <polygon points="0,0 1200,0 1200,8 0,8" fill="#F2A900"/>
      <polygon points="820,0 1200,0 1200,630 680,630" fill="#F2A900" opacity="0.08"/>
      <text x="90" y="340" font-family="sans-serif" font-weight="900" font-size="78" fill="#FFFFFF" letter-spacing="2">IIMS PMIC 2026</text>
      <text x="90" y="405" font-family="sans-serif" font-weight="700" font-size="30" fill="#F2A900" letter-spacing="3">PUBG MOBILE INTER-COLLEGE CHAMPIONSHIP</text>
      <text x="90" y="475" font-family="sans-serif" font-weight="600" font-size="24" fill="#A1A7B5">512 TEAMS  •  2,048 PLAYERS  •  NPR 5,50,000 PRIZE POOL  •  JAN 30 GRAND FINAL</text>
      <text x="90" y="555" font-family="sans-serif" font-weight="600" font-size="20" fill="#6B7280">HOSTED BY IIMS COLLEGE, KATHMANDU  |  PRESENTED BY IIMS ESPORTS CLUB</text>
    </svg>
  `);

  await sharp(ogSvgOverlay)
    .composite([
      { input: iimsOg, top: 80, left: 90 },
      { input: iecOg, top: 60, left: 490 }
    ])
    .png()
    .toFile(path.join(destIcons, 'og-image.png'));
}

function copyVendorLibs() {
  const vendorDir = path.join(PUBLIC, 'vendor');
  ensureDir(vendorDir);

  fs.copyFileSync(
    path.join(ROOT, 'node_modules/gsap/dist/gsap.min.js'),
    path.join(vendorDir, 'gsap.min.js')
  );
  fs.copyFileSync(
    path.join(ROOT, 'node_modules/gsap/dist/ScrollTrigger.min.js'),
    path.join(vendorDir, 'ScrollTrigger.min.js')
  );
  fs.copyFileSync(
    path.join(ROOT, 'node_modules/lenis/dist/lenis.min.js'),
    path.join(vendorDir, 'lenis.min.js')
  );
}

function copySelfHostedFonts() {
  const fontsDir = path.join(PUBLIC, 'assets', 'fonts');
  ensureDir(fontsDir);

  const packages = [
    { pkg: '@fontsource/oswald', files: ['oswald-latin-600-normal.woff2', 'oswald-latin-700-normal.woff2'] },
    { pkg: '@fontsource/rajdhani', files: ['rajdhani-latin-500-normal.woff2', 'rajdhani-latin-600-normal.woff2', 'rajdhani-latin-700-normal.woff2'] },
    { pkg: '@fontsource/inter', files: ['inter-latin-400-normal.woff2', 'inter-latin-500-normal.woff2', 'inter-latin-600-normal.woff2', 'inter-latin-700-normal.woff2'] }
  ];

  for (const { pkg, files } of packages) {
    const srcDir = path.join(ROOT, 'node_modules', pkg, 'files');
    for (const f of files) {
      fs.copyFileSync(path.join(srcDir, f), path.join(fontsDir, f));
    }
  }
}

function generateSocialSpriteAndData() {
  const iconsDir = path.join(PUBLIC, 'assets', 'icons');
  ensureDir(iconsDir);

  const icons = [
    { id: 'icon-discord', icon: siDiscord },
    { id: 'icon-instagram', icon: siInstagram },
    { id: 'icon-tiktok', icon: siTiktok },
    { id: 'icon-youtube', icon: siYoutube }
  ];

  const symbols = icons
    .map(({ id, icon }) => `  <symbol id="${id}" viewBox="0 0 24 24"><path d="${icon.path}"/></symbol>`)
    .join('\n');

  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${symbols}\n</svg>\n`;
  fs.writeFileSync(path.join(iconsDir, 'socials-sprite.svg'), sprite, 'utf8');

  // Also write /public/js/socials.js with the exact single source of truth + SVG path strings from simple-icons
  const jsDir = path.join(PUBLIC, 'js');
  ensureDir(jsDir);

  const socialsModule = `// Single source of truth for IIMS eSports Club social links & Simple-Icons SVG paths
export const SOCIALS = [
  {
    id: 'discord',
    name: 'Discord',
    handle: 'discord.gg/95tUESzMg',
    url: 'https://discord.gg/95tUESzMg',
    ariaLabel: 'IIMS eSports Club on Discord (opens in a new tab)',
    roleTitle: 'SQUAD LOBBY & SUPPORT',
    description: 'Join our Discord for updates, team-finding, match room IDs, and support.',
    cta: 'Join Discord',
    featured: true,
    path: '${siDiscord.path}'
  },
  {
    id: 'instagram',
    name: 'Instagram',
    handle: '@iims_esports_club',
    url: 'https://www.instagram.com/iims_esports_club',
    ariaLabel: 'IIMS eSports Club on Instagram (opens in a new tab)',
    roleTitle: 'NEWS & REELS',
    description: 'Daily match schedules, bracket updates, team spotlights, and event reels.',
    cta: 'Follow',
    featured: false,
    path: '${siInstagram.path}'
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    handle: '@iims_esports_club',
    url: 'https://www.tiktok.com/@iims_esports_club',
    ariaLabel: 'IIMS eSports Club on TikTok (opens in a new tab)',
    roleTitle: 'CLUTCH HIGHLIGHTS',
    description: 'Top plays, squad wipes, behind-the-scenes clips, and tournament highlights.',
    cta: 'Watch Clips',
    featured: false,
    path: '${siTiktok.path}'
  },
  {
    id: 'youtube',
    name: 'YouTube',
    handle: '@IIMSEsportsClub',
    url: 'https://www.youtube.com/@IIMSEsportsClub',
    ariaLabel: 'IIMS eSports Club on YouTube (opens in a new tab)',
    roleTitle: 'LIVESTREAM & FINAL',
    description: 'Official livestream broadcasts and the live Grand Final on January 30.',
    cta: 'Subscribe',
    featured: false,
    path: '${siYoutube.path}'
  }
];
`;
  fs.writeFileSync(path.join(jsDir, 'socials.js'), socialsModule, 'utf8');
}

function requirePath(p, what) {
  if (!fs.existsSync(p)) {
    console.error(`BUILD ERROR: required ${what} not found: ${p}`);
    process.exit(1);
  }
}

async function main() {
  requirePath(path.join(ROOT, 'assets', 'logos'), 'source logos directory');
  requirePath(path.join(ROOT, 'assets', 'logos', 'iims-college-logo.png'), 'source logo');
  requirePath(path.join(ROOT, 'assets', 'logos', 'iec-esports-club-logo.png'), 'source logo');
  await prepareLogosAndFavicons();
  copyVendorLibs();
  copySelfHostedFonts();
  generateSocialSpriteAndData();
  console.log('Assets, vendor libs, fonts, and socials.js prepared in /public.');

  // Build-time safety scans (fail the build on violation).
  execFileSync('node', [path.join(ROOT, 'scripts', 'scan-svg.mjs')], { stdio: 'inherit' });
  execFileSync('node', [path.join(ROOT, 'scripts', 'check-links.mjs')], { stdio: 'inherit' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
