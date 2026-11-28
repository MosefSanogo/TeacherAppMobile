import NetInfo from "@react-native-community/netinfo";
import { create } from "axios";
import { getToken } from "./token-storage";

// L'URL de l'API se configure dans .env (EXPO_PUBLIC_API_URL).
// Sur un téléphone, "localhost" désigne le téléphone lui-même :
// utilisez l'adresse IP de la machine qui fait tourner le backend.
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.1.218:5000/api";

export const api = create({
  baseURL: API_URL,
  timeout: 20000,
});

// Appelé quand le serveur répond 401 (token expiré ou invalide).
// L'AuthContext y branche sa fonction de déconnexion.
let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

// Intercepteur : s'exécute automatiquement AVANT chaque requête HTTP
api.interceptors.request.use(
  async (config) => {
    const token = await getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Pas de réponse du serveur : réseau coupé ou serveur injoignable
    if (!error.response) {
      const netState = await NetInfo.fetch();
      if (netState.isConnected === false) {
        return Promise.reject(new Error("NETWORK_ERROR"));
      }
      return Promise.reject(new Error("SERVER_UNREACHABLE"));
    }

    // Session expirée : on déconnecte (sauf pour la tentative de connexion,
    // où un 401 signifie simplement "identifiants invalides")
    const isLoginRequest = String(error.config?.url ?? "").includes(
      "/auth/login",
    );
    if (error.response.status === 401 && !isLoginRequest) {
      onUnauthorized?.();
    }

    return Promise.reject(error);
  },
);
