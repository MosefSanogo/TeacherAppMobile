import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft } from "lucide-react-native";
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS, GRADIENT, HEADER_GLOW, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode; // actions à droite (cloche, etc.)
  children?: ReactNode; // contenu sous le titre (recherche, filtres, stats)
  eyebrow?: string; // petit texte au-dessus du titre
};

// En-tête couleur encre avec halos colorés, commun à tous les écrans
export function AppHeader({
  title,
  subtitle,
  onBack,
  right,
  children,
  eyebrow,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: insets.top + SIZES.spaceMD }]}
    >
      <StatusBar style="light" />

      {/* halos décoratifs */}
      <View pointerEvents="none" style={[styles.glow, styles.glowPrimary]} />
      <View pointerEvents="none" style={[styles.glow, styles.glowSecondary]} />

      <View style={styles.row}>
        {onBack && (
          <PressableScale
            onPress={onBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Retour"
            style={styles.back}
            scaleTo={0.9}
          >
            <ChevronLeft size={24} color={COLORS.white} />
          </PressableScale>
        )}

        <Animated.View entering={FadeInDown.duration(350)} style={styles.titles}>
          {eyebrow && (
            <AppText variant="caption" weight="600" color="rgba(255,255,255,0.6)">
              {eyebrow}
            </AppText>
          )}
          <AppText
            variant={onBack ? "title" : "heading"}
            color={COLORS.white}
            numberOfLines={1}
            style={onBack ? styles.titleSmall : undefined}
          >
            {title}
          </AppText>
          {subtitle && (
            <AppText
              variant="caption"
              color="rgba(255,255,255,0.7)"
              numberOfLines={2}
              style={{ marginTop: 3 }}
            >
              {subtitle}
            </AppText>
          )}
        </Animated.View>

        {right && <View style={styles.right}>{right}</View>}
      </View>

      {children && (
        <Animated.View entering={FadeIn.delay(80).duration(400)} style={styles.children}>
          {children}
        </Animated.View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SIZES.spaceLG,
    paddingBottom: SIZES.spaceXL,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: "hidden",
  },
  glow: { position: "absolute", borderRadius: 999 },
  glowPrimary: {
    width: 260,
    height: 260,
    top: -130,
    right: -70,
    backgroundColor: HEADER_GLOW.primary,
  },
  glowSecondary: {
    width: 200,
    height: 200,
    bottom: -120,
    left: -60,
    backgroundColor: HEADER_GLOW.secondary,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  titles: { flex: 1 },
  titleSmall: { fontSize: 20 },
  right: { flexDirection: "row", gap: SIZES.spaceSM },
  children: { marginTop: SIZES.spaceLG },
});
