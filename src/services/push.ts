import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { COLORS } from "@/constants/theme";
import notificationService from "./notification.service";
import { Notifications } from "./notifications-module";
import { isRealtimeConnected } from "./realtime";

// Token Expo de cet appareil, gardé pour le retirer à la déconnexion
const PUSH_TOKEN_KEY = "pushToken";

// Affichage des notifications reçues pendant que l'app est ouverte.
// Connexion temps réel active : la bannière de l'app s'est déjà affichée,
// on ne double pas avec celle du système.
Notifications?.setNotificationHandler({
  handleNotification: async () => {
    const live = isRealtimeConnected();
    return {
      shouldShowBanner: !live,
      shouldShowList: true,
      shouldPlaySound: !live,
      shouldSetBadge: true,
    };
  },
});

// Demande l'autorisation, récupère le token Expo et l'envoie au backend.
// Ne lève jamais d'erreur : sans push, l'app fonctionne quand même
// (badges et listes se mettent à jour en arrière-plan).
export const registerForPushNotifications = async (): Promise<
  string | null
> => {
  // Web, ou Expo Go sur Android : pas de push (il faut un build de développement)
  if (!Notifications) return null;

  try {
    // Android 13+ : le canal doit exister AVANT de demander le token,
    // sinon la demande d'autorisation ne s'affiche pas
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Notifications EduQ",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: COLORS.primary,
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== "granted") {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== "granted") return null;

    const projectId =
      Constants.easConfig?.projectId ??
      Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) return null;

    const token = (await Notifications.getExpoPushTokenAsync({ projectId }))
      .data;

    await notificationService.savePushToken(
      token,
      Platform.OS === "ios" ? "ios" : "android",
    );
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    return token;
  } catch (e) {
    console.log(`Notifications push indisponibles : ${e}`);
    return null;
  }
};

// À appeler AVANT d'effacer le token de session (la requête doit être authentifiée)
export const unregisterPushNotifications = async () => {
  try {
    const token = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
    if (token) {
      await notificationService.deletePushToken(token);
    }
  } catch {
    // pas bloquant : le backend nettoie les tokens invalides
  } finally {
    await AsyncStorage.removeItem(PUSH_TOKEN_KEY).catch(() => {});
    await Notifications?.setBadgeCountAsync(0).catch(() => false);
  }
};
