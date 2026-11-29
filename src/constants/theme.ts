// =====================================================
// Thème EduQ — moderne, chaleureux, sans bleu
//   - fond clair légèrement chaud (« pierre »)
//   - en-têtes couleur encre avec halos colorés
//   - accent principal émeraude, accents orange et violet
// Une seule source pour les couleurs, tailles, arrondis et ombres.
// =====================================================

export const COLORS = {
  // Accent principal : émeraude
  primary: "#047857",
  primaryDark: "#065F46",
  primaryLight: "#D1FAE5",
  primarySoft: "#ECFDF5",

  // Accent secondaire : orange brûlé
  secondary: "#C2410C",
  secondaryLight: "#FFEDD5",

  // Encre : en-têtes, éléments sélectionnés
  ink: "#1C1917",
  inkSoft: "#292524",

  background: "#F5F4F0",
  surface: "#FFFFFF",
  surfaceMuted: "#F5F5F4",

  text: "#1C1917",
  textSecondary: "#78716C",
  textMuted: "#A8A29E",

  border: "#E7E5E4",
  borderStrong: "#D6D3D1",

  success: "#15803D",
  successLight: "#DCFCE7",

  danger: "#DC2626",
  dangerLight: "#FEE2E2",

  warning: "#B45309",
  warningLight: "#FEF3C7",

  // Information : sarcelle (pas de bleu)
  info: "#0F766E",
  infoLight: "#CCFBF1",

  purple: "#7C3AED",
  purpleLight: "#EDE9FE",

  white: "#FFFFFF",
  black: "#000000",
  overlay: "rgba(28, 25, 23, 0.5)",
};

// Dégradé des en-têtes (encre)
export const GRADIENT = ["#1C1917", "#2A2421"] as const;

// Halos décoratifs des en-têtes
export const HEADER_GLOW = {
  primary: "rgba(16, 185, 129, 0.28)", // émeraude
  secondary: "rgba(251, 146, 60, 0.22)", // orange
};

export const SIZES = {
  // Typographie
  textXS: 12,
  textSM: 14,
  textMD: 16,
  textLG: 18,
  textXL: 20,
  title: 24,
  heading: 28,

  // Icônes
  iconSM: 18,
  iconMD: 22,
  iconLG: 26,
  iconXL: 32,

  // Espacements
  spaceXS: 4,
  spaceSM: 8,
  spaceMD: 12,
  spaceLG: 16,
  spaceXL: 24,
  space2XL: 32,

  // Dimensions (zones tactiles d'au moins 48 px)
  buttonHeight: 54,
  inputHeight: 54,
  headerHeight: 56,
  tabBarHeight: 64,

  // Arrondis
  radiusSM: 10,
  radiusMD: 14,
  radiusLG: 20,
  radiusXL: 26,
  radiusFull: 999,
};

export const FONTS = {
  regular: "System",
  medium: "System",
  semibold: "System",
  bold: "System",
};

export const FONTWEIGHTS = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const SHADOWS = {
  small: {
    shadowColor: "#1C1917",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },

  medium: {
    shadowColor: "#1C1917",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 5,
  },
};

export const THEME = {
  colors: COLORS,
  sizes: SIZES,
  fonts: FONTS,
  fontWeights: FONTWEIGHTS,
  shadows: SHADOWS,
};

export default {
  COLORS,
  SIZES,
  FONTS,
  FONTWEIGHTS,
  SHADOWS,
  THEME,
};
