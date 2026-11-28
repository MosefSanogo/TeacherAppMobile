import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft } from "lucide-react-native";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS, GRADIENT, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode; // actions à droite (cloche, etc.)
  children?: ReactNode; // contenu sous le titre (recherche, filtres, stats)
  eyebrow?: string; // petit texte au-dessus du titre
};

// En-tête en dégradé, commun à tous les écrans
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
      <View style={styles.row}>
        {onBack && (
          <Pressable
            onPress={onBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Retour"
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <ArrowLeft size={22} color={COLORS.white} />
          </Pressable>
        )}

        <View style={styles.titles}>
          {eyebrow && (
            <AppText variant="caption" color="rgba(255,255,255,0.8)">
              {eyebrow}
            </AppText>
          )}
          <AppText
            variant={onBack ? "title" : "heading"}
            color={COLORS.white}
            numberOfLines={1}
          >
            {title}
          </AppText>
          {subtitle && (
            <AppText
              variant="caption"
              color="rgba(255,255,255,0.85)"
              numberOfLines={2}
              style={{ marginTop: 2 }}
            >
              {subtitle}
            </AppText>
          )}
        </View>

        {right && <View style={styles.right}>{right}</View>}
      </View>

      {children && <View style={styles.children}>{children}</View>}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SIZES.spaceLG,
    paddingBottom: SIZES.spaceXL,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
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
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.7 },
  titles: { flex: 1 },
  right: { flexDirection: "row", gap: SIZES.spaceSM },
  children: { marginTop: SIZES.spaceLG },
});
