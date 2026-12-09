import NetInfo from "@react-native-community/netinfo";
import { create } from "axios";
import { getApiUrl, getEcoleCode } from "./ecole";
import { getToken } from "./token-storage";

// L'adresse de l'API dépend de l'école choisie (voir services/ecole.ts) :
// elle est relue à chaque requête par l'intercepteur ci-dessous.
export const api = create({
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
    config.baseURL = getApiUrl();

    // Mode plusieurs écoles : le serveur choisit la base de l'école
    const code = getEcoleCode();
    if (code) {
      config.headers["X-Ecole"] = code;
    }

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
