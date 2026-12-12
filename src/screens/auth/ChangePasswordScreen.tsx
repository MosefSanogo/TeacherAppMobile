import { useMutation } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
} from "lucide-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader, AppText, Button, Card, TextField } from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import authService from "@/services/auth.service";
import { handleApiError } from "@/utils/handleApiError";

// Mêmes règles que le backend (portail.service.checkNouveauMotDePasse)
const REGLES = [
  { label: "Au moins 8 caractères", test: (v: string) => v.length >= 8 },
  { label: "Au moins une lettre", test: (v: string) => /[A-Za-z]/.test(v) },
  { label: "Au moins un chiffre", test: (v: string) => /\d/.test(v) },
];

// Première connexion d'un élève ou d'un parent : le mot de passe donné
// par l'école doit être remplacé avant d'accéder à l'application.
export default function ChangePasswordScreen() {
  const insets = useSafeAreaInsets();
  const { login, logout, userInfo, isEleve } = useAuth();
  const [ancien, setAncien] = useState("");
  const [nouveau, setNouveau] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => authService.changePassword(ancien, nouveau),
    onSuccess: async (data: any) => {
      if (data?.token && data?.user) {
        // nouvelle session sans l'obligation de changement
        await login(data.token, data.user, data.refreshToken);
      } else {
        setError("Réponse inattendue du serveur.");
      }
    },
    onError: (e) => setError(handleApiError(e).message),
  });

  const reglesOk = REGLES.every((r) => r.test(nouveau));
  const identiques = nouveau.length > 0 && nouveau === confirmation;

  const submit = () => {
    setError("");
    if (!ancien) return setError("Saisissez le mot de passe reçu de l'école.");
    if (!reglesOk)
      return setError("Le nouveau mot de passe ne respecte pas les règles.");
    if (nouveau === ancien) {
      return setError(
        "Le nouveau mot de passe doit être différent de l'ancien.",
      );
    }
    if (!identiques)
      return setError("Les deux mots de passe ne sont pas identiques.");
    mutation.mutate();
  };

  const eye = (
    <Pressable
      onPress={() => setShow((s) => !s)}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={
        show ? "Masquer les mots de passe" : "Afficher les mots de passe"
      }
    >
      {show ? (
        <EyeOff size={20} color={COLORS.textSecondary} />
      ) : (
        <Eye size={20} color={COLORS.textSecondary} />
      )}
    </Pressable>
  );

  const tu = isEleve; // l'élève est tutoyé dans le reste de l'app

  return (
    <View style={styles.container}>
      <AppHeader
        eyebrow="Première connexion"
        title="Nouveau mot de passe"
        subtitle={`Bienvenue ${userInfo?.prenom ?? ""}`.trim()}
      />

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
          <View style={styles.info}>
            <ShieldCheck size={20} color={COLORS.info} />
            <AppText variant="caption" color={COLORS.info} style={{ flex: 1 }}>
              {tu
                ? "Pour protéger ton compte, choisis un mot de passe personnel. Ne le partage avec personne."
                : "Pour protéger votre compte, choisissez un mot de passe personnel que vous seul connaissez."}
            </AppText>
          </View>

          <Card style={{ marginTop: SIZES.spaceLG }}>
            {error !== "" && (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <AlertCircle size={18} color={COLORS.danger} />
                <AppText style={{ flex: 1 }} color={COLORS.danger} weight="600">
                  {error}
                </AppText>
              </View>
            )}

            <TextField
              label="Mot de passe reçu de l'école"
              icon={KeyRound}
              value={ancien}
              onChangeText={(t) => {
                setAncien(t);
                setError("");
              }}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              right={eye}
            />
            <TextField
              label="Nouveau mot de passe"
              icon={Lock}
              value={nouveau}
              onChangeText={(t) => {
                setNouveau(t);
                setError("");
              }}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
            />

            <View style={styles.regles}>
              {REGLES.map((r) => {
                const ok = r.test(nouveau);
                return (
                  <View key={r.label} style={styles.regle}>
                    <View style={[styles.dot, ok && styles.dotOk]}>
                      {ok && (
                        <Check size={11} color={COLORS.white} strokeWidth={3} />
                      )}
                    </View>
                    <AppText
                      variant="caption"
                      color={ok ? COLORS.success : COLORS.textSecondary}
                    >
                      {r.label}
                    </AppText>
                  </View>
                );
              })}
            </View>

            <TextField
              label="Confirmer le nouveau mot de passe"
              icon={Lock}
              value={confirmation}
              onChangeText={(t) => {
                setConfirmation(t);
                setError("");
              }}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={submit}
              error={
                confirmation.length > 0 && !identiques
                  ? "Les deux mots de passe ne sont pas identiques."
                  : undefined
              }
            />

            <Button
              title={
                mutation.isPending
                  ? "Enregistrement..."
                  : "Enregistrer et continuer"
              }
              icon={ShieldCheck}
              onPress={submit}
              loading={mutation.isPending}
              style={{ marginTop: SIZES.spaceSM }}
            />
          </Card>

          <Button
            title="Se déconnecter"
            icon={LogOut}
            variant="ghost"
            onPress={() => logout()}
            style={{ marginTop: SIZES.spaceMD }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG },
  info: {
    flexDirection: "row",
    gap: SIZES.spaceSM,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.infoLight,
  },
  error: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceSM,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.dangerLight,
    marginBottom: SIZES.spaceLG,
  },
  regles: { gap: 6, marginTop: -4, marginBottom: SIZES.spaceLG },
  regle: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceSM },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  dotOk: { backgroundColor: COLORS.success, borderColor: COLORS.success },
});
