# IIMS PMIC 2026 — Theme Analysis & Design System Notes

Source references: `/reference/theme/theme1.png` through `theme4.png` (visual reference only; zero copyrighted artwork or logos are copied into `/public`).

---

## 1. Color Palette

| Role | Hex | Usage |
|---|---|---|
| **Obsidian Base** | `#0A0B0E` | Primary page background, deep shadows |
| **Tactical Charcoal** | `#12141A` | Elevated section backgrounds, card surfaces |
| **Armored Slate** | `#1B1E26` | Secondary buttons, HUD panels, table headers |
| **Amber Primary** | `#F2A900` | Primary CTAs (`REGISTER NOW`), active states, highlights |
| **Amber Glow** | `#FFB81C` | Hover state for primary CTA, focus rings, key accents |
| **IIMS Crimson** | `#C8102E` | Secondary institutional accent, live/urgent badges, kill-feed eliminations |
| **Safe-Zone Steel Blue** | `#3B82F6` / `#38BDF8` | Shrinking safe-zone ring, tactical radar/grid accents |
| **Pure White** | `#FFFFFF` | Stacked hero display headlines, primary text |
| **Tactical Ash** | `#A1A7B5` | Body copy, subtitles, metadata |
| **Grid Hairline** | `rgba(255, 255, 255, 0.06)` | Diagonal tactical grid overlay & map lines |

---

## 2. Typography

- **Display / Headlines**: Condensed, ultra-bold uppercase sans-serif (`Oswald`, weights 600–700), tight line-height (`0.92`–`0.98`), slight negative letter-spacing (`-0.02em`). Inspired by the stacked left-aligned `"PLAY / SURVIVE / WIN"` treatment.
- **UI / Subheadings**: Technical geometric sans-serif (`Rajdhani`, weights 500–700) for HUD chips, stats, countdowns, and uppercase labels with wide tracking (`0.08em`–`0.14em`).
- **Body Copy**: Clean, high-legibility sans-serif (`Inter`, weights 400–600) for rules, FAQ, and descriptions.
- **Self-Hosted**: All fonts bundled locally from `@fontsource` with `font-display: swap`.

---

## 3. Gradients & Atmospheric Moods

The 4 theme images establish distinct atmospheric lighting moods that the hero cycles through subtly using original CSS/SVG/canvas layers:
1. **Golden-Hour Dusk (`theme1` / `theme4`)**: Warm amber-ochre horizon glow (`radial-gradient(circle at 68% 45%, rgba(242, 169, 0, 0.24), transparent 58%)`) over deep obsidian.
2. **Tactical Storm (`theme3`)**: Cold steel-blue storm sky (`radial-gradient(circle at 30% 35%, rgba(56, 189, 248, 0.20), transparent 60%)`) with slate vignette.
3. **Grid-Dark Stealth (`theme2`)**: High-contrast near-black (`#0A0B0E`) with subtle crimson rim light (`rgba(200, 16, 46, 0.16)`) and crisp diagonal map grid lines.

---

## 4. Layout & Structural Motifs

- **Diagonal Split-Panel Layout**: Sharp diagonal clip-paths (`polygon(...)`) separating hero focal zones, section transitions, and card accents.
- **Tactical Grid / Map Line Overlay**: Angled (`-12deg` to `-18deg`) subtle coordinate grid lines (`1px solid rgba(255,255,255,0.06)`) + topographic contour SVG lines.
- **Atmosphere**: Drifting low-opacity smoke/ember particles on canvas (paused off-screen and under `prefers-reduced-motion`).
- **Character Silhouettes (Original SVG)**:
  - Layered parallax **Level 3 helmet** operator silhouette.
  - **Tactical backpack** soldier silhouette in ready stance.
  - **Plane flyover** + **Airdrop crate with parachute** descending on scroll.
  - **Crosshair / scope** reticle tracking pointer on desktop and touch-drag/gyro-tilt on mobile.

---

## 5. UI Patterns

- **Sticky Navigation**: Clean dark bar with IIMS + IEC white logos on the left, uppercase nav links, compact monochrome social icon row, and clipped-corner amber `REGISTER NOW` CTA.
- **Game-UI Buttons**: Clipped top-left / bottom-right corners (`clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)`), amber fill with dark text (`#0A0B0E`), subtle glow on hover.
- **HUD Corner Brackets**: 4-corner tactical L-brackets on tournament cards, stat chips, and squad-invite social cards.
- **Kill-Feed Ticker**: Horizontal scrolling tactical ticker showing tournament milestones & live status updates.
- **Shrinking Safe-Zone**: Scroll-synced visualization showing `ALL TEAMS → 100 → 32 → 16 → 1 Champion` inside concentric blue/white safe-zone rings.

---

## 6. CSS Variables

```css
:root {
  --bg-base: #0A0B0E;
  --bg-surface: #12141A;
  --bg-elevated: #1B1E26;
  --bg-glass: rgba(18, 20, 26, 0.82);

  --accent-amber: #F2A900;
  --accent-amber-hover: #FFB81C;
  --accent-amber-glow: rgba(242, 169, 0, 0.35);
  --accent-crimson: #C8102E;
  --accent-blue: #38BDF8;
  --accent-zone: #3B82F6;

  --text-primary: #FFFFFF;
  --text-secondary: #A1A7B5;
  --text-muted: #6B7280;

  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-hud: rgba(242, 169, 0, 0.35);
  --grid-line: rgba(255, 255, 255, 0.055);

  --font-display: 'Oswald', sans-serif;
  --font-tech: 'Rajdhani', sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;

  --clip-btn: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
  --clip-card: polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px);
}
```
