import { useNetInfo } from "@react-native-community/netinfo";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CloudOff, CloudUpload } from "lucide-react-native";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AppText, IconBox, PressableScale } from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { removeOutboxItem, retryFailed } from "@/offline/outbox";
import { syncOutbox } from "@/offline/sync";
import { useOutbox } from "@/offline/use-outbox";
import { showToast } from "@/utils/toast";

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

// Carte d'état du mode hors ligne (accueil enseignant) :
// saisies en attente d'envoi, et saisies refusées par le serveur.
// Rien n'est affiché quand tout est envoyé.
export function OfflineSyncStatus() {
  const { owner, pending, failed } = useOutbox();
  const netInfo = useNetInfo();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const offline =
    netInfo.isConnected === false || netInfo.isInternetReachable === false;

  if (!owner || (pending.length === 0 && failed.length === 0)) return null;

  const envoyer = async () => {
    if (offline) {
      showToast(
        "Pas de réseau : l'envoi se fera automatiquement à son retour.",
      );
      return;
    }
    setSyncing(true);
    try {
      const r = await syncOutbox(owner);
      if (r.sent > 0) {
        queryClient.invalidateQueries({ queryKey: ["notes-eval"] });
        queryClient.invalidateQueries({ queryKey: ["notes-compo"] });
        queryClient.invalidateQueries({ queryKey: ["presences"] });
      }
      showToast(
        r.remaining > 0
          ? `${pluriel(r.sent, "saisie")} envoyée(s), ${r.remaining} encore en attente.`
          : `${pluriel(r.sent, "saisie")} envoyée(s).`,
      );
    } finally {
      setSyncing(false);
    }
  };

  const voirRefus = () => {
    const item = failed[0];
    Alert.alert(
      `Saisie refusée (${failed.length > 1 ? `1 sur ${failed.length}` : "1"})`,
      `${item.label}\n\nMotif : ${item.error ?? "inconnu"}`,
      [
        { text: "Fermer", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: () =>
            Alert.alert(
              "Supprimer cette saisie ?",
              "Elle ne sera jamais envoyée. Il faudra la refaire si besoin.",
              [
                { text: "Annuler", style: "cancel" },
                {
                  text: "Supprimer",
                  style: "destructive",
                  onPress: () => removeOutboxItem(item.id),
                },
              ],
            ),
        },
        {
          text: "Réessayer",
          onPress: async () => {
            await retryFailed(owner, item.id);
            envoyer();
          },
        },
      ],
    );
  };

  return (
    <View style={styles.wrap}>
      {pending.length > 0 && (
        <PressableScale
          onPress={envoyer}
          disabled={syncing}
          style={[styles.card, styles.pending]}
          accessibilityRole="button"
          accessibilityLabel={`${pluriel(pending.length, "saisie")} en attente d'envoi`}
        >
          <IconBox
            icon={offline ? CloudOff : CloudUpload}
            color={COLORS.warning}
            size={40}
          />
          <View style={{ flex: 1 }}>
            <AppText weight="700">
              {pluriel(pending.length, "saisie")} en attente d&apos;envoi
            </AppText>
            <AppText variant="caption">
              {syncing
                ? "Envoi en cours..."
                : offline
                  ? "Hors ligne : envoi automatique au retour du réseau"
                  : "Touchez pour envoyer maintenant"}
            </AppText>
          </View>
        </PressableScale>
      )}

      {failed.length > 0 && (
        <PressableScale
          onPress={voirRefus}
          style={[styles.card, styles.failed]}
          accessibilityRole="button"
          accessibilityLabel={`${pluriel(failed.length, "saisie")} refusée par le serveur`}
        >
          <IconBox icon={AlertTriangle} color={COLORS.danger} size={40} />
          <View style={{ flex: 1 }}>
            <AppText weight="700" color={COLORS.danger}>
              {pluriel(failed.length, "saisie")} refusée
              {failed.length > 1 ? "s" : ""}
            </AppText>
            <AppText variant="caption">Touchez pour voir le motif</AppText>
          </View>
        </PressableScale>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SIZES.spaceSM, marginTop: SIZES.spaceLG },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusLG,
    borderWidth: 1,
  },
  pending: { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" },
  failed: { backgroundColor: "#FEF2F2", borderColor: "#FECACA" },
});
