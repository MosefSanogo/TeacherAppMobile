import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { useAuth } from "@/context/AuthContext";
import { prefetchTeacherData } from "@/offline/prefetch";
import { syncOutbox } from "@/offline/sync";
import { useOfflineOwner } from "@/offline/use-outbox";
import { showToast } from "@/utils/toast";

// Composant sans affichage (espace enseignant) :
// - au retour du réseau et au retour au premier plan, envoie les saisies
//   faites hors ligne puis rafraîchit les écrans concernés ;
// - précharge les données des classes pour pouvoir travailler sans réseau.
export function OfflineSyncBridge() {
  const owner = useOfflineOwner();
  const { userInfo, mustChange } = useAuth();
  const queryClient = useQueryClient();
  const rawId = userInfo?.id;

  useEffect(() => {
    if (!owner || mustChange) return;

    const run = async () => {
      const state = await NetInfo.fetch();
      if (state.isConnected === false || state.isInternetReachable === false)
        return;

      const result = await syncOutbox(owner).catch(() => null);
      if (result && result.sent > 0) {
        queryClient.invalidateQueries({ queryKey: ["notes-eval"] });
        queryClient.invalidateQueries({ queryKey: ["notes-compo"] });
        queryClient.invalidateQueries({ queryKey: ["presences"] });
        showToast(
          `${result.sent} saisie${result.sent > 1 ? "s" : ""} hors ligne envoyée${result.sent > 1 ? "s" : ""}.`,
        );
      }
      if (result && result.failed > 0) {
        showToast(
          `${result.failed} saisie${result.failed > 1 ? "s" : ""} refusée${result.failed > 1 ? "s" : ""} par le serveur : voir l'accueil.`,
        );
      }

      const annee = await AsyncStorage.getItem("anneeScolaire").catch(
        () => null,
      );
      if (rawId && annee) prefetchTeacherData(queryClient, rawId, annee);
    };

    run();

    let wasOffline = false;
    const netSub = NetInfo.addEventListener((state) => {
      const offline =
        state.isConnected === false || state.isInternetReachable === false;
      if (wasOffline && !offline) run();
      wasOffline = offline;
    });
    const appSub = AppState.addEventListener("change", (status) => {
      if (status === "active") run();
    });

    return () => {
      netSub();
      appSub.remove();
    };
  }, [owner, mustChange, rawId, queryClient]);

  return null;
}
