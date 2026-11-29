import { LucideIcon } from "lucide-react-native";
import { ActivityIndicator, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { COLORS, SHADOWS, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark";

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
};

const PALETTE: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: COLORS.primary, fg: COLORS.white, border: COLORS.primary },
  dark: { bg: COLORS.ink, fg: COLORS.white, border: COLORS.ink },
  secondary: {
    bg: COLORS.primarySoft,
    fg: COLORS.primaryDark,
    border: COLORS.primaryLight,
  },
  ghost: { bg: "transparent", fg: COLORS.text, border: "transparent" },
  danger: { bg: COLORS.dangerLight, fg: COLORS.danger, border: COLORS.dangerLight },
};

export function Button({
  title,
  onPress,
  variant = "primary",
  icon: Icon,
  loading,
  disabled,
  style,
  compact,
}: Props) {
  const colors = PALETTE[variant];
  const isDisabled = disabled || loading;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      scaleTo={0.97}
      style={[
        styles.button,
        compact && styles.compact,
        { backgroundColor: colors.bg, borderColor: colors.border },
        (variant === "primary" || variant === "dark") && SHADOWS.small,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.fg} />
      ) : (
        Icon && <Icon size={compact ? 18 : 20} color={colors.fg} />
      )}
      <AppText style={[styles.text, compact && styles.compactText]} color={colors.fg}>
        {title}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    height: SIZES.buttonHeight,
    borderRadius: SIZES.radiusMD,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SIZES.spaceSM,
    paddingHorizontal: SIZES.spaceLG,
  },
  compact: { height: 42, paddingHorizontal: SIZES.spaceMD },
  disabled: { opacity: 0.5 },
  text: { fontSize: 16, fontWeight: "700", letterSpacing: 0.1 },
  compactText: { fontSize: 14 },
});
