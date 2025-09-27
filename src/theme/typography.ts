 export const fonts = {
  /** Main UI & body text */
  primary: "Roboto",
  /** Headings, hero titles */
  heading: "Roboto Serif",
  /** Small helper text, placeholders */
  ui: "Inter",
} as const;

export const fontWeights = {
  light: "200",   // Inter placeholder / small helper
  regular: "400", // Body, category labels, time chips
  semibold: "600",// Card titles (Peanut Butter Cup Smoothie)
  bold: "700",    // Page titles (BUSCA UNA RECETA)
} as const;

export const fontSizes = {
  xs: 10,   // Tags, helpers, time chips (5 MIN)
  sm: 12,   // Category label (Breakfast)
  md: 13,   // Card title inside list
  ml: 22,   // Recipe detail section headers
  lg: 24,   // Section buttons & page titles
  xl: 48,   // App hero logo (Plato^2)
} as const;

export type FontFamily = keyof typeof fonts;
export type FontWeight = keyof typeof fontWeights;
export type FontSize = keyof typeof fontSizes;
