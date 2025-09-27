export const colors = {
  /** App background */
  background: "#9bb49a",
  /** Card & list items */
  surface: "#cecec8",
  /** Primary brand accent (used for side bar / progress strip) */
  brand: "#81943C",
  /** Light brand accent (used for tags & highlights) */
  brandLight: "#A1CA81",
  /** Secondary accent (hover states & CTA buttons) */
  accent: "#A1CA81",
  /** Dark border / outline */
  border: "#34450C",
  /** Default text */
  textPrimary: "#000000",
  /** Reversed‑text on dark tags */
  textOnDark: "#F5F5F5",
  /** Light tag background */
  tagBg: "#EBFFD9",
  /** Icon stroke (dark) */
  iconBorder: "#1E1E1E",
  /** Icon stroke (light) */
  iconBorderLight: "#F9F9F9",
  /** Pure white (cards / chips) */
  white: "#FFFFFF",
} as const;

export type ColorName = keyof typeof colors;
