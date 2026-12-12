import NetInfo from "@react-native-community/netinfo";
import axios, { create, InternalAxiosRequestConfig, isAxiosError } from "axios";
import { getApiUrl, getEcoleCode } from "./ecole";
import {
  getRefreshToken,
  getToken,
  removeRefreshToken,
  setRefreshToken,
  setToken,
} from "./token-storage";

// L'adresse de l'API dépend de l'école choisie (voir services/ecole.ts) :
// elle est relue à chaque requête par l'intercepteur ci-dessous.
export const api = create({
  timeout: 20000,
});

// Appelé quand la session est vraiment terminée (renouvellement refusé).
// L'AuthContext y branche sa fonction de déconnexion.
let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

// Appelé avec le nouveau token après un renouvellement (l'AuthContext
// met à jour la session ; la connexion temps réel repart avec ce token)
let onTokenRefreshed: ((token: string) => void) | null = null;

export const setTokenRefreshedHandler = (
  handler: ((token: string) => void) | null,
) => {
  onTokenRefreshed = handler;
};

const ecoleHeaders = (): Record<string, string> => {
  const code = getEcoleCode();
  return code ? { "X-Ecole": code } : {};
};

// ---------- Renouvellement de la session ----------

let refreshing: Promise<string | null> | null = null;

const doRefresh = async (): Promise<string | null> => {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    // axios "nu" : pas d'intercepteur (évite une boucle sur un 401)
    const { data } = await axios.post(
      `${getApiUrl()}/auth/refresh`,
      { refreshToken },
      { timeout: 20000, headers: ecoleHeaders() },
    );
    await setToken(data.token);
    await setRefreshToken(data.refreshToken);
    onTokenRefreshed?.(data.token);
    return data.token as string;
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      // jeton refusé (expiré, révoqué) : la session est terminée
      await removeRefreshToken().catch(() => {});
      return null;
    }
    // pas de réseau : la session reste, on réessaiera plus tard
    throw error;
  }
};

/**
 * Obtient un nouveau token d'accès avec le jeton de renouvellement.
 * Un seul appel à la fois, même si plusieurs requêtes échouent ensemble
 * (le jeton change à chaque usage : deux appels simultanés le révoqueraient).
 * Renvoie le token, null si la session est terminée, ou lève une erreur
 * réseau si le serveur est injoignable.
 */
export const refreshSession = (): Promise<string | null> => {
  if (!refreshing) {
    refreshing = doRefresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
};

// ---------- Intercepteurs ----------

// AVANT chaque requête HTTP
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

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const offlineError = async () => {
  const netState = await NetInfo.fetch();
  return new Error(
    netState.isConnected === false ? "NETWORK_ERROR" : "SERVER_UNREACHABLE",
  );
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Pas de réponse du serveur : réseau coupé ou serveur injoignable
    if (!error.response) {
      return Promise.reject(await offlineError());
    }

    const config = error.config as RetryConfig | undefined;
    // connexion, renouvellement... : un 401 y veut dire "identifiants invalides"
    const isAuthRequest = String(config?.url ?? "").includes("/auth/");

    // Token d'accès expiré : on le renouvelle puis on rejoue la requête
    // (avec les mêmes en-têtes, dont Idempotency-Key : pas de doublon)
    if (error.response.status === 401 && !isAuthRequest && config) {
      if (!config._retry) {
        config._retry = true;
        try {
          const token = await refreshSession();
          if (token) return api(config);
        } catch {
          return Promise.reject(await offlineError());
        }
      }
      onUnauthorized?.();
    }

    return Promise.reject(error);
  },
);

// =====================================================
// Anti-doublon : chaque saisie porte une clé unique (en-tête
// Idempotency-Key). Si la requête est renvoyée (réseau coupé avant la
// réponse, file hors ligne rejouée), le serveur renvoie la première
// réponse au lieu d'enregistrer deux fois.
// =====================================================

export const newIdempotencyKey = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 8)}`;

export const withIdempotency = (key?: string) =>
  key ? { headers: { "Idempotency-Key": key } } : undefined;
