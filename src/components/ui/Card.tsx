import { ReactNode } from "react";
import { StyleProp, StyleSheet, ViewStyle } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { COLORS, SHADOWS, SIZES } from "@/constants/theme";
import { PressableScale } from "./PressableScale";

type Props = {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  highlighted?: boolean; // bordure de couleur (élément sélectionné, non lu…)
  // position dans une liste : léger décalage de l'apparition (cascade)
  index?: number;
  animated?: boolean; // apparition en fondu (oui par défaut)
};

const entering = (index = 0) =>
  FadeInDown.duration(380)
    .delay(Math.min(index, 8) * 45)
    .springify()
    .damping(20)
    .stiffness(180);

// Carte blanche arrondie : apparition douce, ressort au toucher
export function Card({
  children,
  onPress,
  style,
  accessibilityLabel,
  highlighted,
  index,
  animated = true,
}: Props) {
  const cardStyle = [styles.card, highlighted && styles.highlighted, style];

  if (!onPress) {
    return (
      <Animated.View entering={animated ? entering(index) : undefined} style={cardStyle}>
        {children}
      </Animated.View>
    );
  }

  return (
    <PressableScale
      entering={animated ? entering(index) : undefined}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={cardStyle}
    >
      {children}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLG,
    padding: SIZES.spaceLG,
    borderWidth: 1,
    borderColor: "rgba(28,25,23,0.04)",
    ...SHADOWS.small,
  },
  highlighted: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
});
