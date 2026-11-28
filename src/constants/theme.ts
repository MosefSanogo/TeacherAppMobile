// =====================================================
// Thème EduQ — moderne et clair
// Une seule source pour les couleurs, tailles, arrondis et ombres.
// =====================================================

export const COLORS = {
  primary: "#2563EB",
  primaryDark: "#1E40AF",
  primaryLight: "#DBEAFE",
  primarySoft: "#EFF6FF",

  secondary: "#0F766E",
  secondaryLight: "#CCFBF1",

  background: "#F3F6FB",
  surface: "#FFFFFF",
  surfaceMuted: "#F8FAFC",

  text: "#0F172A",
  textSecondary: "#64748B",
  textMuted: "#94A3B8",

  border: "#E2E8F0",
  borderStrong: "#CBD5E1",

  success: "#16A34A",
  successLight: "#DCFCE7",

  danger: "#DC2626",
  dangerLight: "#FEE2E2",

  warning: "#D97706",
  warningLight: "#FEF3C7",

  info: "#0284C7",
  infoLight: "#E0F2FE",

  purple: "#7C3AED",
  purpleLight: "#EDE9FE",

  white: "#FFFFFF",
  black: "#000000",
  overlay: "rgba(15, 23, 42, 0.45)",
};

// Dégradé des en-têtes
export const GRADIENT = ["#2563EB", "#1E40AF"] as const;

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
  buttonHeight: 52,
  inputHeight: 52,
  headerHeight: 56,
  tabBarHeight: 64,

  // Arrondis
  radiusSM: 8,
  radiusMD: 12,
  radiusLG: 16,
  radiusXL: 22,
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
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },

  medium: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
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
