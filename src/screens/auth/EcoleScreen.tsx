import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  AlertCircle,
  ArrowRight,
  Check,
  KeyRound,
  MapPin,
  School,
} from "lucide-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, Button, TextField } from "@/components/ui";
import { COLORS, GRADIENT, HEADER_GLOW, SHADOWS, SIZES } from "@/constants/theme";
import { useEcole } from "@/context/EcoleContext";
import {
  DEFAULT_API_URL,
  Ecole,
  EcoleError,
  fetchEcoleInfo,
  resoudreCode,
} from "@/services/ecole";

// Premier lancement (mode plusieurs écoles) : l'utilisateur saisit le code
// de son école, l'app affiche le nom et le logo pour qu'il confirme.
export default function EcoleScreen() {
  const insets = useSafeAreaInsets();
  const { choisirEcole } = useEcole();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [trouvee, setTrouvee] = useState<Ecole | null>(null);

  const rechercher = async () => {
    setError("");
    setLoading(true);
    try {
      // le serveur vérifie le code, puis renvoie nom, ville et logo de l'école
      const resolue = await resoudreCode(code);
      const info = await fetchEcoleInfo(DEFAULT_API_URL, resolue.code);
      setTrouvee({
        code: resolue.code,
        apiUrl: DEFAULT_API_URL,
        ...info,
        nom: info.nom ?? resolue.nom,
      });
    } catch (e) {
      setError(
        e instanceof EcoleError ? e.message : "Une erreur est survenue. Réessayez.",
      );
    } finally {
      setLoading(false);
    }
  };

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
          Pour commencer, indiquez le code de votre école.
        </AppText>
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + SIZES.space2XL },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {trouvee ? (
            <Animated.View
              entering={FadeInDown.duration(380).springify().damping(18)}
              style={styles.card}
            >
              <AppText variant="label" center>
                Vous rejoignez
              </AppText>
              <View style={styles.ecoleLogoBox}>
                {trouvee.logoUrl ? (
                  <Image
                    source={{ uri: trouvee.logoUrl }}
                    style={styles.ecoleLogo}
                    contentFit="contain"
                    accessibilityLabel={`Logo de ${trouvee.nom ?? "l'école"}`}
                  />
                ) : (
                  <School size={44} color={COLORS.primary} />
                )}
              </View>
              <AppText variant="title" center>
                {trouvee.nom ?? trouvee.code}
              </AppText>
              {trouvee.ville && (
                <View style={styles.ville}>
                  <MapPin size={14} color={COLORS.textSecondary} />
                  <AppText variant="caption">{trouvee.ville}</AppText>
                </View>
              )}

              <Button
                title="C'est mon école"
                icon={Check}
                onPress={() => choisirEcole(trouvee)}
                style={{ marginTop: SIZES.spaceXL }}
              />
              <Button
                title="Ce n'est pas mon école"
                variant="ghost"
                onPress={() => setTrouvee(null)}
                style={{ marginTop: SIZES.spaceSM }}
              />
            </Animated.View>
          ) : (
            <View style={styles.card}>
              <AppText variant="title">Code de l&apos;école</AppText>
              <AppText variant="caption" style={{ marginBottom: SIZES.spaceLG }}>
                Il vous est communiqué par l&apos;administration de votre école.
              </AppText>

              {error !== "" && (
                <View style={styles.errorBanner} accessibilityLiveRegion="polite">
                  <AlertCircle size={18} color={COLORS.danger} />
                  <AppText style={{ flex: 1 }} color={COLORS.danger} weight="600">
                    {error}
                  </AppText>
                </View>
              )}

              <TextField
                label="Code école"
                icon={KeyRound}
                placeholder="ex : lycee-moderne"
                value={code}
                onChangeText={(t) => {
                  setCode(t);
                  setError("");
                }}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={rechercher}
              />

              <Button
                title={loading ? "Recherche..." : "Continuer"}
                icon={ArrowRight}
                onPress={rechercher}
                loading={loading}
                disabled={!code.trim()}
                style={{ marginTop: SIZES.spaceSM }}
              />
            </View>
          )}

          <AppText variant="caption" center style={{ marginTop: SIZES.spaceLG }}>
            Vous pourrez changer d&apos;école depuis la page de connexion.
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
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
  content: {
    paddingHorizontal: SIZES.spaceLG,
    paddingTop: SIZES.spaceXL,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusXL,
    padding: SIZES.spaceXL,
    ...SHADOWS.medium,
  },
  ecoleLogoBox: {
    height: 110,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: SIZES.spaceLG,
  },
  ecoleLogo: { width: "80%", height: 110 },
  ville: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginTop: 4,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceSM,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.dangerLight,
    marginBottom: SIZES.spaceLG,
  },
});
