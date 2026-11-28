import { LucideIcon } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from "react-native";

import { COLORS, SHADOWS, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";

type Variant = "primary" | "secondary" | "ghost" | "danger";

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
  secondary: {
    bg: COLORS.primarySoft,
    fg: COLORS.primary,
    border: COLORS.primaryLight,
  },
  ghost: { bg: "transparent", fg: COLORS.primary, border: "transparent" },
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
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
        },
        variant === "primary" && SHADOWS.small,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.fg} />
      ) : (
        Icon && <Icon size={compact ? 18 : 20} color={colors.fg} />
      )}
      <AppText
        style={[styles.text, compact && styles.compactText]}
        color={colors.fg}
      >
        {title}
      </AppText>
    </Pressable>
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
  compact: { height: 40, paddingHorizontal: SIZES.spaceMD },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.5 },
  text: { fontSize: 16, fontWeight: "700" },
  compactText: { fontSize: 14 },
});
