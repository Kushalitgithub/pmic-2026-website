import { SOCIALS } from './socials.js';
import { getRegistrationState } from './registration.js';

// =========================================================
// CONFIGURATION
// =========================================================
const CONFIG = {
  REGISTRATION_FORMS: {
    interCollege: 'https://docs.google.com/forms/d/e/1FAIpQLSfLb4MtKqiRR2G1FR9kvSwqefuzLxw5KdNDYIglrdeIYhLNiA/viewform',
    openBracket: 'https://docs.google.com/forms/d/e/1FAIpQLSc-RnpibOHiNFFlaktzTLnjgTgvLwHWd7xun2JFv1wM_j9c5w/viewform'
  },
  REGISTRATION_OPENS_AT: '2026-12-12T00:00:00+05:45',
  REGISTRATION_CLOSES_AT: '2027-01-08T23:59:59+05:45'
};
const SHOW_GUESTS = false;   // Set true only when guest attendance is confirmed

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isLowEndDevice =
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
  (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
  (navigator.connection && navigator.connection.saveData === true);

// =========================================================
// SAFE SVG & SOCIAL RENDERING (No innerHTML)
// =========================================================
function createSocialSvg(pathData) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', pathData);
  svg.appendChild(path);
  return svg;
}

function createIconLink(social) {
  const a = document.createElement('a');
  a.href = social.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.className = 'social-link';
  a.dataset.platform = social.id;
  a.setAttribute('aria-label', social.ariaLabel);
  a.appendChild(createSocialSvg(social.path));
  return a;
}

function renderSocialSlots() {
  const navSlot = document.querySelector('[data-social-slot="nav"]');
  const mobileSlot = document.querySelector('[data-social-slot="mobile-menu"]');
  const heroSlot = document.querySelector('[data-social-slot="hero"]');
  const cardsSlot = document.querySelector('[data-social-slot="cards"]');
  const footerSlot = document.querySelector('[data-social-slot="footer"]');
  const modalSlot = document.querySelector('[data-social-slot="modal"]');

  SOCIALS.forEach((social) => {
    if (navSlot) navSlot.appendChild(createIconLink(social));
    if (mobileSlot) mobileSlot.appendChild(createIconLink(social));
    if (heroSlot) heroSlot.appendChild(createIconLink(social));
    if (modalSlot) modalSlot.appendChild(createIconLink(social));

    if (cardsSlot) {
      const card = document.createElement('article');
      card.className = social.featured
        ? 'hud-card squad-card squad-card--featured'
        : 'hud-card squad-card';

      const top = document.createElement('div');
      const head = document.createElement('div');
      head.className = 'squad-card__head';

      const role = document.createElement('span');
      role.className = 'squad-card__role';
      role.textContent = social.roleTitle;

      const iconWrap = createIconLink(social);
      head.appendChild(role);
      head.appendChild(iconWrap);

      const name = document.createElement('h3');
      name.className = 'squad-card__name';
      name.textContent = social.name;

      const handle = document.createElement('div');
      handle.className = 'squad-card__handle';
      handle.textContent = social.handle;

      const desc = document.createElement('p');
      desc.className = 'squad-card__desc';
      desc.textContent = social.description;

      top.appendChild(head);
      top.appendChild(name);
      top.appendChild(handle);
      top.appendChild(desc);

      const cta = document.createElement('a');
      cta.href = social.url;
      cta.target = '_blank';
      cta.rel = 'noopener noreferrer';
      cta.className = social.featured ? 'btn btn--primary' : 'btn btn--secondary';
      cta.textContent = social.cta;
      cta.setAttribute('aria-label', `${social.cta} — ${social.ariaLabel}`);

      card.appendChild(top);
      card.appendChild(cta);
      cardsSlot.appendChild(card);
    }

    if (footerSlot) {
      const row = document.createElement('a');
      row.href = social.url;
      row.target = '_blank';
      row.rel = 'noopener noreferrer';
      row.className = 'footer-social-row';
      row.setAttribute('aria-label', social.ariaLabel);

      const iconBox = document.createElement('span');
      iconBox.className = 'social-link';
      iconBox.dataset.platform = social.id;
      iconBox.appendChild(createSocialSvg(social.path));

      const label = document.createElement('span');
      label.textContent = `${social.name} · ${social.handle}`;

      row.appendChild(iconBox);
      row.appendChild(label);
      footerSlot.appendChild(row);
    }
  });
}

// =========================================================
// REGISTRATION URL, STATUS & ACCESSIBLE MODAL
// =========================================================
function updateRegistrationStatus() {
  const info = getRegistrationState(Date.now(), CONFIG);
  const statusLine = document.getElementById('reg-status-line');
  if (statusLine) {
    statusLine.textContent = info.statusLine;
  }

  const ctas = document.querySelectorAll('[data-register-cta]');
  ctas.forEach((el) => {
    el.setAttribute('href', '#registration');
    el.removeAttribute('target');
    el.removeAttribute('rel');
  });

  return info;
}

function initRegistration() {
  updateRegistrationStatus();
  setInterval(updateRegistrationStatus, 60000);

  const modal = document.getElementById('reg-modal');
  const dialogEl = modal ? modal.querySelector('.reg-modal__dialog') : null;
  const backdrop = document.getElementById('reg-modal-backdrop');
  const closeBtn = document.getElementById('reg-modal-close');
  const titleEl = document.getElementById('reg-modal-title');
  const bodyEl = document.getElementById('reg-modal-body');
  const subEl = document.getElementById('reg-modal-sub');
  const countdownEl = document.getElementById('reg-modal-countdown');
  const modalSocialsEl = modal ? modal.querySelector('[data-social-slot="modal"]') : null;
  const chooserEl = document.getElementById('reg-chooser');
  const interLink = document.getElementById('reg-option-inter');
  const openLink = document.getElementById('reg-option-open');
  const ctas = document.querySelectorAll('[data-register-cta]');

  let lastTrigger = null;
  let countdownTimer = null;

  function updateModalCountdown() {
    if (!countdownEl || countdownEl.hidden) return;
    const target = Date.parse(CONFIG.REGISTRATION_OPENS_AT);
    const diff = Math.max(0, target - Date.now());
    const pad = (n) => String(n).padStart(2, '0');

    const d = countdownEl.querySelector('[data-modal-unit="days"]');
    const h = countdownEl.querySelector('[data-modal-unit="hours"]');
    const m = countdownEl.querySelector('[data-modal-unit="mins"]');
    const s = countdownEl.querySelector('[data-modal-unit="secs"]');

    if (d) d.textContent = pad(Math.floor(diff / 86400000));
    if (h) h.textContent = pad(Math.floor((diff % 86400000) / 3600000));
    if (m) m.textContent = pad(Math.floor((diff % 3600000) / 60000));
    if (s) s.textContent = pad(Math.floor((diff % 60000) / 1000));
  }

  function getFocusableElements() {
    if (!modal) return [];
    return Array.from(
      modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.hidden && !el.closest('[hidden]'));
  }

  function syncFloatingPillDialogState() {
    const pill = document.getElementById('floating-discord');
    const menu = document.getElementById('mobile-menu');
    if (!pill) return;
    const modalOpen = Boolean(modal && !modal.hidden);
    const menuOpen = Boolean(menu && menu.classList.contains('is-open'));
    pill.classList.toggle('is-dialog-open', modalOpen || menuOpen);
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    syncFloatingPillDialogState();
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  function syncChooserCard(el, url) {
    if (!el) return false;
    if (url) {
      el.setAttribute('href', url);
      el.hidden = false;
      return true;
    }
    el.removeAttribute('href');
    el.hidden = true;
    return false;
  }

  function openModal(info, triggerEl) {
    if (!modal) return;
    lastTrigger = triggerEl || document.activeElement;
    if (titleEl) titleEl.textContent = info.modalTitle;

    if (dialogEl) {
      dialogEl.classList.toggle('reg-modal__dialog--chooser', Boolean(info.showChooser));
    }

    if (info.showChooser && chooserEl) {
      chooserEl.hidden = false;
      if (bodyEl) bodyEl.hidden = true;
      if (subEl) subEl.hidden = true;
      if (modalSocialsEl) modalSocialsEl.hidden = true;
      if (countdownEl) countdownEl.hidden = true;

      const hasInter = syncChooserCard(interLink, info.forms.interCollege);
      const hasOpen = syncChooserCard(openLink, info.forms.openBracket);

      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      syncFloatingPillDialogState();
      const firstCard = hasInter ? interLink : hasOpen ? openLink : closeBtn;
      if (firstCard) firstCard.focus();
      return;
    }

    if (chooserEl) chooserEl.hidden = true;
    if (bodyEl) {
      bodyEl.textContent = info.modalBody;
      bodyEl.hidden = !info.modalBody;
    }
    if (subEl) {
      subEl.textContent = info.modalSub;
      subEl.hidden = !info.modalSub;
    }
    if (modalSocialsEl) modalSocialsEl.hidden = false;

    if (countdownEl) {
      countdownEl.hidden = !info.showCountdown;
      if (info.showCountdown) {
        updateModalCountdown();
        if (countdownTimer) clearInterval(countdownTimer);
        countdownTimer = setInterval(updateModalCountdown, 1000);
      }
    }

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    syncFloatingPillDialogState();
    if (closeBtn) closeBtn.focus();
  }

  ctas.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const info = updateRegistrationStatus();
      openModal(info, e.currentTarget);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (backdrop) backdrop.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusableElements();
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

async function initConfig() {
  const guestsSection = document.getElementById('guests');
  if (guestsSection) {
    guestsSection.hidden = !SHOW_GUESTS;
  }

  try {
    const res = await fetch('/api/config', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.registrationForms) {
        CONFIG.REGISTRATION_FORMS = {
          interCollege: data.registrationForms.interCollege || CONFIG.REGISTRATION_FORMS.interCollege,
          openBracket: data.registrationForms.openBracket || CONFIG.REGISTRATION_FORMS.openBracket
        };
        updateRegistrationStatus();
      }
    }
  } catch {
    // Optional endpoint; ignore when running as static site
  }
}

// =========================================================
// LIVE COUNTDOWNS (NEPAL TIME UTC+5:45)
// =========================================================
function initCountdowns() {
  const grids = document.querySelectorAll('[data-countdown]');
  if (!grids.length) return;

  function update() {
    const now = Date.now();
    grids.forEach((grid) => {
      const target = Date.parse(grid.dataset.countdown);
      const diff = Math.max(0, target - now);

      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);

      const pad = (n) => String(n).padStart(2, '0');
      const dEl = grid.querySelector('[data-unit="days"]');
      const hEl = grid.querySelector('[data-unit="hours"]');
      const mEl = grid.querySelector('[data-unit="mins"]');
      const sEl = grid.querySelector('[data-unit="secs"]');

      if (dEl) dEl.textContent = pad(days);
      if (hEl) hEl.textContent = pad(hours);
      if (mEl) mEl.textContent = pad(mins);
      if (sEl) sEl.textContent = pad(secs);
    });
  }

  update();
  setInterval(update, 1000);
}

// =========================================================
// MOBILE MENU & FLOATING DISCORD PILL
// =========================================================
function initNavigation() {
  const toggleBtn = document.getElementById('nav-toggle');
  const closeBtn = document.getElementById('mobile-menu-close');
  const menu = document.getElementById('mobile-menu');
  const pill = document.getElementById('floating-discord');
  const menuLinks = menu ? menu.querySelectorAll('a') : [];

  function openMenu() {
    if (!menu || !toggleBtn) return;
    menu.hidden = false;
    requestAnimationFrame(() => {
      menu.classList.add('is-open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (pill) pill.classList.add('is-dialog-open');
      if (closeBtn) closeBtn.focus();
    });
  }

  function closeMenu() {
    if (!menu || !toggleBtn) return;
    menu.classList.remove('is-open');
    toggleBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (pill) pill.classList.remove('is-dialog-open');
    setTimeout(() => {
      if (!menu.classList.contains('is-open')) menu.hidden = true;
    }, 240);
    toggleBtn.focus();
  }

  if (toggleBtn) toggleBtn.addEventListener('click', openMenu);
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);
  menuLinks.forEach((link) => link.addEventListener('click', closeMenu));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) {
      closeMenu();
    }
  });

  if (pill) {
    let lastY = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        const currentY = window.scrollY;
        if (currentY > lastY && currentY > 180) {
          pill.classList.add('is-hidden');
        } else {
          pill.classList.remove('is-hidden');
        }
        lastY = currentY;
      },
      { passive: true }
    );
  }
}

// =========================================================
// ACCESSIBLE FAQ ACCORDION
// =========================================================
function initFaq() {
  const triggers = document.querySelectorAll('.faq-trigger');
  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;

      btn.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
    });
  });
}

// =========================================================
// SAFE-ZONE INTERACTIVE STAGES
// =========================================================
const ZONE_STAGES = [
  { count: 'ALL TEAMS', stage: 'Round 1 · 25 Groups', scale: 1.0, cardStep: 0 },
  { count: '100', stage: 'Round 2 · 4 Groups', scale: 0.8, cardStep: 1 },
  { count: '32', stage: 'Round 3 · 2 Groups', scale: 0.62, cardStep: 2 },
  { count: '16', stage: 'Grand Final · 1 Group', scale: 0.46, cardStep: 3 },
  { count: '1', stage: '1 CHAMPION', scale: 0.34, cardStep: 3 }
];

function setZoneStage(index) {
  const safeIndex = Math.max(0, Math.min(ZONE_STAGES.length - 1, index));
  const data = ZONE_STAGES[safeIndex];
  const circle = document.getElementById('zone-circle');
  const countEl = document.getElementById('zone-count');
  const stageEl = document.getElementById('zone-stage');
  const btns = document.querySelectorAll('.zone-step-btn');
  const cards = document.querySelectorAll('.round-card');

  if (countEl) countEl.textContent = data.count;
  if (stageEl) stageEl.textContent = data.stage;
  if (circle) circle.style.transform = `scale(${data.scale})`;

  btns.forEach((b, i) => {
    b.classList.toggle('is-active', i === safeIndex);
  });

  cards.forEach((card) => {
    const step = Number(card.dataset.zoneStep ?? -1);
    card.classList.toggle('is-active', step === data.cardStep);
  });
}

function initZoneButtons() {
  const btns = document.querySelectorAll('.zone-step-btn');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.zoneIndex || 0);
      setZoneStage(idx);
    });
  });
}

// =========================================================
// HERO MOOD CYCLE & SMOKE PARTICLES
// =========================================================
function initHeroAtmosphere() {
  if (prefersReducedMotion) return;

  const moods = document.querySelectorAll('.hero__mood');
  if (moods.length > 1) {
    let idx = 0;
    setInterval(() => {
      if (document.hidden) return;
      moods[idx].classList.remove('is-active');
      idx = (idx + 1) % moods.length;
      moods[idx].classList.add('is-active');
    }, 6500);
  }

  if (isLowEndDevice) return;

  const canvas = document.getElementById('hero-particles');
  const hero = document.getElementById('hero');
  if (!canvas || !hero) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let rafId = null;
  let isVisible = true;

  const particles = Array.from({ length: 24 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 18 + Math.random() * 44,
    vx: (Math.random() - 0.5) * 0.0004,
    vy: -0.0002 - Math.random() * 0.0004,
    alpha: 0.03 + Math.random() * 0.05
  }));

  function resize() {
    width = canvas.width = hero.clientWidth;
    height = canvas.height = hero.clientHeight;
  }

  function tick() {
    if (!isVisible || document.hidden) {
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -0.1) p.y = 1.1;
      if (p.x < -0.1) p.x = 1.1;
      if (p.x > 1.1) p.x = -0.1;

      const px = p.x * width;
      const py = p.y * height;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, p.r);
      grad.addColorStop(0, `rgba(242, 169, 0, ${p.alpha})`);
      grad.addColorStop(1, 'rgba(10, 11, 14, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    rafId = requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0]?.isIntersecting ?? false;
    if (isVisible && !rafId) tick();
  });
  observer.observe(hero);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isVisible && !rafId) tick();
  });

  window.addEventListener('resize', resize, { passive: true });
  resize();
  tick();
}

// =========================================================
// CROSSHAIR TRACKING (DESKTOP POINTER / MOBILE TOUCH & GYRO)
// =========================================================
function initCrosshair() {
  if (prefersReducedMotion) return;
  const hero = document.getElementById('hero');
  const crosshair = document.getElementById('hero-crosshair');
  const silBack = document.getElementById('silhouette-back');
  const silFront = document.getElementById('silhouette-front');
  if (!hero || !crosshair) return;

  function moveTarget(clientX, clientY) {
    const rect = hero.getBoundingClientRect();
    const xPct = (clientX - rect.left) / rect.width;
    const yPct = (clientY - rect.top) / rect.height;
    const clampedX = Math.max(0.08, Math.min(0.92, xPct));
    const clampedY = Math.max(0.1, Math.min(0.88, yPct));

    crosshair.style.transform = `translate3d(${(clampedX - 0.65) * rect.width * 0.35}px, ${(clampedY - 0.5) * rect.height * 0.35}px, 0)`;

    if (silBack && silFront) {
      const dx = (clampedX - 0.5) * 18;
      const dy = (clampedY - 0.5) * 12;
      silBack.style.transform = `translate3d(${-dx * 0.6}px, ${-dy * 0.6}px, 0)`;
      silFront.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
  }

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') moveTarget(e.clientX, e.clientY);
  }, { passive: true });

  hero.addEventListener('touchmove', (e) => {
    if (e.touches[0]) moveTarget(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma === null || e.beta === null) return;
      const gx = Math.max(-25, Math.min(25, e.gamma));
      const gy = Math.max(-25, Math.min(25, e.beta - 35));
      crosshair.style.transform = `translate3d(${gx * 2}px, ${gy * 1.5}px, 0)`;
    }, { passive: true });
  }
}

// =========================================================
// GSAP + SCROLLTRIGGER + LENIS
// =========================================================
function initAnimations() {
  if (prefersReducedMotion) return;
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;

  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);

  if (typeof Lenis !== 'undefined' && !isLowEndDevice) {
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Plane flyover loop
  const plane = document.getElementById('hero-plane');
  if (plane) {
    gsap.to(plane, {
      x: () => window.innerWidth + 280,
      duration: 18,
      repeat: -1,
      ease: 'none'
    });
  }

  // Airdrop parachuting down on scroll
  const airdrop = document.getElementById('hero-airdrop');
  if (airdrop) {
    gsap.to(airdrop, {
      y: 240,
      rotation: 6,
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 1
      }
    });
  }

  // Safe-Zone Scroll Sync (sticky left column + right-column round cards)
  const cardsCol = document.getElementById('rounds-cards-col');
  function updateZoneFromProgress(progress) {
    if (progress <= 0.22) setZoneStage(0);
    else if (progress <= 0.44) setZoneStage(1);
    else if (progress <= 0.66) setZoneStage(2);
    else if (progress <= 0.86) setZoneStage(3);
    else setZoneStage(4);
  }

  if (cardsCol) {
    setZoneStage(0);
    ScrollTrigger.create({
      trigger: cardsCol,
      start: 'top 35%',
      end: 'bottom 65%',
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => updateZoneFromProgress(self.progress),
      onLeaveBack: () => setZoneStage(0),
      onRefresh: (self) => updateZoneFromProgress(self.progress)
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());

  // Timeline Parachute Marker on Scroll
  const track = document.getElementById('timeline-track');
  const parachute = document.getElementById('timeline-parachute');
  if (track && parachute) {
    ScrollTrigger.create({
      trigger: track,
      start: 'top 75%',
      end: 'bottom 35%',
      scrub: true,
      onUpdate: (self) => {
        const isDesktop = window.innerWidth >= 960;
        if (isDesktop) {
          const maxX = Math.max(0, track.clientWidth - 36);
          gsap.set(parachute, { x: self.progress * maxX, y: 0 });
        } else {
          const maxY = Math.max(0, track.clientHeight - 36);
          gsap.set(parachute, { x: 0, y: self.progress * maxY });
        }
      }
    });
  }

  // Subtle Rulebook Card Reveal (transform + opacity only)
  const rulebookCard = document.getElementById('rulebook-card');
  if (rulebookCard && !isLowEndDevice) {
    gsap.from(rulebookCard, {
      y: 20,
      opacity: 0,
      duration: 0.55,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: rulebookCard,
        start: 'top 85%',
        once: true
      }
    });
  }
}

// =========================================================
// BOOTSTRAP
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  renderSocialSlots();
  initRegistration();
  initConfig();
  initCountdowns();
  initNavigation();
  initFaq();
  initZoneButtons();
  initHeroAtmosphere();
  initCrosshair();
  initAnimations();
});
