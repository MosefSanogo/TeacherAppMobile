import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Le token JWT est stocké chiffré (Keychain iOS / Keystore Android).
// SecureStore n'existe pas sur le web : on y garde AsyncStorage.
const KEY = "userToken";
const isWeb = Platform.OS === "web";

export const getToken = async (): Promise<string | null> => {
  if (isWeb) return AsyncStorage.getItem(KEY);

  const token = await SecureStore.getItemAsync(KEY);
  if (token) return token;

  // Migration : anciennes versions de l'app qui stockaient le token en clair
  const legacy = await AsyncStorage.getItem(KEY);
  if (legacy) {
    await SecureStore.setItemAsync(KEY, legacy);
    await AsyncStorage.removeItem(KEY);
  }
  return legacy;
};

export const setToken = async (token: string): Promise<void> => {
  if (isWeb) return AsyncStorage.setItem(KEY, token);
  await SecureStore.setItemAsync(KEY, token);
};

export const removeToken = async (): Promise<void> => {
  if (isWeb) return AsyncStorage.removeItem(KEY);
  await SecureStore.deleteItemAsync(KEY);
  await AsyncStorage.removeItem(KEY); // au cas où il resterait une ancienne copie
};
