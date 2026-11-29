import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { ChevronRight, School } from "lucide-react-native";
import { ScrollView, StyleSheet, View } from "react-native";
import { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, IconBox, PressableScale } from "@/components/ui";
import { PROFIL_LIST, PROFILS } from "@/constants/profil";
import { COLORS, GRADIENT, HEADER_GLOW, SHADOWS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";

// Première ouverture : l'utilisateur choisit son espace.
// Le choix est gardé sur le téléphone (modifiable sur la page de connexion).
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { setProfil } = useAuth();

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + SIZES.spaceXL }]}
      >
        <View pointerEvents="none" style={[styles.glow, styles.glowPrimary]} />
        <View pointerEvents="none" style={[styles.glow, styles.glowSecondary]} />
        <View style={styles.logo}>
          <School size={38} color={COLORS.primary} />
        </View>
        <AppText variant="heading" color={COLORS.white} center>
          Bienvenue sur EduQ
        </AppText>
        <AppText color="rgba(255,255,255,0.7)" center style={{ marginTop: 6 }}>
          Choisissez votre espace pour commencer.
        </AppText>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SIZES.space2XL },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <AppText variant="label" style={styles.question}>
          Qui êtes-vous ?
        </AppText>
        {PROFIL_LIST.map((value, index) => {
          const p = PROFILS[value];
          return (
            <PressableScale
              key={value}
              entering={FadeInDown.delay(120 + index * 90)
                .duration(420)
                .springify()
                .damping(18)}
              onPress={() => setProfil(value)}
              style={styles.choice}
              accessibilityRole="button"
              accessibilityLabel={`Je suis ${p.label.toLowerCase()}`}
            >
              <IconBox icon={p.icon} color={p.color} size={56} />
              <View style={{ flex: 1 }}>
                <AppText variant="title">
                  Je suis {p.label.toLowerCase()}
                </AppText>
                <AppText variant="caption" style={{ marginTop: 2 }}>
                  {p.description}
                </AppText>
              </View>
              <ChevronRight size={22} color={COLORS.textMuted} />
            </PressableScale>
          );
        })}

        <AppText variant="caption" center style={{ marginTop: SIZES.spaceLG }}>
          Vous pourrez changer d&apos;espace depuis la page de connexion.
        </AppText>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  glow: { position: "absolute", borderRadius: 999 },
  glowPrimary: {
    width: 300,
    height: 300,
    top: -150,
    right: -90,
    backgroundColor: HEADER_GLOW.primary,
  },
  glowSecondary: {
    width: 240,
    height: 240,
    bottom: -150,
    left: -80,
    backgroundColor: HEADER_GLOW.secondary,
  },
  hero: {
    alignItems: "center",
    overflow: "hidden",
    paddingHorizontal: SIZES.spaceXL,
    paddingBottom: SIZES.spaceXL,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SIZES.spaceLG,
    ...SHADOWS.medium,
  },
  // Pas de marge négative : dans une ScrollView, le contenu remonté sous
  // l'en-tête était coupé et chevauchait le titre.
  content: {
    paddingHorizontal: SIZES.spaceLG,
    paddingTop: SIZES.spaceXL,
    gap: SIZES.spaceMD,
  },
  question: { marginBottom: SIZES.spaceXS },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceLG,
    padding: SIZES.spaceLG,
    borderRadius: SIZES.radiusXL,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    ...SHADOWS.medium,
  },
});
