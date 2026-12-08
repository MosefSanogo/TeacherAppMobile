import AsyncStorage from "@react-native-async-storage/async-storage";

// =====================================================
// École (établissement) à laquelle l'application est reliée.
//
// Chaque école a son propre serveur (sa propre API). Deux modes :
//
// - Plusieurs écoles : EXPO_PUBLIC_ANNUAIRE_URL pointe vers un fichier
//   JSON qui associe un code école à l'adresse de son API :
//     { "lycee-moderne": "https://api.lycee-moderne.fr/api",
//       "college-du-centre": "https://api.college-centre.fr/api" }
//   Au premier lancement, l'utilisateur saisit le code de son école.
//   Ajouter une école = ajouter une ligne dans ce fichier, sans republier l'app.
//
// - Une seule école (sans annuaire, ex. en développement) :
//   l'API est EXPO_PUBLIC_API_URL, comme avant.
// =====================================================

export const ANNUAIRE_URL = process.env.EXPO_PUBLIC_ANNUAIRE_URL || null;
export const MULTI_ECOLES = !!ANNUAIRE_URL;

// Sur un téléphone, "localhost" désigne le téléphone lui-même :
// utilisez l'adresse IP de la machine qui fait tourner le backend.
export const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.1.218/api";

const STORAGE_KEY = "ecoleSelection";

export type Ecole = {
  code: string | null; // null en mode une seule école
  apiUrl: string; // ex. https://api.lycee-moderne.fr/api
  nom: string | null;
  ville: string | null;
  logoUrl: string | null;
};

// ---------- Adresse de l'API utilisée par axios et Socket.IO ----------

let currentApiUrl = DEFAULT_API_URL;

export const getApiUrl = () => currentApiUrl;
export const setApiUrl = (url: string) => {
  currentApiUrl = url.replace(/\/+$/, "");
};

// "https://x.fr/api" -> "https://x.fr" (Socket.IO, logo)
export const serverOrigin = (apiUrl: string) => apiUrl.replace(/\/api\/?$/, "");

// ---------- École mémorisée sur le téléphone ----------

export const loadSavedEcole = async (): Promise<Ecole | null> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const ecole = JSON.parse(raw) as Ecole;
    return typeof ecole?.apiUrl === "string" ? ecole : null;
  } catch {
    return null;
  }
};

export const saveEcole = (ecole: Ecole) =>
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ecole));

export const clearSavedEcole = () => AsyncStorage.removeItem(STORAGE_KEY);

// ---------- Recherche d'une école ----------

export class EcoleError extends Error {}

export const normaliserCode = (code: string) =>
  code
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-");

const fetchJson = async (url: string, timeoutMs = 10000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
};

// Code école -> adresse de son API, d'après l'annuaire
export const resoudreCode = async (code: string): Promise<string> => {
  const c = normaliserCode(code);
  if (!c) throw new EcoleError("Saisissez le code de votre école.");

  // En développement : on peut taper directement l'adresse d'une API locale
  if (__DEV__ && /^https?:\/\//i.test(code.trim())) {
    return code.trim().replace(/\/+$/, "");
  }

  if (!ANNUAIRE_URL) throw new EcoleError("Aucun annuaire d'écoles configuré.");

  let annuaire: unknown;
  try {
    annuaire = await fetchJson(ANNUAIRE_URL);
  } catch {
    throw new EcoleError(
      "Impossible de joindre l'annuaire des écoles. Vérifiez votre connexion.",
    );
  }

  const url =
    annuaire && typeof annuaire === "object"
      ? (annuaire as Record<string, unknown>)[c]
      : undefined;
  if (typeof url !== "string") {
    throw new EcoleError(
      "Code école inconnu. Demandez-le à l'administration de votre école.",
    );
  }
  // En production, uniquement des serveurs en HTTPS
  if (!__DEV__ && !url.startsWith("https://")) {
    throw new EcoleError("Adresse de l'école non sécurisée (HTTPS requis).");
  }
  return url.replace(/\/+$/, "");
};

// Informations publiques de l'école (GET /api/ecole), pour confirmer le choix
export const fetchEcoleInfo = async (
  apiUrl: string,
): Promise<Pick<Ecole, "nom" | "ville" | "logoUrl">> => {
  let data: any;
  try {
    data = await fetchJson(`${apiUrl}/ecole`);
  } catch {
    throw new EcoleError(
      "Le serveur de cette école ne répond pas. Réessayez plus tard.",
    );
  }
  return {
    nom: typeof data?.nom === "string" ? data.nom : null,
    ville: typeof data?.ville === "string" ? data.ville : null,
    logoUrl:
      typeof data?.logo === "string" && data.logo.startsWith("/")
        ? `${serverOrigin(apiUrl)}${data.logo}`
        : null,
  };
};
