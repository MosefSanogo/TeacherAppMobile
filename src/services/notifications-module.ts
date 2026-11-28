import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

type NotificationsModule = typeof import("expo-notifications");

// Expo Go (Android) — ou un build de développement fait AVANT l'ajout
// d'expo-notifications — n'a pas le code natif des notifications : le simple
// import de "expo-notifications" fait alors planter l'app.
// On vérifie donc la présence réelle des modules natifs avant de le charger.
// S'ils manquent, ce module vaut null et les push sont désactivés
// (badges et listes continuent de se rafraîchir toutes les minutes).
const hasNativeModules = () =>
  Platform.OS !== "web" &&
  !!requireOptionalNativeModule("ExpoPushTokenManager") &&
  (Platform.OS !== "android" ||
    !!requireOptionalNativeModule("ExpoTopicSubscriptionModule"));

const loadNotifications = (): NotificationsModule | null => {
  if (!hasNativeModules()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-notifications") as NotificationsModule;
  } catch (e) {
    console.log(`Notifications push indisponibles : ${e}`);
    return null;
  }
};

export const Notifications = loadNotifications();
export const pushSupported = Notifications !== null;
