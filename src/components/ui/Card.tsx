import { ReactNode } from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { COLORS, SHADOWS, SIZES } from "@/constants/theme";

type Props = {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  highlighted?: boolean; // bordure de couleur (élément sélectionné, non lu…)
};

export function Card({
  children,
  onPress,
  style,
  accessibilityLabel,
  highlighted,
}: Props) {
  if (!onPress) {
    return (
      <View style={[styles.card, highlighted && styles.highlighted, style]}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.card,
        highlighted && styles.highlighted,
        pressed && styles.pressed,
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLG,
    padding: SIZES.spaceLG,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  highlighted: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
});
