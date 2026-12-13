'use client';

/* =========================================================================
   components/icons.tsx - the portfolio's inline icon set
   -------------------------------------------------------------------------
   RECONSTRUCTION NOTE (recovery pass): the original module was never part
   of the delivered file set, so it is reconstructed as a complete, working
   implementation against the exact contract Portfolio.tsx consumes: five
   named icon components - IconArrowUpRight, IconCopy, IconLocation,
   IconMoon, IconSun - each an inline SVG that inherits currentColor (the
   sections' ink color) and takes a strokeWidth override plus optional
   size/className/style. 24x24 stroke icons in the project's rounded,
   hairline style; no icon library dependency.
   ========================================================================= */

import type { CSSProperties } from 'react';

export interface PortfolioIconProps {
  strokeWidth?: number;
  size?: number | string;
  className?: string;
  style?: CSSProperties;
}

const iconProps = ({
  strokeWidth = 2,
  size = 24,
  className,
  style
}: PortfolioIconProps) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  style,
  'aria-hidden': true,
  focusable: false
});

/* The ringed diagonal arrow in the nav pills / CTA icons. */
export const IconArrowUpRight = (props: PortfolioIconProps) => (
  <svg {...iconProps(props)}>
    <path d="M7 17 17 7" />
    <path d="M9 7h8v8" />
  </svg>
);

/* The contact email row's copy-to-clipboard icon. */
export const IconCopy = (props: PortfolioIconProps) => (
  <svg {...iconProps(props)}>
    <rect x="9" y="9" width="12" height="12" rx="2.5" />
    <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
  </svg>
);

/* The About identity column's "From" location marker. */
export const IconLocation = (props: PortfolioIconProps) => (
  <svg {...iconProps(props)}>
    <path d="M12 21s-6.6-5.4-6.6-10.4a6.6 6.6 0 1 1 13.2 0C18.6 15.6 12 21 12 21Z" />
    <circle cx="12" cy="10.4" r="2.4" />
  </svg>
);

/* Theme switch glyphs - the current mode is shown as the counterpart
   icon (dark mode active -> moon, light mode active -> sun). */
export const IconMoon = (props: PortfolioIconProps) => (
  <svg {...iconProps(props)}>
    <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2Z" />
  </svg>
);

export const IconSun = (props: PortfolioIconProps) => (
  <svg {...iconProps(props)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5" />
  </svg>
);
