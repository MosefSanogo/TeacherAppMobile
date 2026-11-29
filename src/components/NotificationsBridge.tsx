import { useQueryClient } from "@tanstack/react-query";
import type { NotificationResponse } from "expo-notifications";
import { useEffect } from "react";

import { useAuth } from "@/context/AuthContext";
import { SUMMARY_KEY } from "@/hooks/use-notifications-summary";
import { navigationRef } from "@/navigation/navigationRef";
import { openLien } from "@/navigation/openLien";
import { Notifications } from "@/services/notifications-module";
import { registerForPushNotifications } from "@/services/push";

type PushData = {
  type?: "message" | "notification";
  id?: number;
  lien?: string | null;
};

// Ouvre l'écran lié à une notification touchée par l'utilisateur
const handleResponse = (response: NotificationResponse) => {
  const data = (response.notification.request.content.data ?? {}) as PushData;
  if (!navigationRef.isReady()) return;

  if (data.type === "message" && data.id) {
    navigationRef.navigate("MessageDetail", { id: Number(data.id) });
    return;
  }
  if (!openLien(data.lien)) {
    navigationRef.navigate("Notifications");
  }
};

// Composant sans affichage, monté une fois dans l'app :
// - enregistre l'appareil pour les push après la connexion ;
// - rafraîchit badges et listes quand une notification arrive ;
// - ouvre le bon écran quand on touche une notification.
// Sans module de notifications (Expo Go Android, web), il ne fait rien.
export function NotificationsBridge() {
  return Notifications ? <PushBridge notifications={Notifications} /> : null;
}

function PushBridge({
  notifications,
}: {
  notifications: NonNullable<typeof Notifications>;
}) {
  const { userToken, mustChange } = useAuth();
  const queryClient = useQueryClient();
  const lastResponse = notifications.useLastNotificationResponse();

  useEffect(() => {
    if (userToken && !mustChange) registerForPushNotifications();
  }, [userToken, mustChange]);

  useEffect(() => {
    const received = notifications.addNotificationReceivedListener(() => {
      queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: ["messages"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    });
    return () => received.remove();
  }, [notifications, queryClient]);

  // Couvre aussi l'app lancée en touchant une notification
  useEffect(() => {
    if (!lastResponse || !userToken) return;
    handleResponse(lastResponse);
    notifications.clearLastNotificationResponseAsync().catch(() => {});
  }, [notifications, lastResponse, userToken]);

  return null;
}
