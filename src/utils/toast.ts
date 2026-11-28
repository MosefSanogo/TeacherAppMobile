import { Alert, Platform, ToastAndroid } from "react-native";

// ToastAndroid n'existe que sur Android : sur iOS on affiche une alerte.
export const showToast = (message: string) => {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert("", message);
  }
};
