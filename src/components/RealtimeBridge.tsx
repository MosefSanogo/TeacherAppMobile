import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { LucideIcon, Mail } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, IconBox, PressableScale } from "@/components/ui";
import { styleFor } from "@/constants/notification-types";
import { COLORS, SHADOWS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { SUMMARY_KEY } from "@/hooks/use-notifications-summary";
import { navigationRef } from "@/navigation/navigationRef";
import { openLien } from "@/navigation/openLien";
import { refreshSession } from "@/services/api";
import {
  getSocket,
  RealtimeMessage,
  RealtimeNotification,
} from "@/services/realtime";

type Banner = {
  key: string;
  title: string;
  body: string;
  icon: LucideIcon;
  color: string;
  onPress: () => void;
};

const BANNER_MS = 4500;
const MAX_SEEN = 200;

// Données à rafraîchir selon le type de notification (segments de queryKey)
const DATA_KEYS: Record<string, string[]> = {
  note: ["notes"],
  notes: ["notes"],
  compo: ["notes"],
  absence: ["dossier"],
  paiement: ["paiements", "paie"],
  dossier: ["dossier", "profil"],
  demande: ["demandes"],
  actualite: ["actualites"],
};

// Connexion temps réel, comme une messagerie : dès qu'un message ou une
// notification arrive, les badges et les listes se mettent à jour sans
// recharger, et une bannière s'affiche en haut de l'écran.
// Monté une fois dans le NavigationContainer.
export function RealtimeBridge() {
  const { userToken, userInfo, mustChange } = useAuth();
  // Stable pendant les renouvellements du token (toutes les 30 min) :
  // la connexion n'est recréée qu'à la connexion/déconnexion.
  const session = userToken ? userInfo : null;
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const [banner, setBanner] = useState<Banner | null>(null);
  // un élément peut arriver deux fois (envoi immédiat + tâche périodique)
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!session || mustChange) return;

    const socket = getSocket();
    let firstConnect = true;

    const isNew = (ref: string | null) => {
      if (!ref) return true;
      if (seen.current.has(ref)) return false;
      seen.current.add(ref);
      if (seen.current.size > MAX_SEEN) {
        seen.current.delete(seen.current.values().next().value as string);
      }
      return true;
    };

    const currentRoute = () =>
      navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : null;

    const show = (next: Banner) => {
      setBanner(next);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    };

    const onNotification = (n: RealtimeNotification) => {
      if (!isNew(n.ref)) return;

      queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      const keys = DATA_KEYS[String(n.type ?? "").toLowerCase()];
      if (keys) {
        queryClient.invalidateQueries({
          predicate: (q) => q.queryKey.some((k) => keys.includes(String(k))),
        });
      }

      // déjà sur la liste : elle se met à jour, pas besoin de bannière
      if (currentRoute() === "Notifications") return;

      const { icon, color, title } = styleFor(n.type);
      show({
        key: n.ref ?? `notification:${Date.now()}`,
        title,
        body: n.texte,
        icon,
        color,
        onPress: () => {
          if (!openLien(n.lien) && navigationRef.isReady()) {
            navigationRef.navigate("Notifications");
          }
        },
      });
    };

    const onMessage = (m: RealtimeMessage) => {
      if (!isNew(m.ref)) return;

      queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: ["messages"] });

      if (currentRoute() === "Messages") return;

      show({
        key: m.ref,
        title: "Nouveau message de l'administration",
        body: m.sujet,
        icon: Mail,
        color: COLORS.primary,
        onPress: () => {
          if (navigationRef.isReady()) {
            navigationRef.navigate("MessageDetail", { id: Number(m.id) });
          }
        },
      });
    };

    // Après une coupure, on rattrape ce qui a pu arriver entre-temps
    const onConnect = () => {
      if (firstConnect) {
        firstConnect = false;
        return;
      }
      queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: ["messages"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };

    // Coupé par le serveur (token expiré) : on se reconnecte ; le token
    // est relu, et s'il est refusé onConnectError le renouvelle.
    const onDisconnect = (reason: string) => {
      if (reason === "io server disconnect") socket.connect();
    };

    // Token refusé : on renouvelle la session puis on retente. Socket.IO
    // ne réessaie pas seul après un refus du serveur, donc pas de boucle.
    let refreshing = false;
    const onConnectError = (err: Error) => {
      if (err.message !== "UNAUTHORIZED" || refreshing) return;
      refreshing = true;
      refreshSession()
        .then((token) => {
          if (token) socket.connect();
        })
        .catch(() => {})
        .finally(() => {
          refreshing = false;
        });
    };

    socket.on("notification", onNotification);
    socket.on("message", onMessage);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.connect();

    // Retour au premier plan : le système a pu couper la connexion
    const appState = AppState.addEventListener("change", (status) => {
      if (status === "active" && !socket.connected) socket.connect();
    });

    return () => {
      appState.remove();
      socket.off("notification", onNotification);
      socket.off("message", onMessage);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.disconnect();
    };
  }, [session, mustChange, queryClient]);

  // Masquage automatique
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), BANNER_MS);
    return () => clearTimeout(timer);
  }, [banner]);

  // Le conteneur reste monté pour que l'animation de sortie se joue
  if (!userToken) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: insets.top + 8 }]}
    >
      {banner && (
        <Animated.View
          key={banner.key}
          entering={FadeInUp.springify().damping(18).stiffness(200)}
          exiting={FadeOutUp.duration(200)}
          style={styles.shadow}
        >
          <PressableScale
            onPress={() => {
              setBanner(null);
              banner.onPress();
            }}
            style={styles.banner}
            accessibilityRole="button"
            accessibilityLabel={`${banner.title}. ${banner.body}`}
            accessibilityLiveRegion="polite"
          >
            <IconBox icon={banner.icon} color={banner.color} size={40} solid />
            <View style={{ flex: 1 }}>
              <AppText weight="700" color={COLORS.white} numberOfLines={1}>
                {banner.title}
              </AppText>
              <AppText
                variant="caption"
                color="rgba(255,255,255,0.78)"
                numberOfLines={2}
              >
                {banner.body}
              </AppText>
            </View>
          </PressableScale>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: SIZES.spaceMD,
    right: SIZES.spaceMD,
    zIndex: 200,
    elevation: 200,
  },
  shadow: { borderRadius: SIZES.radiusLG, ...SHADOWS.medium },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusLG,
    backgroundColor: COLORS.ink,
  },
});
