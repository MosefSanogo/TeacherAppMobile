import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation } from "@tanstack/react-query";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  RefreshCw,
  School,
  User,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, Button, TextField } from "@/components/ui";
import { Profil, PROFIL_LIST, PROFILS } from "@/constants/profil";
import { COLORS, GRADIENT, HEADER_GLOW, SHADOWS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useEcole } from "@/context/EcoleContext";
import authService from "@/services/auth.service";
import { handleApiError } from "@/utils/handleApiError";

const ANNEE_REGEX = /^\d{4}-\d{4}$/;

// "20252026" -> "2025-2026"
const formatAnnee = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
};

// vérifie le format ET que la 2e année = 1re année + 1
const isAnneeValide = (value: string) => {
  if (!ANNEE_REGEX.test(value)) return false;
  const [debut, fin] = value.split("-").map(Number);
  return fin === debut + 1;
};

// Année scolaire probable : elle commence en septembre
const anneeParDefaut = () => {
  const now = new Date();
  const debut = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `${debut}-${debut + 1}`;
};

type Errors = {
  ecole?: string;
  anneeScolaire?: string;
  username?: string;
  password?: string;
};

const LoginScreen = () => {
  const { login, profil: savedProfil, setProfil } = useAuth();
  const profil: Profil = savedProfil ?? "enseignant";
  const espace = PROFILS[profil];
  const HeroIcon = espace.icon;
  const insets = useSafeAreaInsets();
  const [ecole, setEcole] = useState("");
  const [anneeScolaire, setAnneeScolaire] = useState(anneeParDefaut);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");

  // École reliée à l'app : si son nom est connu (GET /api/ecole), le champ
  // « École » n'est plus demandé, on envoie ce nom automatiquement.
  const { ecole: ecoleChoisie, multi, changerEcole } = useEcole();
  const nomEcole = ecoleChoisie?.nom ?? null;
  const ecoleAuto = !!nomEcole;
  const ecoleEnvoyee = () => (ecoleAuto ? (nomEcole as string) : ecole.trim());

  // École et année de la dernière connexion
  useEffect(() => {
    AsyncStorage.multiGet(["anneeScolaire", "ecole"])
      .then(([[, annee], [, savedEcole]]) => {
        if (annee) setAnneeScolaire(annee);
        if (savedEcole) setEcole(savedEcole);
      })
      .catch(() => {});
  }, []);

  const loginMutation = useMutation({
    // Enseignants : table user. Élèves et parents : route dédiée (table acces)
    mutationFn: () => {
      const data = { ecole: ecoleEnvoyee(), username: username.trim(), password };
      return profil === "enseignant"
        ? authService.login({ ...data, profil })
        : authService.loginPortail({ ...data, profil });
    },
    onSuccess: async (data: any) => {
      await AsyncStorage.multiSet([
        ["ecole", ecoleEnvoyee()],
        ["anneeScolaire", anneeScolaire],
      ]);
      if (data?.token && data?.user) {
        await login(data.token, data.user, data.refreshToken);
      } else {
        setServerError("Réponse inattendue du serveur.");
      }
    },
    onError: (error) => setServerError(handleApiError(error).message),
  });

  const validate = () => {
    const newErrors: Errors = {};
    if (!ecoleAuto && !ecole.trim()) {
      newErrors.ecole = "Indiquez le nom de votre école.";
    }
    if (!anneeScolaire) {
      newErrors.anneeScolaire = "Indiquez l'année scolaire.";
    } else if (!ANNEE_REGEX.test(anneeScolaire)) {
      newErrors.anneeScolaire = "Format attendu : 2025-2026.";
    } else if (!isAnneeValide(anneeScolaire)) {
      newErrors.anneeScolaire =
        "La 2e année doit suivre la 1re (ex : 2025-2026).";
    }
    if (!username.trim()) newErrors.username = "Indiquez votre identifiant.";
    if (!password) newErrors.password = "Indiquez votre mot de passe.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = () => {
    setServerError("");
    if (!validate()) return;
    loginMutation.mutate();
  };

  const clear = (key: keyof Errors) =>
    setErrors((e) => ({ ...e, [key]: undefined }));

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + SIZES.space2XL }]}
      >
        <View pointerEvents="none" style={[styles.glow, styles.glowPrimary]} />
        <View pointerEvents="none" style={[styles.glow, styles.glowSecondary]} />
        <View style={styles.logo}>
          <HeroIcon size={38} color={espace.color} />
        </View>
        <AppText variant="heading" color={COLORS.white} center>
          {espace.titre}
        </AppText>
        <AppText color="rgba(255,255,255,0.85)" center style={{ marginTop: 6 }}>
          {espace.description}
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
          <View style={styles.card}>
            <AppText variant="title">Connexion</AppText>
            <AppText variant="caption" style={{ marginBottom: SIZES.spaceLG }}>
              Connectez-vous à votre espace {espace.label.toLowerCase()}.
            </AppText>

            <AppText variant="label" style={{ marginBottom: SIZES.spaceSM }}>
              Je suis
            </AppText>
            <View style={styles.segment} accessibilityRole="radiogroup">
              {PROFIL_LIST.map((value) => {
                const p = PROFILS[value];
                const Icon = p.icon;
                const selected = value === profil;
                return (
                  <Pressable
                    key={value}
                    onPress={() => {
                      setServerError("");
                      setProfil(value);
                    }}
                    style={[
                      styles.segmentItem,
                      selected && styles.segmentSelected,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={p.label}
                  >
                    <Icon
                      size={16}
                      color={selected ? COLORS.white : COLORS.textSecondary}
                    />
                    <AppText
                      weight="700"
                      style={{ fontSize: 13 }}
                      numberOfLines={1}
                      color={selected ? COLORS.white : COLORS.textSecondary}
                    >
                      {p.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            {serverError !== "" && (
              <View style={styles.errorBanner} accessibilityLiveRegion="polite">
                <AlertCircle size={18} color={COLORS.danger} />
                <AppText style={{ flex: 1 }} color={COLORS.danger} weight="600">
                  {serverError}
                </AppText>
              </View>
            )}

            {ecoleAuto && (
              <View style={styles.ecoleBox}>
                {ecoleChoisie?.logoUrl ? (
                  <Image
                    source={{ uri: ecoleChoisie.logoUrl }}
                    style={styles.ecoleLogo}
                    contentFit="contain"
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <School size={22} color={COLORS.primary} />
                )}
                <View style={{ flex: 1 }}>
                  <AppText variant="caption">École</AppText>
                  <AppText weight="700" numberOfLines={1}>
                    {nomEcole}
                  </AppText>
                </View>
                {multi && (
                  <Pressable
                    onPress={changerEcole}
                    hitSlop={10}
                    style={styles.ecoleChanger}
                    accessibilityRole="button"
                    accessibilityLabel="Changer d'école"
                  >
                    <RefreshCw size={14} color={COLORS.textSecondary} />
                    <AppText variant="caption" weight="700">
                      Changer
                    </AppText>
                  </Pressable>
                )}
              </View>
            )}

            <View style={styles.row}>
              {!ecoleAuto && (
                <View style={{ flex: 1.4 }}>
                  <TextField
                    label="École"
                    icon={School}
                    placeholder="Lycée Moderne"
                    value={ecole}
                    onChangeText={(t) => {
                      setEcole(t);
                      clear("ecole");
                    }}
                    autoCapitalize="words"
                    autoCorrect={false}
                    error={errors.ecole}
                  />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <TextField
                  label="Année"
                  icon={CalendarDays}
                  placeholder="2025-2026"
                  value={anneeScolaire}
                  onChangeText={(t) => {
                    setAnneeScolaire(formatAnnee(t));
                    clear("anneeScolaire");
                  }}
                  keyboardType="number-pad"
                  maxLength={9}
                  error={errors.anneeScolaire}
                />
              </View>
            </View>

            <TextField
              label="Identifiant"
              icon={User}
              placeholder="Votre nom d'utilisateur"
              value={username}
              onChangeText={(t) => {
                setUsername(t);
                clear("username");
              }}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              error={errors.username}
            />

            <TextField
              label="Mot de passe"
              icon={Lock}
              placeholder="Votre mot de passe"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                clear("password");
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              error={errors.password}
              right={
                <Pressable
                  onPress={() => setShowPassword((s) => !s)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={20} color={COLORS.textSecondary} />
                  ) : (
                    <Eye size={20} color={COLORS.textSecondary} />
                  )}
                </Pressable>
              }
            />

            <Button
              title={loginMutation.isPending ? "Connexion..." : "Se connecter"}
              icon={LogIn}
              onPress={handleLogin}
              loading={loginMutation.isPending}
              style={{ marginTop: SIZES.spaceSM }}
            />
          </View>

          <AppText
            variant="caption"
            center
            style={{ marginTop: SIZES.spaceLG }}
          >
            Identifiants oubliés ? Contactez l&apos;administration de votre
            école.
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;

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
    paddingBottom: 72,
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
  content: { paddingHorizontal: SIZES.spaceLG, marginTop: -48 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusXL,
    padding: SIZES.spaceXL,
    ...SHADOWS.medium,
  },
  row: { flexDirection: "row", gap: SIZES.spaceMD },
  ecoleBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SIZES.spaceLG,
  },
  ecoleLogo: { width: 44, height: 32 },
  ecoleChanger: { flexDirection: "row", alignItems: "center", gap: 4 },
  segment: {
    flexDirection: "row",
    gap: 6,
    padding: 4,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SIZES.spaceLG,
  },
  segmentItem: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 4,
    borderRadius: SIZES.radiusSM,
  },
  segmentSelected: { backgroundColor: COLORS.ink },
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
