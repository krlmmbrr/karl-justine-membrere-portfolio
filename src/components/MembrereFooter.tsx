'use client';

/* =========================================================================
   MembrereFooter - the portfolio site footer (v7 refinement)
   -------------------------------------------------------------------------
   Adapted from the 21st.dev community "Halftone Wordmark Footer" component
   (the provided design reference). MEMBRERE is printed as a field of
   halftone dots on a 2D canvas - each dot sized by how much of the letter
   covers its cell, so the type keeps its edges at any scale; moving across
   the word parts the dots around the pointer on springs, warming toward
   the interaction blue as they are pushed off their place; a click on the
   open field (never on a link) runs a shock ring through the word; a fine
   print grain lays over the ink itself.

   WORDMARK - COMPLETE, SLIGHTLY LOWER, AND FRAMELESS. The v1 clipping
   stays fixed: the word owns a dedicated full-bleed STAGE block and is
   fitted to the stage width MINUS a side margin, measured with the canvas
   ink extents (actualBoundingBoxLeft/Right), and capped by the stage
   height (measured ascent + descent), so no glyph is ever cropped
   horizontally or vertically at any viewport (no crop parameter, no
   shrinking tricks: the width fit always wins, the height cap only guards
   pathological font fallbacks). v4 made the stage the footer's FIRST
   block, under a wider band of open air, so the word sits slightly lower
   in the composition: complete, prominent, editorial, without dominating
   the footer.

   v5 - THE STAGE IS TRANSPARENT (frame removal, per the brief): the
   canvas no longer paints its own opaque ground and no longer lays the
   print grain over the whole stage rectangle - both made the stage read
   as a separate frame or background container around MEMBRERE (a faint
   textured rectangle against the footer surface, most visible while a
   theme transition faded the footer's CSS ground under the instantly
   painted canvas, and on bright displays even at rest). The engine now
   clears the canvas every frame and paints ONLY the dots, so MEMBRERE
   sits directly on the footer's own background - there is no rectangle,
   border, shadow or box anywhere around the word, and nothing that can
   mismatch the footer surface in either theme or during any transition.
   The fine print grain remains, clipped to the ink itself
   (globalCompositeOperation "source-atop": the texture now lives inside
   the letter dots only). The palette's background field stays part of
   the interface for compatibility but the engine never paints it.

   v7 - LAYOUT REFINEMENTS (kept): the Connect navigation is EXACTLY
  Email / Facebook / Instagram / LinkedIn (GitHub - and the former
  Let's Talk channel - are gone entirely). The hairline row that closed
  the footer is REMOVED - the footer ends on the wordmark's own open
  air with no replacement border. Back to top moved to the footer's
  UPPER-RIGHT corner, TEXT ONLY, still smooth-scrolling to the very
  top. The information groups and the wordmark both sit slightly lower
  (a wider band of open air above each), and the wordmark's complete
  bottom edge stays guaranteed inside the stage.

   v8 - TEXT-ONLY NAVIGATION, NO EMAIL ROW, BLACK & WHITE HOVERS (per
  the brief): EVERY icon is gone from the footer - the Connect items
  render as clean text labels only (no SVG glyphs, no emoji, no
  substitute symbols), the icon components were DELETED from this file
  rather than hidden with CSS, and no decorative graphic replaces them.
  The visible email address row below the Connect list is REMOVED with
  it: the address is displayed NOWHERE in the footer - the Email
  navigation label keeps its real mailto destination (a functional
  link target, not a display of the address). The hover treatment
  drops the interaction blue entirely: footer navigation links and
  Back to top now hover to the theme's own ink at full strength - a
  subtle BLACK in light mode, a subtle WHITE in dark mode - on the
  same smooth color transition (no bounce, scale, slide or other
  exaggerated animation). Everything else - typography, the Explore
  group, the exact four Connect labels, the theme behavior, the
  upper-right text-only Back to top, the complete wordmark - is
   preserved (this pass restored the original band order and made the
   footer dark in both page themes).

   THIS PASS - THE SOCIAL CHANNELS, THE DESCRIPTION, THE COPYRIGHT (the
   second refinement round): (1) the three Connect networks leave their
   non-clickable state - the owner's REAL profile URLs now power them
   (Facebook / Instagram / LinkedIn, external, new tab, accessible
   labels intact); (2) the Email channel now opens GMAIL'S COMPOSE
   SCREEN with the same owner-provided address prefilled as the
   recipient - a Gmail compose URL, not a mailto:, so the device's
   default mail app is bypassed and the address itself is still never
   displayed; (3) the former Connect invitation line is retired and a
   dedicated DESCRIPTION + COPYRIGHT row sits between the groups and
   the wordmark stage: one sentence stating the professional identity
   left, a small "© MEMBRERE <year>" right (the year renders
   dynamically), ONE subtle hairline marking the band - no other lines
   added; the wordmark stage and the navigation alignment stand
   untouched. The Profile Card in the About section carries the SAME
   three social destinations (see Portfolio.tsx) - one set of channels
   everywhere.

  LATEST PASS - THE PERMANENT ADDRESS IS REMOVED (per the brief): the
  intro column's location area - the "PERMANENT ADDRESS" eyebrow, the
  "San Manuel, Pangasinan, Philippines" line and the map-pin icon
  beside it - is deleted from the footer entirely (markup and CSS), with
  no replacement address and no substitute text. The intro column now
  ends on the LET'S CONNECT description; the grid, the two navigation
  groups and every other band keep their existing layout and alignment.

  COMPOSITION (top to bottom, v8; this pass restored the original band
  order and made the footer dark in both page themes):
     1. THE TWO INFORMATION GROUPS - unnumbered, non-repetitive:
        Explore - Home / About Me / Experience / Case Study, each carrying
                  its REAL section id (#home / #about / #experience /
                  #case-study) in the page's section order - the
                  HOME -> ABOUT ME -> EXPERIENCE -> CASE STUDY ->
                  CONTACT arrangement.
        Connect - Email / Facebook / Instagram / LinkedIn, EXACTLY these
                  four labels and nothing else, as clean TEXT links (v8
                  removed the icons entirely). Email is the one REAL
                  channel: its label carries the owner-provided mailto
                  address as its destination - the address itself is
                  never displayed. The portfolio sources carry NO social
                  profile URLs, so Facebook / Instagram / LinkedIn render
                  as labeled, non-clickable items until real hrefs arrive
                  (the optional connectLinks prop accepts them without
                  touching the internals) - nothing is invented.
     2. THE WORDMARK STAGE - the complete halftone MEMBRERE below the
        groups: fitted by the measured ink extents and capped by the
        stage height, so no glyph is ever cropped at any viewport - the
        word's bottom edge always lands INSIDE the stage; pointer +
        click interaction stay on the open field.
     3. THE TOP-RIGHT - the Back to top control, TEXT ONLY (no arrow, no
        icon, no decorative graphic), pinned near the footer's upper-
        right corner in the open air above the groups; its label reads
        UPPERCASE as authored (BACK TO TOP) and it carries NO hover
        effect (removed per the brief - no hover rule, no transition,
        no underline draw); it still scrolls smoothly to the very top.
        NO bottom rule row (the hairline that closed the footer is
        gone), NO legal bar, NO copyright line, NO attribution text.

   REMOVED IN v4 (per the brief): the RotatingText introduction (the
   rotating text belongs exclusively in the About Me section now - the
   component is maintained in ./components/RotatingText.tsx, corrected
   to the supplied reference implementation), the
   Design Expertise group and its three labels, the About group (the
   footer no longer repeats the designer's name or role), the copyright
   line and the "Designed & built by" attribution, and the SECOND of the
   two stacked hairlines they produced - the double border came from the
   rule row and the legal bar each carrying their own border-top; one
   hairline remains.

   THEME - THE FOOTER IS ALWAYS DARK (this pass): the portfolio's
   existing light/dark toggle keeps re-theming the rest of the page
   exactly as before, but the footer holds its dark appearance in BOTH
   themes - the light token set and the light canvas palette are
   retired. The component still reads the page's single source of truth
   (html[data-theme], applied by the existing usePortfolioTheme) and
   mirrors the attribute onto the footer root, but no rule switches on
   it anymore - the mirror stays only so the footer knows the page
   theme. The canvas palette is FIXED to dark in both themes:
     always - the brief's EXACT #F5F5F5 wordmark ink on #111111, dots
             warm toward #7D99D4 (the readable dark-ground form of the
             brand blue) - correct in light mode too, since the footer's
             ground stays #111111 when the rest of the page turns light.
   The stage stays transparent - the wordmark never gains a frame or
   background container. The rest of
   the portfolio keeps its existing light/dark system, its ONE toggle and
   its View Transition reveal, untouched; the floating navigation (which
   carries that single existing toggle) stays fixed above the footer and
   remains visible and functional while the footer is on screen.

   INTERACTION COLOR - BLACK & WHITE (v8): the footer's text states -
   navigation link hover, aria-current and the focus rings - no longer
   use the brand blue at all. Hovering takes a link to the theme's own
   ink at full strength: a subtle BLACK on the light ground, a subtle
   WHITE on the dark ground, on the same smooth color transition -
   minimal, professional, readable in both themes. THE BACK TO TOP
   CONTROL HAS NO HOVER (latest change, per the brief): its hover
   effect - the opacity/color shift and the quiet underline draw - is
   removed, so the control keeps ONE fixed rest look and no pointer-
   driven change; only its keyboard focus ring remains.
   The blue survives ONLY inside the wordmark's canvas interaction: the
   halftone dots still warm toward #093FB4 (light) / #7D99D4 (dark) as
   the pointer pushes them off their place - the wordmark's own
   preserved interaction, not a link hover.

   NAVIGATION - every footer link routes through the onNavigate prop (the
   page passes its existing goToSection helper: smooth scroll + hash
   fallback + case-study exit). The optional activeSection prop marks the
   scrolled-to section with aria-current so the footer participates in the
   page's existing scroll spy without a second observer. No section is
   duplicated, no placeholder destination is invented.

   React - the wordmark engine stays dependency-free (plain canvas 2D).
   All styling lives in Portfolio.css under the "MEMBRERE FOOTER" block
   (.portfolio-footer__*) - no injected <style>, no extra stylesheet,
   matching the project's port convention.
   ========================================================================= */

import * as React from 'react';

/* The wordmark's canvas interaction colors - the ONLY blue left in the
   footer (v8 removed it from every text hover). The halftone dots warm
   toward the exact #093FB4 on the light ground. */
const ACCENT = '#093FB4';

/* #093FB4 lightened toward the paper ink (52% blue / 48% #FAFBF7) - the
   dark-ground warmth tint for the canvas dots, readable on #111111
   (the exact hex is ~2.2:1 there). Not a text color anywhere. */
const ACCENT_WARM_DARK = '#7D99D4';

/* The owner-provided email address - the one REAL contact datum in the
   portfolio sources. THIS PASS: it powers the Email channel's GMAIL
   COMPOSE destination (the compose screen opens ready to write, with
   this address prefilled as the recipient - NOT a mailto: link, so no
   default mail application takes over; the address is unchanged and is
   still displayed nowhere). */
const FOOTER_EMAIL = 'karljustinermembrere11272003@gmail.com';

/* The Email channel's destination - Gmail's web compose URL with the
   address prefilled as the recipient (external, like the social
   channels, so it opens in a new tab). */
const FOOTER_EMAIL_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${FOOTER_EMAIL}`;

/* A footer link. `href` is a real destination (Gmail compose / absolute
   URL) and wins when present; `id` targets an EXISTING portfolio section
   (routed through onNavigate). A channel with NEITHER renders as a
   plain labeled item - no destination is invented for it. */
export interface MembrereFooterLink {
  label: string;
  id?: string;
  href?: string;
}

export interface MembrereFooterPalette {
  /** The footer background. Kept for interface compatibility; the
      engine no longer paints it - the stage is transparent (v5) and the
      footer's own CSS ground shows through. */
  background: string;
  /** The dots at rest, and the text. */
  ink: string;
  /** The colour a dot warms toward as it is pushed off its place. */
  warm: string;
}

export interface MembrereFooterProps {
  /** The giant word printed in dots. Defaults to the brand wordmark. */
  wordmark?: string;
  /** The page's current section id - marks footer links with
      aria-current (active navigation state) without a second observer. */
  activeSection?: string;
  /** Section-id navigation handler - the page passes goToSection. */
  onNavigate?: (id: string) => void;
  /** Show the Back to top control. Defaults to true. */
  backToTop?: boolean;
  /** Colour overrides, merged over the fixed dark palette. */
  palette?: Partial<MembrereFooterPalette>;
  /** Distance between dot centres, in CSS px. Defaults to 6. */
  dotGap?: number;
  /** How far the pointer pushes, in CSS px. Defaults to 80. */
  radius?: number;
  /** Print grain over the stage, 0-1. Defaults to 0.5. */
  grain?: number;
  /** Pointer and click response on the wordmark field. Defaults to true. */
  interactive?: boolean;
  /** Face for the wordmark. Heavy display faces print best. */
  fontFamily?: string;
  /** Weight of the wordmark. Defaults to 700 (Chakra Petch Bold). */
  fontWeight?: number;
  /** Real destinations for the Connect channels (Email / Facebook /
      Instagram / LinkedIn). THIS PASS the defaults already carry the
      owner's real destinations - Email opens Gmail's compose screen
      with the prefilled address, the three social networks carry the
      real profile URLs - and passing connectLinks overrides them. */
  connectLinks?: MembrereFooterLink[];
  /** Extra root class names. */
  className?: string;
}

/* THE ONE footer palette - ALWAYS DARK (this pass): the footer keeps
   its dark appearance in BOTH page themes, so the former light palette
   (#7A7A78 gray on #FAFBF7, keyed to the page theme) is retired and
   DARK_PALETTE is the only set. The wordmark ink is the brief's EXACT
   #F5F5F5 on #111111 - near-white on the dark ground, clearly visible,
   now in light mode too (the footer's ground stays #111111 when the
   rest of the page turns light). The palette's background field is kept
   for interface compatibility; the engine never paints it (the
   transparent stage of v5 stands). */
const DARK_PALETTE: MembrereFooterPalette = {
  background: '#111111',
  /* The brief's exact wordmark ink, unconditionally (near-white on the
    dark ground). */
  ink: '#F5F5F5',
  warm: ACCENT_WARM_DARK
};

type FooterTheme = 'light' | 'dark';

/* The page's theme is the ONE source of truth: html[data-theme], applied
   by the existing usePortfolioTheme. The footer only FOLLOWS it - no
   toggle, no storage, no default-of-its-own beyond the page's own light
   default. */
const readPageTheme = (): FooterTheme => {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.getAttribute('data-theme') === 'dark'
    ? 'dark'
    : 'light';
};

/* Explore: the REAL portfolio sections (NAV_LINKS in Portfolio.tsx), in
   the page's section order - HOME -> ABOUT ME -> EXPERIENCE -> CASE
   STUDY - the same relative order the main navigation renders (Contact
   is reached through the floating navigation's "Let's Talk" CTA and the
   Let's Talk section, exactly as before - it is not part of this group).
   Labels follow the footer navigation spec, Title Case. */
const EXPLORE_LINKS: MembrereFooterLink[] = [
  { label: 'Home', id: 'home' },
  { label: 'About Me', id: 'about' },
  { label: 'Experience', id: 'experience' },
  { label: 'Case Study', id: 'case-study' }
];

/* Connect: EXACTLY the four channels the brief fixes - Email / Facebook /
   Instagram / LinkedIn (GitHub is gone entirely). THIS PASS every channel
   carries its REAL destination: Email opens Gmail's compose screen with
   the owner-provided address prefilled as the recipient (no mailto:, no
   default mail app); Facebook / Instagram / LinkedIn carry the owner's
   real profile URLs - the SAME set the About section's Profile Card
   shows. All external channels open in a new tab. Nothing is invented. */
const DEFAULT_CONNECT_LINKS: MembrereFooterLink[] = [
  { label: 'Email', href: FOOTER_EMAIL_URL },
  { label: 'Facebook', href: 'https://www.facebook.com/karlmembrere' },
  { label: 'Instagram', href: 'https://www.instagram.com/krl.mmbrr/?hl=en' },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/karl-justine-membrere-723787434/'
  }
];

/* The wordmark prints in the portfolio's display face (the hero role
   titles and the navigation both set Chakra Petch); DM Sans and the
   system faces stand in until the webfont lands - the canvas re-sets the
   word on document.fonts.ready. */
const WORDMARK_FACE =
  "'Chakra Petch', 'DM Sans', 'Helvetica Neue', Arial, sans-serif";

/* Fallback navigation - the same algorithm the page's scrollToId helper
   uses (smooth scroll into view + the hash fallback that keeps the
   destination honest even when the target is not mounted). */
const defaultNavigate = (id: string): void => {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (!el) {
    if (window.location.hash !== `#${id}`) {
      window.location.hash = `#${id}`;
    }
    return;
  }
  el.scrollIntoView({
    behavior:
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    block: 'start'
  });
};

/* -----------------------------------------------------------------------
   Halftone helpers - pure functions, kept out of the render path (module
   scope, no state).

   hexToRgb  : hex -> [r, g, b] in 0-255, or null for anything that is
               not #rgb / #rrggbb.
   dotRadius : area-true dot radius for a cell coverage in [0, 1], so the
               tone stays even.
   stepDot   : one spring step back to home plus the push from a pointer
               at (px, py) within radius r; away from the pointer a
               displaced dot always heads home and comes to rest.
   dotWarmth : 0 at home, 1 once a dot is `span` px or more away.
   ----------------------------------------------------------------------- */
type PointerEv = PointerEvent;

const hexToRgb = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return null;
  const h =
    m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16)
  ];
};

const dotRadius = (coverage: number, gap: number): number => {
  const c = coverage < 0 ? 0 : coverage > 1 ? 1 : coverage;
  return Math.sqrt(c) * gap * 0.56;
};

const stepDot = (
  x: number,
  y: number,
  vx: number,
  vy: number,
  hx: number,
  hy: number,
  px: number,
  py: number,
  r: number
): [number, number, number, number] => {
  const dx = x - px;
  const dy = y - py;
  const d2 = dx * dx + dy * dy;
  if (r > 0 && d2 < r * r) {
    const d = Math.sqrt(d2) + 0.001;
    const f = (1 - d / r) * 2.6;
    vx += (dx / d) * f;
    vy += (dy / d) * f;
  }
  vx = (vx + (hx - x) * 0.05) * 0.84;
  vy = (vy + (hy - y) * 0.05) * 0.84;
  return [x + vx, y + vy, vx, vy];
};

const dotWarmth = (
  x: number,
  y: number,
  hx: number,
  hy: number,
  span: number
): number => {
  const d = Math.hypot(x - hx, y - hy);
  return span > 0 ? Math.min(1, d / span) : 0;
};

export default function MembrereFooter({
  wordmark = 'MEMBRERE',
  activeSection,
  onNavigate,
  backToTop = true,
  palette,
  dotGap = 6,
  radius = 80,
  grain = 0.5,
  interactive = true,
  fontFamily = WORDMARK_FACE,
  fontWeight = 700,
  connectLinks = DEFAULT_CONNECT_LINKS,
  className = ''
}: MembrereFooterProps) {
  /* Follow the page theme (see the header): the initial read is honest
     because index.html ships html[data-theme]; the observer re-reads it
     whenever the page's existing toggle flips the attribute. The footer
     owns no toggle and no storage - the existing global system stays the
     only writer. */
  const [theme, setTheme] = React.useState<FooterTheme>(readPageTheme);
  React.useEffect(() => {
    const root = document.documentElement;
    setTheme(readPageTheme());
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => setTheme(readPageTheme()));
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
    return () => observer.disconnect();
  }, []);

  /* The canvas palette - FIXED TO DARK (this pass: the footer is dark
     in both page themes), merged with any prop override. Feeds the
     engine (opts ref below); the palette no longer changes with the
     page theme, so the dots keep their exact #F5F5F5 ink everywhere. */
  const colors: MembrereFooterPalette = React.useMemo(
    () => ({
      ...DARK_PALETTE,
      ...(palette || {})
    }),
    [palette]
  );

  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  /* The footer root's own ref - kept for the FOOTER PROXIMITY GATE in
     Portfolio.tsx (its IntersectionObserver watches this root to hide
     the floating navigation's theme switch while the footer is on
     screen). */
  const rootRef = React.useRef<HTMLElement | null>(null);
  /* The canvas engine reads its configuration through this ref, so
     re-renders never re-run the effect; only visual-affecting changes
     (the key below) re-layout the field. */
  const opts = React.useRef({
    colors,
    dotGap,
    radius,
    grain,
    interactive,
    fontFamily,
    fontWeight,
    wordmark
  });
  opts.current = {
    colors,
    dotGap,
    radius,
    grain,
    interactive,
    fontFamily,
    fontWeight,
    wordmark
  };
  const key = [
    wordmark,
    dotGap,
    grain,
    fontFamily,
    fontWeight,
    colors.background,
    colors.ink,
    colors.warm
  ].join('|');

  /* OVERLAPPING FOOTER (this pass): the former --pfb-sticky-h publisher
     (the reveal-runway height writer) is RETIRED with the runway - the
     new overlap pattern needs only CSS (the contact section's own
     --pfc-h publisher, living in Portfolio.tsx, drives the pin offset),
     so this component writes no custom properties and owns no scroll
     listeners: it is a plain in-flow foreground layer. rootRef stays
     (the FOOTER PROXIMITY GATE in Portfolio.tsx observes this root),
     stageRef / canvasRef feed the wordmark engine below. */

  /* The engine mounts in a LAYOUT effect so the first frame is already
     the finished field (no empty flash before the dots appear). */
  React.useLayoutEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let px = -1e5;
    let py = -1e5;
    let raf = 0;
    let visible = true;
    let awake = true;
    let ring = { x: 0, y: 0, t: -1 };
    /* Flat arrays: x, y, vx, vy, hx, hy, r per dot. */
    let dots = new Float32Array(0);
    let count = 0;
    let grainTile: HTMLCanvasElement | null = null;
    const ink = hexToRgb(opts.current.colors.ink) || [250, 251, 247];
    const warm = hexToRgb(opts.current.colors.warm) || [125, 153, 212];

    const layout = () => {
      const o = opts.current;
      const rect = stage.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      /* THE CLIP FIX. The word is measured by its REAL ink extents, not
         its advance width, then fitted twice:
           1. to the stage width minus side margins (no first/last glyph
              is ever cut, at any viewport);
           2. capped by the stage height over the measured ink height
              (no glyph top or foot is ever cut).
         The smaller fit wins; the ink box is centered with a slight
         bottom bias. The word is COMPLETE by construction. */
      const mask = document.createElement('canvas');
      mask.width = w;
      mask.height = h;
      const m = mask.getContext('2d', { willReadFrequently: true });
      if (!m) return;
      const word = o.wordmark || ' ';

      m.font = o.fontWeight + ' 100px ' + o.fontFamily;
      const probe = m.measureText(word);
      const l100 = probe.actualBoundingBoxLeft || 0;
      const r100 = probe.actualBoundingBoxRight || probe.width;
      const a100 = probe.actualBoundingBoxAscent || 72;
      const d100 = probe.actualBoundingBoxDescent || 0;
      const inkW100 = Math.max(1, l100 + r100);
      const inkH100 = Math.max(1, a100 + d100);

      const sidePad = Math.max(12, w * 0.018);
      const maxW = Math.max(1, w - sidePad * 2);
      const maxH = Math.max(1, h * 0.84);
      const size = Math.min(maxW / inkW100, maxH / inkH100) * 100;

      m.font = o.fontWeight + ' ' + size + 'px ' + o.fontFamily;
      const box = m.measureText(word);
      const left = box.actualBoundingBoxLeft || 0;
      const right = box.actualBoundingBoxRight || box.width;
      const asc = box.actualBoundingBoxAscent || size * 0.72;
      const desc = box.actualBoundingBoxDescent || 0;
      const inkW = Math.max(1, left + right);
      const anchorX = (w - inkW) / 2 + left;
      const anchorY = h * 0.54 + (asc - desc) / 2;

      m.fillStyle = '#000';
      m.textBaseline = 'alphabetic';
      m.fillText(word, anchorX, anchorY);
      const img = m.getImageData(0, 0, w, h).data;

      const gap = Math.max(3, o.dotGap);
      const cols = Math.ceil(w / gap);
      const rows = Math.ceil(h / gap);
      const tmp: number[] = [];
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          /* Coverage: average alpha over a 3x3 sample of the cell. */
          let sum = 0;
          for (let sy = 0; sy < 3; sy++) {
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(
                w - 1,
                Math.floor(gx * gap + ((sx + 0.5) * gap) / 3)
              );
              const y = Math.min(
                h - 1,
                Math.floor(gy * gap + ((sy + 0.5) * gap) / 3)
              );
              sum += img[(y * w + x) * 4 + 3];
            }
          }
          const cov = sum / (9 * 255);
          if (cov < 0.06) continue;
          const hx = gx * gap + gap / 2;
          const hy = gy * gap + gap / 2;
          tmp.push(hx, hy, 0, 0, hx, hy, dotRadius(cov, gap));
        }
      }
      dots = new Float32Array(tmp);
      count = tmp.length / 7;

      /* A fixed tile of print grain, drawn once and laid over every
         frame - the same fine print texture the reference carries. */
      grainTile = document.createElement('canvas');
      grainTile.width = 256;
      grainTile.height = 256;
      const g = grainTile.getContext('2d');
      if (g) {
        const id = g.createImageData(256, 256);
        for (let i = 0; i < id.data.length; i += 4) {
          const v = Math.random() * 255;
          id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
          id.data[i + 3] = Math.random() < 0.5 ? 0 : 255;
        }
        g.putImageData(id, 0, 0);
      }
      awake = true;
    };

    const draw = (now: number) => {
      const o = opts.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* THE FRAME FIX (v5): clear instead of paint. The stage rectangle
         is fully transparent every frame - the footer's own CSS ground
         is the only background behind the word - so the wordmark can
         never read as a boxed-in card, in either theme, at rest or mid
         transition. */
      ctx.clearRect(0, 0, w, h);

      const r = o.interactive && !reduced ? Math.max(0, o.radius) : 0;
      const ringAge = ring.t < 0 ? 1e9 : now - ring.t;
      const ringR = ringAge * 0.9;
      let moving = false;
      for (let i = 0; i < count; i++) {
        const j = i * 7;
        let x = dots[j];
        let y = dots[j + 1];
        let vx = dots[j + 2];
        let vy = dots[j + 3];
        const hx = dots[j + 4];
        const hy = dots[j + 5];
        if (!reduced) {
          /* The click shock ring: a travelling band that pushes every dot
             it crosses outward, fading over its 900ms life. */
          if (ringAge < 900) {
            const dx = hx - ring.x;
            const dy = hy - ring.y;
            const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
            const band = 1 - Math.min(1, Math.abs(d - ringR) / 26);
            if (band > 0) {
              const f = band * 3.2 * (1 - ringAge / 900);
              vx += (dx / d) * f;
              vy += (dy / d) * f;
            }
          }
          const s = stepDot(x, y, vx, vy, hx, hy, px, py, r);
          x = s[0];
          y = s[1];
          vx = s[2];
          vy = s[3];
          if (
            Math.abs(vx) + Math.abs(vy) > 0.02 ||
            Math.abs(x - hx) + Math.abs(y - hy) > 0.05
          ) {
            moving = true;
          } else {
            x = hx;
            y = hy;
            vx = 0;
            vy = 0;
          }
          dots[j] = x;
          dots[j + 1] = y;
          dots[j + 2] = vx;
          dots[j + 3] = vy;
        }
        /* Displaced dots warm from the ink toward the interaction blue. */
        const k = dotWarmth(x, y, hx, hy, 28);
        ctx.fillStyle =
          k > 0.02
            ? 'rgb(' +
              Math.round(ink[0] + (warm[0] - ink[0]) * k) +
              ',' +
              Math.round(ink[1] + (warm[1] - ink[1]) * k) +
              ',' +
              Math.round(ink[2] + (warm[2] - ink[2]) * k) +
              ')'
            : o.colors.ink;
        ctx.beginPath();
        ctx.arc(x, y, dots[j + 6], 0, 6.2832);
        ctx.fill();
      }

      if (grainTile && o.grain > 0) {
        /* The print grain, clipped to the ink: "source-atop" lays the
           texture only where the dots already are, so the grain keeps
           its print feel INSIDE the letters and never re-creates the
           full-rect wash the frame removal just got rid of. */
        ctx.globalAlpha = Math.min(1, o.grain) * 0.09;
        ctx.globalCompositeOperation = 'source-atop';
        const pattern = ctx.createPattern(grainTile, 'repeat');
        if (pattern) {
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      /* Sleep once everything is home and nothing is pushing - the field
         costs nothing while the footer rests. */
      awake = moving || ringAge < 900 || px > -1e4;
    };

    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      draw(now);
      if (awake) raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      awake = true;
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };

    const toLocal = (e: PointerEv): [number, number] => {
      const b = canvas.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const onMove = (e: PointerEv) => {
      if (!opts.current.interactive) return;
      const p = toLocal(e);
      px = p[0];
      py = p[1];
      wake();
    };
    const onLeave = () => {
      px = -1e5;
      py = -1e5;
      wake();
    };
    const onDown = (e: PointerEv) => {
      if (!opts.current.interactive || reduced) return;
      /* Links and the Back to top control keep their own click behavior -
         the shock ring only fires on the open field. */
      if ((e.target as HTMLElement).closest('a,button')) return;
      const p = toLocal(e);
      ring = { x: p[0], y: p[1], t: performance.now() };
      wake();
    };

    layout();
    draw(performance.now());
    wake();

    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('pointerdown', onDown);
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(stage);
    const io = new IntersectionObserver(entries => {
      visible = entries[0] ? entries[0].isIntersecting : true;
      if (visible) wake();
    });
    io.observe(stage);
    /* A web font that lands late re-sets the word in its real face. */
    let alive = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!alive) return;
        layout();
        wake();
      });
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('pointerdown', onDown);
    };
  }, [key]);

  const navigate = onNavigate ?? defaultNavigate;

  /* Footer link click - section ids route through the page handler;
     real external hrefs (Gmail compose / the social profiles) keep
     their native anchor behavior and open in a NEW TAB (see the target /
     rel below); the never-invented no-href channels navigate nowhere. */
  const onLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    link: MembrereFooterLink
  ) => {
    if (link.href) return;
    event.preventDefault();
    navigate(link.id || '');
  };

  const renderLink = (
    link: MembrereFooterLink,
    key: string,
    markCurrent = false
  ) => {
    /* A real href (Gmail compose / absolute URL) wins; a section id
       routes through the page handler; a channel with NEITHER renders as
       a plain labeled item - no destination is invented. */
    const href = link.href || (link.id ? `#${link.id}` : null);
    /* Only the Explore links are navigation: the active-section marker
       (aria-current) applies to them alone. The Connect items carry
       their own real hrefs, so marking them would highlight the whole
       group at once. */
    const isCurrent =
      markCurrent && !link.href && !!link.id && link.id === activeSection;
    /* v8 - TEXT ONLY: every item renders its label, nothing else - no
       icon, no SVG, no glyph, no emoji. The label rides in its own span
       so the quiet underline draw tracks the TEXT exactly. THIS PASS -
       external channels (http destinations) open in a new tab with the
       standard noopener safety; section anchors stay in-tab.
       THE ROLL (this pass, per the brief's footer hover item): the text
       rides in a two-layer roll INSIDE the label span - the face the
       visitor reads, and an aria-hidden duplicate that waits below the
       fold. On pointer hover the face glides up and out while the
       duplicate glides in from below (see the roll block in
       Portfolio.css), one directional gesture layered onto the existing
       ink jump + underline draw + lean. The roll is a fixed box that
       clips its own overflow, so the swap can never shift the row's
       layout; on touch-first pointers no hover rule applies and the
       label renders once, exactly as before. The ghost is aria-hidden,
       so assistive tech still reads each label exactly once. */
    const item = (
      <span className="portfolio-footer__label">
        <span className="portfolio-footer__roll">
          <span className="portfolio-footer__roll-face">{link.label}</span>
          <span
            className="portfolio-footer__roll-face portfolio-footer__roll-face--alt"
            aria-hidden="true"
          >
            {link.label}
          </span>
        </span>
      </span>
    );
    return (
      <li key={key}>
        {href ? (
          <a
            href={href}
            aria-current={isCurrent ? 'true' : undefined}
            onClick={event => onLinkClick(event, link)}
            target={href.startsWith('http') ? '_blank' : undefined}
            rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
          >
            {item}
          </a>
        ) : (
          <span className="portfolio-footer__static">{item}</span>
        )}
      </li>
    );
  };

  /* Back to top - the same reduced-motion-aware smooth scroll the page's
     own controls use, landing on the Hero at the very top. */
  const toTop = () => {
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    /* OVERLAPPING FOOTER (this pass, per the brief): the footer renders
       as a PLAIN IN-FLOW FOREGROUND LAYER - no wrapper, no lead band,
       no sticky pin of its own (the former reveal-runway markup is
       removed). Portfolio.tsx renders it inside .contact-footer-stack
       directly after the PINNED Let's Talk section (see the OVERLAPPING
       FOOTER block in Portfolio.css): the contact is the stationary
       background layer (position: sticky, z-index 2) and this footer
       is the foreground layer (position: relative, z-index 4) that
       slides UP AND OVER the contact as the visitor scrolls - the
       physical overlap, progressively covering the Contact section
       until the footer is fully visible, reversing on scroll-up.
       The footer's own proportions, spacing and content (LET'S
       CONNECT, navigation, social links, the MEMBRERE wordmark, BACK
       TO TOP) are byte-for-byte unchanged - only the layering. */
    <footer
      ref={rootRef}
      className={'portfolio-footer' + (className ? ' ' + className : '')}
      data-theme={theme}
      aria-label="MEMBRERE footer"
    >
      <div className="portfolio-footer__inner">
        {/* THE TOP-RIGHT CONTROL - BACK TO TOP, TEXT ONLY (no arrow, no
            icon, no decorative graphic), pinned near the footer's upper-
            right corner in the open air above the groups (v7 moved it
            here from the bottom rule row, which is gone entirely). The
            label is authored UPPERCASE in the markup (BACK TO TOP, per
            the brief - the same authored-uppercase convention as the
            EXPLORE / CONNECT group labels), and the control carries NO
            hover effect: the hover rule, its transition and the
            underline draw are removed in Portfolio.css, so it reads
            identically at rest and under the pointer. It keeps the
            reduced-motion-aware smooth scroll to the very top. */}
        {backToTop ? (
          <button
            type="button"
            className="portfolio-footer__up"
            onClick={toTop}
          >
            BACK TO TOP
          </button>
        ) : null}

        {/* 1 - THE FOOTER BAND - INTRO + TWO INFORMATION GROUPS (this
            pass, reorganized) --- the footer's opening band is a
            three-column grid now, read from the upper-left starting
            point: the LET'S CONNECT intro column first (the heading +
            the professional statement directly beneath it), then the
            Explore group (the real portfolio sections, preserved
            unchanged), then the Connect group - EXACTLY Email /
            Facebook / Instagram / LinkedIn as clean TEXT links. Both
            navigation groups share the intro's row and top edge, so the
            band reads as one aligned grid (tablet: the statement spans
            full width with the two groups beneath it; phones stack all
            three in source order). Connect still carries its REAL
            destinations: the Email label opens Gmail's compose screen
            (the owner-provided address prefilled as the recipient,
            never displayed itself) and the three social channels carry
            the owner's profile URLs, opening in a new tab - the same
            destinations the About section's Profile Card shows. No
            About echo, no expertise list, no availability strip, no
            GitHub. */}
        <div className="portfolio-footer__grid">
          {/* THE INTRO COLUMN (upper-left) - LET'S CONNECT + statement.
              (THIS PASS - the PERMANENT ADDRESS block that sat beneath the
              statement is REMOVED entirely per the brief: the location
              area, its "PERMANENT ADDRESS" eyebrow, its address line and
              the map-pin icon are all gone - no replacement address, no
              substitute text, no spacer. The intro column ends on the
              description, and the footer's grid, alignment and the other
              groups are untouched.) */}
          <div className="portfolio-footer__intro">
            <h3 className="portfolio-footer__eyebrow">LET&rsquo;S CONNECT</h3>
            <p className="portfolio-footer__desc">
              Turn your ideas into reality. Let&rsquo;s connect and explore
              how thoughtful UI/UX design, creative collaboration, and
              meaningful digital experiences can bring your next project
              to life.
            </p>
          </div>

          {/* Explore - the real portfolio sections. */}
          <nav className="portfolio-footer__group" aria-label="Explore">
            <h3 className="portfolio-footer__eyebrow">EXPLORE</h3>
            <ul className="portfolio-footer__links">
              {EXPLORE_LINKS.map(link =>
                renderLink(link, 'explore-' + link.label, true)
              )}
            </ul>
          </nav>

          {/* Connect - the four channels, text only (v8). THIS PASS -
              every channel carries its REAL destination: Email opens
              Gmail's compose screen (the owner-provided address prefilled
              as the recipient, never displayed itself); Facebook /
              Instagram / LinkedIn carry the owner's real profile URLs and
              open in a new tab - the same destinations the About section's
              Profile Card shows. */}
          <nav className="portfolio-footer__group" aria-label="Connect">
            <h3 className="portfolio-footer__eyebrow">CONNECT</h3>
            <ul className="portfolio-footer__links">
              {connectLinks.map(link =>
                renderLink(link, 'connect-' + link.label)
              )}
            </ul>
          </nav>
        </div>

        {/* 1b - RETIRED: the standalone description + copyright band (and
            the hairline divider above it) was already gone; THIS PASS the
            copyright itself is REMOVED from the footer entirely per the
            brief - no © symbol, no line, nothing replaces it. The
            statement lives inside the grid under the LET'S CONNECT
            heading, and the footer now ends on the MEMBRERE wordmark's
            own open air. */}

        {/* 2 - THE WORDMARK STAGE - MEMBRERE owns its own full-bleed
            block, below the groups and slightly lower still (v7). The
            complete word is always visible: fitted to the stage width by
            its measured ink extents (no first/last letter crop) and
            capped by the stage height (no foot crop), centered with a
            slight bottom bias, so the word's bottom edge always lands
            INSIDE the stage - never clipped, covered or hidden. Pointer
            + click interaction live here. */}
        <div className="portfolio-footer__stage" ref={stageRef}>
          <canvas ref={canvasRef} aria-hidden="true" />
          {/* The giant word lives on an aria-hidden canvas; this span keeps
              MEMBRERE available to assistive technology. */}
          <span className="portfolio-footer__sr">{wordmark}</span>
        </div>
      </div>
    </footer>
  );
}

/* The brand constants stay exported for the stylesheet notes / future
   filled-surface uses: ACCENT is the exact #093FB4 and ACCENT_WARM_DARK
   its dark-ground readable form - the wordmark canvas interaction
   colors only (v8 removed blue from every footer text hover - see the
   header). */
export { ACCENT, ACCENT_WARM_DARK };
