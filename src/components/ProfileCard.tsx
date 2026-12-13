'use client';

/* =========================================================================
   ProfileCard - the holographic profile card (About Me section)
   -------------------------------------------------------------------------
   The provided reference implementation, verbatim: the tilting glass frame,
   the holographic foil layers (spectrum + bars + falloff, masked by the
   icon pattern when one is supplied), the pointer-driven glare/shade,
   the spring physics engine (pointer aim + device orientation on mobile),
   the intro sweep, and the dark/light palettes - all driven through the
   --pc-* custom properties the component writes on its root.

   ONE ADAPTATION (the only change from the supplied reference code): the
   contact button's mail glyph. The reference imports it from
   @hugeicons/react (@hugeicons/core-free-icons); this project carries no
   icon-library dependency and its dependency manifest is outside this
   task's scope, so the SAME glyph - Mail01Icon's rounded envelope at the
   same 16px / 1.8 stroke - is drawn inline below. Every prop, layer,
   palette, engine constant and class string is the reference's own.
   The Tailwind utility classes the reference names are ported to real CSS
   in Portfolio.css (the project's established convention - see the
   PROFILECARD - TAILWIND UTILITY PORT block there).

   THE SOCIAL ROW: the reference's Contact button slot renders the owner's
   real social destinations (Facebook / Instagram / LinkedIn, passed via
   the socialLinks prop) - three small tile pills in the Contact button's
   exact visual language (same height, radius, surface, hover/press/focus
   treatment), each a real anchor that opens in a new tab with an
   accessible label. The Contact button itself is kept behind the
   socialLinks prop for compatibility: when no socialLinks are passed and
   contactText is set, the reference behavior renders unchanged.

   THIS PASS - THE ICON ASSET SWAP: the pills no longer draw the inline
   hairline glyphs. Each pill now stacks the owner's own two SVG assets
   (src/assets/icons/...) in one fixed 16px slot - the outline logo file
   for the rest state, the corresponding filled logo file (the artwork's
   own built-in brand colors, rendered untouched by any CSS color or
   filter) for the hover / keyboard-focus state - and Portfolio.css (the
   PROFILECARD - SOCIAL ICON ASSET SWAP block) cross-fades between them
   while the pill's container takes its brand hover ground (Facebook blue,
   the official Instagram gradient, LinkedIn blue). Both assets are real
   <img> renders of the real files, so no icon library, no substitute
   artwork, no recoloring, and no hover state can shift the pill's
   geometry. Every dimension, surface, transition, press/focus treatment
   and prop of the card is otherwise exactly as it was.
   ========================================================================= */

import { memo, useEffect, useRef, type CSSProperties } from 'react';
import facebookLogo from '../assets/icons/facebook-logo.svg';
import facebookLogoFill from '../assets/icons/facebook-logo-fill.svg';
import instagramLogo from '../assets/icons/instagram-logo.svg';
import instagramLogoFill from '../assets/icons/instagram-logo-fill.svg';
import linkedinLogo from '../assets/icons/linkedin-logo.svg';
import linkedinLogoFill from '../assets/icons/linkedin-logo-fill.svg';

/* The contact button's mail glyph - an inline 16px stroke envelope in the
   same rounded hairline style as the portfolio's own icon set (see
   ./components/icons.tsx). It renders exactly where the reference's
   HugeiconsIcon Mail01Icon rendered, at the same size and stroke. */
const IconMail = ({ size = 16, strokeWidth = 1.8 }: { size?: number; strokeWidth?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
    <path d="m3.5 7.2 7.16 5.37a2.2 2.2 0 0 0 2.68 0L20.5 7.2" />
  </svg>
);

/* The social row's data: one entry per destination. `kind` selects the
   asset pair, `label` is the accessible name, `href` is the real
   destination URL (rendered as a plain anchor that opens in a new tab). */
export interface ProfileCardSocialLink {
  kind: 'facebook' | 'instagram' | 'linkedin';
  label: string;
  href: string;
}

/* THIS PASS - the pills' icon assets: the owner's real SVG files, imported
   directly so the artwork ships untouched - the outline logo for the
   pill's rest state, the filled logo (its own built-in brand colors) for
   the hover / focus state. No icon library, no substitute artwork, no CSS
   recoloring: whatever the two files draw is exactly what renders.

   Static SVG imports resolve differently per setup - Vite hands the import
   over as the URL string, Next.js as a StaticImageData object whose .src
   is the URL - so the tiny assetUrl helper below accepts either shape and
   always yields the URL for an <img>. */
type SvgAsset = string | { src: string };

const assetUrl = (asset: SvgAsset): string =>
  typeof asset === 'string' ? asset : asset.src;

const SOCIAL_ICONS: Record<
  ProfileCardSocialLink['kind'],
  { regular: SvgAsset; fill: SvgAsset }
> = {
  facebook: {
    regular: facebookLogo,
    fill: facebookLogoFill
  },
  instagram: {
    regular: instagramLogo,
    fill: instagramLogoFill
  },
  linkedin: {
    regular: linkedinLogo,
    fill: linkedinLogoFill
  }
};

type Palette = 'dark' | 'light';

interface ProfileCardProps {
  avatarUrl?: string;
  iconUrl?: string;
  miniAvatarUrl?: string;
  name?: string;
  title?: string;
  handle?: string;
  status?: string;
  /** The full rotation the status line cycles through (e.g.
      "Available for Work" / "Open for Freelance"). When present together
      with `status` (the currently active phrase), the status line renders
      ALL phrases stacked in one fixed-size slot and fades them in
      sequence - the current phrase fades out smoothly before the next
      one fades in (pure opacity, see the .pc-status-swap rules the host
      stylesheet carries) with no blink, no abrupt replacement and no
      layout shift (the slot is as wide as the widest phrase, so the
      line's geometry never moves). Omit it and the plain `status` text
      renders exactly as before. */
  statuses?: readonly string[];
  statusColor?: string;
  contactText?: string;
  /** The real social destinations rendered in the Contact button's slot
      (Facebook / Instagram / LinkedIn - see ProfileCardSocialLink). When
      present they take precedence over the contactText button. */
  socialLinks?: readonly ProfileCardSocialLink[];
  showUserInfo?: boolean;
  onContactClick?: () => void;
  theme?: Palette;
  backdropColor?: string;
  radius?: number;
  holo?: number;
  glare?: number;
  enableTilt?: boolean;
  tiltStrength?: number;
  parallax?: number;
  enableMobileTilt?: boolean;
  mobileTiltSensitivity?: number;
  intro?: boolean;
  className?: string;
}

interface Engine {
  aim: (nx: number, ny: number, on?: boolean) => void;
  release: () => void;
  write: () => void;
}

type OrientationPermission = {
  requestPermission?: () => Promise<PermissionState>;
};

const THEMES: Record<Palette, Record<string, string>> = {
  dark: {
    '--pc-frame': 'rgba(38, 35, 46, 0.66)',
    '--pc-frame-edge': 'rgba(255, 255, 255, 0.08)',
    '--pc-frame-highlight': 'rgba(255, 255, 255, 0.07)',
    '--pc-frame-shadow': '0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)',
    '--pc-tile': 'linear-gradient(180deg, #3a3644 0%, #27242f 100%)',
    '--pc-tile-edge': 'rgba(255, 255, 255, 0.07)',
    '--pc-tile-highlight': 'rgba(255, 255, 255, 0.12)',
    '--pc-tile-shadow': '0 4px 10px -4px rgba(0, 0, 0, 0.7)',
    '--pc-ink': '#f4f4f5',
    '--pc-muted': 'rgba(244, 244, 245, 0.6)',
    '--pc-hover': 'brightness(1.12)',
    '--pc-press': 'brightness(0.8)',
    '--pc-shade': 'rgba(0, 0, 0, 0.4)'
  },
  light: {
    '--pc-frame': 'rgba(240, 240, 243, 0.8)',
    '--pc-frame-edge': 'rgba(24, 24, 27, 0.07)',
    '--pc-frame-highlight': 'rgba(255, 255, 255, 0.95)',
    '--pc-frame-shadow': '0 22px 44px -22px rgba(24, 24, 27, 0.3), 0 6px 16px -10px rgba(24, 24, 27, 0.16)',
    '--pc-tile': 'linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)',
    '--pc-tile-edge': 'rgba(24, 24, 27, 0.08)',
    '--pc-tile-highlight': 'rgba(255, 255, 255, 1)',
    '--pc-tile-shadow': '0 4px 10px -5px rgba(24, 24, 27, 0.25)',
    '--pc-ink': '#27272a',
    '--pc-muted': 'rgba(39, 39, 42, 0.6)',
    '--pc-hover': 'brightness(0.97)',
    '--pc-press': 'brightness(0.92)',
    '--pc-shade': 'rgba(24, 24, 27, 0.14)'
  }
};

const FOILS: Record<Palette, Record<string, string>> = {
  dark: {
    '--pc-blend': 'color-dodge',
    '--pc-holo-filter': 'hue-rotate(0deg)',
    '--pc-sheen': 'rgba(255, 255, 255, 0.16)'
  },
  light: {
    '--pc-blend': 'multiply',
    '--pc-holo-filter': 'invert(1) hue-rotate(180deg)',
    '--pc-sheen': 'rgba(255, 255, 255, 0)'
  }
};

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='500' height='500'><filter id='g' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0.55 0 0 0 -0.24 0.55 0 0 0 -0.24 0.55 0 0 0 -0.24 0 0 0 0 1'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>"
)}")`;

const SPECTRUM =
  'repeating-linear-gradient(0deg, hsl(2, 100%, 73%) 5%, hsl(53, 100%, 69%) 10%, hsl(93, 100%, 69%) 15%, hsl(176, 100%, 76%) 20%, hsl(228, 100%, 74%) 25%, hsl(260, 100%, 76%) 30%, hsl(2, 100%, 73%) 35%)';
const BARS =
  'repeating-linear-gradient(-45deg, #0e152e 0%, hsl(180, 10%, 60%) 3.8%, hsl(180, 29%, 66%) 4.5%, hsl(180, 10%, 60%) 5.2%, #0e152e 10%, #0e152e 12%)';
const FALLOFF =
  'radial-gradient(farthest-corner circle at var(--pc-pointer-x) var(--pc-pointer-y), hsla(0, 0%, 0%, 0.1) 12%, hsla(0, 0%, 0%, 0.15) 20%, hsla(0, 0%, 0%, 0.25) 120%)';
const PATTERN_POSITION = 'calc(50% - var(--pc-shift-x) * 1.5) calc(65% - var(--pc-shift-y) * 1.5)';

const ROOT_VARS = {
  '--pc-light-x': '50%',
  '--pc-light-y': '50%',
  '--pc-pointer-x': '50%',
  '--pc-pointer-y': '50%',
  '--pc-band-x': '50%',
  '--pc-band-y': '50%',
  '--pc-reach': 0,
  '--pc-rotate-x': '0deg',
  '--pc-rotate-y': '0deg',
  '--pc-shift-x': '0px',
  '--pc-shift-y': '0px',
  '--pc-tilt': 0,
  '--pc-active': 0
};

const SHEEN_STYLE: CSSProperties = {
  background:
    'radial-gradient(farthest-corner circle at calc(var(--pc-light-x) - 10px) calc(var(--pc-light-y) - 10px), var(--pc-sheen) 0%, transparent 55%)',
  opacity: 'calc(var(--pc-holo) * var(--pc-active))'
};

const HOLO_STYLE: CSSProperties = {
  backgroundImage: `${SPECTRUM}, ${BARS}, ${FALLOFF}`,
  backgroundPosition: '0 var(--pc-band-y), var(--pc-band-x) var(--pc-band-y), center',
  backgroundSize: '500% 500%, 300% 300%, 200% 200%',
  backgroundBlendMode: 'color, hard-light',
  filter:
    'brightness(calc(0.66 + 0.19 * var(--pc-active))) contrast(calc(1.33 + 0.17 * var(--pc-active))) saturate(calc(0.33 + 0.17 * var(--pc-active))) var(--pc-holo-filter)',
  opacity: 'calc(var(--pc-holo) * var(--pc-holo-gain) * (0.5 + 0.5 * var(--pc-active)))',
  WebkitMaskImage: 'var(--pc-pattern)',
  WebkitMaskSize: 'var(--pc-pattern-size)',
  WebkitMaskPosition: PATTERN_POSITION,
  WebkitMaskRepeat: 'repeat',
  maskImage: 'var(--pc-pattern)',
  maskSize: 'var(--pc-pattern-size)',
  maskPosition: PATTERN_POSITION,
  maskRepeat: 'repeat'
};

const GLOW_STYLE: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, hsl(176, 100%, 76%), hsl(228, 100%, 74%), hsl(260, 100%, 76%), hsl(2, 100%, 73%), hsl(53, 100%, 69%), hsl(93, 100%, 69%)), radial-gradient(circle at var(--pc-pointer-x) var(--pc-pointer-y), hsl(0, 0%, 70%) 0%, hsla(0, 0%, 30%, 0.2) 90%), var(--pc-grain)',
  backgroundSize: '250% 250%, 100% 100%, 220px 220px',
  backgroundPosition: 'var(--pc-pointer-x) var(--pc-pointer-y), center, 0 0',
  backgroundBlendMode: 'color-dodge',
  filter:
    'brightness(calc(2 - var(--pc-reach))) contrast(calc(var(--pc-reach) + 2)) saturate(calc(0.5 + var(--pc-reach)))',
  mixBlendMode: 'luminosity',
  opacity: 'calc(var(--pc-active) * var(--pc-holo-detail))'
};

const SHIFT_STYLE: CSSProperties = {
  backgroundImage: `${SPECTRUM}, ${BARS}, ${FALLOFF}`,
  backgroundPosition: '0 var(--pc-band-y), calc(var(--pc-band-x) * 0.4) calc(var(--pc-band-y) * 0.5), center',
  backgroundSize: '200% 300%, 700% 700%, 100% 100%',
  backgroundBlendMode: 'color, hard-light',
  mixBlendMode: 'difference',
  filter: 'brightness(0.8) contrast(1.5)',
  opacity: 'calc(var(--pc-active) * var(--pc-holo-detail))'
};

const PHOTO_STYLE: CSSProperties = {
  inset: 'calc(var(--pc-parallax) * -1)',
  width: 'calc(100% + var(--pc-parallax) * 2)',
  height: 'calc(100% + var(--pc-parallax) * 2)',
  transform: 'translate3d(var(--pc-shift-x), var(--pc-shift-y), 0)'
};

const SCRIM_STYLE: CSSProperties = {
  background:
    'linear-gradient(to top, rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0.57) 6%, rgba(0, 0, 0, 0.5) 12%, rgba(0, 0, 0, 0.4) 19%, rgba(0, 0, 0, 0.28) 26%, rgba(0, 0, 0, 0.16) 33%, rgba(0, 0, 0, 0.07) 40%, rgba(0, 0, 0, 0.02) 46%, rgba(0, 0, 0, 0) 52%)'
};

const GLARE_STYLE: CSSProperties = {
  background:
    'radial-gradient(farthest-corner circle at var(--pc-light-x) var(--pc-light-y), rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.36) 20%, rgba(255, 255, 255, 0) 60%)',
  opacity: 'calc(var(--pc-glare) * var(--pc-active))'
};

const SHADE_STYLE: CSSProperties = {
  background:
    'radial-gradient(farthest-corner circle at var(--pc-light-x) var(--pc-light-y), transparent 30%, var(--pc-shade) 100%)',
  opacity: 'calc(var(--pc-glare) * var(--pc-tilt))'
};

const ROOT = 'relative w-[340px] max-w-full touch-pan-y [perspective:1000px] [-webkit-tap-highlight-color:transparent]';
const BODY =
  'relative flex flex-col gap-[10px] rounded-[calc(var(--pc-radius)+10px)] p-[10px] backdrop-blur-[20px] backdrop-saturate-[1.6] will-change-transform [background:var(--pc-frame)] [box-shadow:var(--pc-frame-shadow)] [transform:rotateX(var(--pc-rotate-x))_rotateY(var(--pc-rotate-y))]';
const TILE =
  'relative isolate aspect-[4/5] overflow-hidden rounded-[var(--pc-radius)] [background:var(--pc-backdrop)] [box-shadow:var(--pc-tile-shadow)]';
const LAYER = 'pointer-events-none absolute inset-0 rounded-[inherit]';
const HOLO = `${LAYER} [mix-blend-mode:var(--pc-blend)]`;
const HOLO_LAYER = 'absolute inset-0';
const PHOTO = 'pointer-events-none absolute select-none object-cover object-bottom';
const INFO = 'absolute bottom-[18px] left-5 right-5 text-white';
const NAME = 'm-0 text-[20px] font-semibold leading-[1.25] tracking-[-0.01em] text-[inherit]';
const TITLE = 'mx-0 mb-0 mt-1 text-[14px] leading-[1.45] text-white/78';
const TILE_RIM = `${LAYER} [box-shadow:inset_0_0_0_1px_var(--pc-tile-edge),inset_0_1px_0_var(--pc-tile-highlight)]`;
const FOOTER = 'flex min-w-0 items-center gap-3 px-5 pb-2 pt-1.5';
const AVATAR =
  "relative h-9 w-9 flex-none overflow-hidden rounded-full [background:var(--pc-tile)] after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] after:[box-shadow:inset_0_0_0_1px_var(--pc-tile-edge)]";
const AVATAR_IMAGE = 'block h-full w-full object-cover object-top';
const META = 'flex min-w-0 flex-1 flex-col gap-[3px]';
const HANDLE =
  'overflow-hidden text-ellipsis whitespace-nowrap text-[14px] font-semibold leading-[1.25] text-[var(--pc-ink)]';
const STATUS =
  "flex items-center gap-1.5 whitespace-nowrap text-[12.5px] leading-[1.25] text-[var(--pc-muted)] before:h-1.5 before:w-1.5 before:flex-none before:rounded-full before:bg-[var(--pc-status)] before:content-['']";
const CONTACT =
  'flex h-9 flex-none cursor-pointer items-center gap-1.5 rounded-[calc(var(--pc-radius)*0.75)] border-none px-3.5 font-[inherit] text-[13px] font-semibold text-[var(--pc-ink)] [background:var(--pc-tile)] [box-shadow:inset_0_0_0_1px_var(--pc-tile-edge),inset_0_1px_0_var(--pc-tile-highlight),var(--pc-tile-shadow)] transition-[filter,transform] duration-200 hover:[filter:var(--pc-hover)] active:scale-[0.96] active:duration-0 active:[filter:var(--pc-press)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pc-ink)]';
/* The social pills: the Contact button's visual language (same height,
  radius, tile surface, hairline + shadow stack, hover / press / focus
  treatment) as a 2.25rem square icon pill. `no-underline` strips the
  anchor's UA underline; every other class is already ported. The two
  extra pc-social classes hook the ICON ASSET SWAP rules in Portfolio.css
  (the per-brand hover ground and the regular/fill cross-fade). */
const SOCIAL =
  'flex h-9 w-9 flex-none cursor-pointer items-center justify-center rounded-[calc(var(--pc-radius)*0.75)] border-none font-[inherit] text-[var(--pc-ink)] no-underline [background:var(--pc-tile)] [box-shadow:inset_0_0_0_1px_var(--pc-tile-edge),inset_0_1px_0_var(--pc-tile-highlight),var(--pc-tile-shadow)] transition-[filter,transform] duration-200 hover:[filter:var(--pc-hover)] active:scale-[0.96] active:duration-0 active:[filter:var(--pc-press)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pc-ink)]';
const SOCIALS = 'flex flex-none items-center gap-1.5';
const GLARE = `${LAYER} mix-blend-overlay`;
const RIM = `${LAYER} [box-shadow:inset_0_0_0_1px_var(--pc-frame-edge),inset_0_1px_0_var(--pc-frame-highlight)]`;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const isDark = (color: string): boolean | null => {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color).trim());
  if (!match) return null;
  const hex = match[1].length === 3 ? match[1].replace(/./g, digit => digit + digit) : match[1];
  const [r, g, b] = [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;
};

const ProfileCard = ({
  avatarUrl = '',
  iconUrl,
  miniAvatarUrl,
  name = 'Javi A. Torres',
  title = 'Software Engineer',
  handle = 'javicodes',
  status = 'Online',
  statuses,
  statusColor = '#22c55e',
  contactText = 'Contact',
  socialLinks,
  showUserInfo = true,
  onContactClick,
  theme = 'dark',
  backdropColor,
  radius = 16,
  holo = 0.8,
  glare = 0.5,
  enableTilt = true,
  tiltStrength = 12,
  parallax = 8,
  enableMobileTilt = false,
  mobileTiltSensitivity = 5,
  intro = true,
  className = ''
}: ProfileCardProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const settings = { enableTilt, tiltStrength, parallax, mobileTiltSensitivity, intro };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* THIS PASS (per the brief's NO-AUTOMATIC-TILT item): touch-first
       devices - phones and tablets, where the primary pointer is coarse
       and hover is unavailable - never run the card's automatic tilt
       paths. Two automatic sources existed here: the intro sweep seeds
       a tilted pose on mount (tilt with zero interaction), and the
       press-tilt arms for touch pointers, so a scroll gesture merely
       STARTING on the card tilted it (tilt through page scrolling -
       explicitly called out by the brief). Neither runs on a
       touch-first device anymore; the mouse-hover tilt keeps its exact
       existing behavior, so desktop is unchanged. */
    const touchPrimary = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const size = { width: root.offsetWidth, height: root.offsetHeight };
    const x = { p: 0, v: 0, target: 0 };
    const y = { p: 0, v: 0, target: 0 };
    const light = { p: 0, target: 0 };
    let raf = 0;
    let last = 0;
    let slowUntil = 0;
    let touchId: number | null = null;

    const write = () => {
      const { enableTilt: tiltOn, tiltStrength: strength, parallax: depth } = settingsRef.current;
      const angle = tiltOn && !reduced ? strength : 0;
      const tilt = Math.min(1, Math.hypot(x.p, y.p));
      const style = root.style;
      style.setProperty('--pc-light-x', `${((x.p + 1) * 0.5 * size.width).toFixed(1)}px`);
      style.setProperty('--pc-light-y', `${((y.p + 1) * 0.5 * size.height).toFixed(1)}px`);
      style.setProperty('--pc-pointer-x', `${((x.p + 1) * 50).toFixed(2)}%`);
      style.setProperty('--pc-pointer-y', `${((y.p + 1) * 50).toFixed(2)}%`);
      style.setProperty('--pc-band-x', `${(50 + x.p * 15).toFixed(2)}%`);
      style.setProperty('--pc-band-y', `${(50 + y.p * 15).toFixed(2)}%`);
      style.setProperty('--pc-rotate-x', `${(y.p * angle).toFixed(3)}deg`);
      style.setProperty('--pc-rotate-y', `${(-x.p * angle).toFixed(3)}deg`);
      style.setProperty('--pc-shift-x', `${(x.p * (reduced ? 0 : depth)).toFixed(2)}px`);
      style.setProperty('--pc-shift-y', `${(y.p * (reduced ? 0 : depth)).toFixed(2)}px`);
      style.setProperty('--pc-reach', tilt.toFixed(4));
      style.setProperty('--pc-tilt', (tilt * light.p).toFixed(4));
      style.setProperty('--pc-active', light.p.toFixed(4));
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const slow = now < slowUntil;
      const stiffness = slow ? 24 : 120;
      const damping = slow ? 9 : 16;
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        for (const axis of [x, y]) {
          axis.v += (stiffness * (axis.target - axis.p) - damping * axis.v) * h;
          axis.p += axis.v * h;
        }
      }
      const tau = light.target > light.p ? 0.18 : slow ? 0.9 : 0.45;
      light.p += (light.target - light.p) * (1 - Math.exp(-dt / tau));
      write();
      const moving =
        Math.abs(x.target - x.p) > 0.0005 ||
        Math.abs(y.target - y.p) > 0.0005 ||
        Math.abs(x.v) > 0.0005 ||
        Math.abs(y.v) > 0.0005 ||
        Math.abs(light.target - light.p) > 0.002;
      if (moving) {
        raf = requestAnimationFrame(frame);
      } else {
        x.p = x.target;
        y.p = y.target;
        light.p = light.target;
        write();
        raf = 0;
      }
    };

    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const aim = (nx: number, ny: number, on = true) => {
      x.target = clamp(nx, -1, 1);
      y.target = clamp(ny, -1, 1);
      light.target = on ? 1 : 0;
      slowUntil = 0;
      wake();
    };

    const aimAt = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      aim(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
    };

    const release = () => aim(0, 0, false);

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') aimAt(event);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || event.pointerId === touchId) aimAt(event);
    };
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') release();
    };
    const onDown = (event: PointerEvent) => {
      /* THE TOUCH GATE (this pass, per the brief): on touch-first
         devices a press is how a page scroll begins, not a hover
         simulation - arming the tilt here tilted the card the moment a
         scroll gesture started on the card. The gate returns before
         touchId is set, so the touch pointer never aims the tilt on
         phones and tablets; mouse behavior below is unchanged. */
      if (event.pointerType === 'mouse' || touchPrimary) return;
      touchId = event.pointerId;
      aimAt(event);
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== touchId) return;
      touchId = null;
      release();
    };

    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);

    const observer = new ResizeObserver(() => {
      size.width = root.offsetWidth;
      size.height = root.offsetHeight;
      write();
    });
    observer.observe(root);

    engineRef.current = { aim, release, write };

    /* THE INTRO GATE (this pass, per the brief): the intro sweep seeds a
       tilted pose (x 0.62 / y -0.55) and springs the card upright over
       ~1.4s - a rotation applied purely by the mount, with no user
       interaction, which is exactly the automatic tilt the brief removes
       on mobile. Touch-first devices now mount upright (the engine's
       static write below runs instead); pointer-driven devices keep the
       sweep as before, so desktop rendering is untouched. */
    if (settingsRef.current.intro && !reduced && !touchPrimary) {
      x.p = 0.62;
      y.p = -0.55;
      light.p = 1;
      slowUntil = performance.now() + 1400;
      write();
      wake();
    } else {
      write();
    }

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.write();
  }, [enableTilt, tiltStrength, parallax]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enableMobileTilt) return;

    let listening = false;
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta == null || event.gamma == null) return;
      const sensitivity = settingsRef.current.mobileTiltSensitivity;
      engineRef.current?.aim((event.gamma * sensitivity) / 150, ((event.beta - 20) * sensitivity) / 150);
    };
    const listen = () => {
      if (listening) return;
      listening = true;
      window.addEventListener('deviceorientation', onOrientation);
    };
    const onClick = () => {
      const Motion = window.DeviceOrientationEvent as unknown as OrientationPermission | undefined;
      if (Motion && typeof Motion.requestPermission === 'function') {
        Motion.requestPermission()
          .then(state => {
            if (state === 'granted') listen();
          })
          .catch(() => {});
      } else {
        listen();
      }
    };

    root.addEventListener('click', onClick);
    return () => {
      root.removeEventListener('click', onClick);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [enableMobileTilt]);

  const palette: Palette = theme === 'light' ? 'light' : 'dark';
  const foil: Palette = backdropColor ? ((isDark(backdropColor) ?? palette === 'dark') ? 'dark' : 'light') : palette;
  const backdrop = backdropColor
    ? `linear-gradient(180deg, color-mix(in srgb, ${backdropColor}, #ffffff 12%) 0%, color-mix(in srgb, ${backdropColor}, #000000 18%) 100%)`
    : 'var(--pc-tile)';

  return (
    <div
      ref={rootRef}
      className={`${ROOT} ${className}`.trim()}
      style={
        {
          ...ROOT_VARS,
          ...THEMES[palette],
          ...FOILS[foil],
          '--pc-radius': `${Math.max(0, radius)}px`,
          '--pc-backdrop': backdrop,
          '--pc-holo': clamp(holo, 0, 1),
          '--pc-glare': clamp(glare, 0, 1),
          '--pc-parallax': `${Math.max(0, parallax)}px`,
          '--pc-status': statusColor,
          '--pc-grain': GRAIN,
          '--pc-pattern': iconUrl ? `url("${iconUrl}")` : 'linear-gradient(#000, #000)',
          '--pc-pattern-size': iconUrl ? '180% auto' : '100% 100%',
          '--pc-holo-gain': iconUrl ? 1.25 : 0.75,
          '--pc-holo-detail': iconUrl && foil === 'dark' ? 1 : 0
        } as CSSProperties
      }
    >
      <div className={BODY}>
        <div className={TILE}>
          <span className={LAYER} style={SHEEN_STYLE} />
          <span className={HOLO} style={HOLO_STYLE}>
            <span className={HOLO_LAYER} style={GLOW_STYLE} />
            <span className={HOLO_LAYER} style={SHIFT_STYLE} />
          </span>
          {avatarUrl && (
            <img
              className={PHOTO}
              style={PHOTO_STYLE}
              src={avatarUrl}
              alt={name || ''}
              loading="lazy"
              draggable={false}
            />
          )}
          {(name || title) && (
            <>
              <span className={LAYER} style={SCRIM_STYLE} />
              <div className={INFO}>
                {name && <h3 className={NAME}>{name}</h3>}
                {title && <p className={TITLE}>{title}</p>}
              </div>
            </>
          )}
          <span className={TILE_RIM} />
        </div>

        {showUserInfo && (
          <div className={FOOTER}>
            {miniAvatarUrl && (
              <span className={AVATAR}>
                <img className={AVATAR_IMAGE} src={miniAvatarUrl} alt="" loading="lazy" draggable={false} />
              </span>
            )}
            <div className={META}>
              {handle && <span className={HANDLE}>@{handle}</span>}
              {status && (
                <span className={STATUS}>
                  {statuses && statuses.length > 1 ? (
                    <span className="pc-status-swap" aria-label={status}>
                      {statuses.map(s => (
                        <span
                          key={s}
                          aria-hidden={s === status ? undefined : true}
                          className={
                            'pc-status-swap__word' +
                            (s === status ? ' is-active' : '')
                          }
                        >
                          {s}
                        </span>
                      ))}
                    </span>
                  ) : (
                    status
                  )}
                </span>
              )}
            </div>
            {/* THE SOCIAL ROW - when the host passes real social
                destinations they render here - three square tile pills in
                the Contact button's exact language, each a real anchor
                (new tab, noopener) with an accessible label. THIS PASS:
                the pill's glyph is the owner's own SVG artwork - the
                outline logo file at rest, the filled brand-color file on
                hover / keyboard focus - both stacked in one fixed 16px
                slot and cross-faded by the SOCIAL ICON ASSET SWAP rules
                in Portfolio.css (no CSS recoloring of either asset). The
                Contact button renders only when no socialLinks are
                supplied. */}
            {socialLinks && socialLinks.length > 0 ? (
              <div className={SOCIALS}>
                {socialLinks.map(link => (
                  <a
                    key={link.kind}
                    className={`${SOCIAL} pc-social pc-social--${link.kind}`}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.label}
                  >
                    <span className="pc-social__icon" aria-hidden="true">
                      <img
                        className="pc-social__icon-regular"
                        src={assetUrl(SOCIAL_ICONS[link.kind].regular)}
                        alt=""
                        draggable={false}
                        decoding="async"
                      />
                      <img
                        className="pc-social__icon-fill"
                        src={assetUrl(SOCIAL_ICONS[link.kind].fill)}
                        alt=""
                        draggable={false}
                        decoding="async"
                      />
                    </span>
                  </a>
                ))}
              </div>
            ) : contactText ? (
              <button
                type="button"
                className={CONTACT}
                onClick={onContactClick}
                aria-label={name ? `${contactText} ${name}` : contactText}
              >
                <IconMail size={16} strokeWidth={1.8} />
                {contactText}
              </button>
            ) : null}
          </div>
        )}

        <span className={GLARE} style={GLARE_STYLE} />
        <span className={LAYER} style={SHADE_STYLE} />
        <span className={RIM} />
      </div>
    </div>
  );
};

export default memo(ProfileCard);
