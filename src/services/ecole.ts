import AsyncStorage from "@react-native-async-storage/async-storage";

// =====================================================
// École (établissement) à laquelle l'application est reliée.
//
// Un seul serveur (EXPO_PUBLIC_API_URL) sert toutes les écoles ; chacune a sa
// propre base. Deux modes :
//
// - Plusieurs écoles (EXPO_PUBLIC_MULTI_ECOLES=true) : au premier lancement,
//   l'utilisateur saisit le code de son école, vérifié par le serveur
//   (GET /api/annuaire/<code>). Le code est ensuite envoyé dans l'en-tête
//   X-Ecole de chaque requête. Les écoles sont créées depuis l'application
//   d'administration, sans republier l'app.
//
// - Une seule école (développement, installation unique) : pas de code,
//   pas d'en-tête, comme avant.
// =====================================================

export const MULTI_ECOLES = process.env.EXPO_PUBLIC_MULTI_ECOLES === "true";

// Sur un téléphone, "localhost" désigne le téléphone lui-même :
// utilisez l'adresse IP de la machine qui fait tourner le backend.
export const DEFAULT_API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "https://api.eduq-app.com/api"
).replace(/\/+$/, "");

const STORAGE_KEY = "ecoleSelection";

export type Ecole = {
  code: string | null; // null en mode une seule école
  apiUrl: string; // ex. https://api.eduq.fr/api
  nom: string | null;
  ville: string | null;
  logoUrl: string | null;
};

// ---------- Adresse de l'API et code école utilisés par axios et Socket.IO ----------

let currentApiUrl = DEFAULT_API_URL;
let currentCode: string | null = null;

export const getApiUrl = () => currentApiUrl;
export const setApiUrl = (url: string) => {
  currentApiUrl = url.replace(/\/+$/, "");
};

// Code envoyé dans l'en-tête X-Ecole (null = mode une seule école)
export const getEcoleCode = () => currentCode;
export const setEcoleCode = (code: string | null) => {
  currentCode = code;
};

// "https://x.fr/api" -> "https://x.fr" (Socket.IO, logo)
export const serverOrigin = (apiUrl: string) => apiUrl.replace(/\/api\/?$/, "");

// ---------- École mémorisée sur le téléphone ----------

export const loadSavedEcole = async (): Promise<Ecole | null> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const ecole = JSON.parse(raw) as Ecole;
    // Une école choisie avec une ancienne version (sans code) est redemandée
    return typeof ecole?.code === "string" && ecole.code ? ecole : null;
  } catch {
    return null;
  }
};

export const saveEcole = (ecole: Ecole) =>
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ecole));

export const clearSavedEcole = () => AsyncStorage.removeItem(STORAGE_KEY);

// ---------- Recherche d'une école ----------

export class EcoleError extends Error {}

// Mêmes caractères que le serveur : lettres, chiffres, "_", "." et "-"
export const normaliserCode = (code: string) =>
  code
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-");

const CODE_VALIDE = /^[a-z0-9_.-]{1,30}$/;

const fetchJson = async (
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 10000,
) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", ...headers },
    });
    // le corps est lu aussi en cas d'erreur : il contient le message du serveur
    const body = await res.json().catch(() => null);
    return {
      status: res.status,
      data: res.ok ? body : null,
      message:
        typeof body?.error?.message === "string" ? body.error.message : null,
    };
  } finally {
    clearTimeout(timer);
  }
};

// Vérifie le code auprès du serveur : { code exact, nom }
export const resoudreCode = async (
  saisie: string,
): Promise<{ code: string; nom: string | null }> => {
  const c = normaliserCode(saisie);
  if (!c) throw new EcoleError("Saisissez le code de votre école.");
  if (!CODE_VALIDE.test(c)) {
    throw new EcoleError(
      "Code école invalide : lettres, chiffres et tirets uniquement.",
    );
  }

  let reponse: { status: number; data: any; message: string | null };
  try {
    reponse = await fetchJson(
      `${DEFAULT_API_URL}/annuaire/${encodeURIComponent(c)}`,
    );
  } catch {
    throw new EcoleError(
      "Impossible de joindre le serveur. Vérifiez votre connexion.",
    );
  }

  if (reponse.status === 404) {
    throw new EcoleError(
      "Code école inconnu. Demandez-le à l'administration de votre école.",
    );
  }
  // Abonnement de l'école terminé depuis plus de 7 jours (même règle que l'administration)
  if (reponse.status === 403) {
    throw new EcoleError(
      reponse.message ??
        "L'abonnement de cette école a expiré. Contactez l'administration de l'école.",
    );
  }
  if (reponse.status === 429) {
    throw new EcoleError("Trop d'essais. Patientez une minute puis réessayez.");
  }
  if (!reponse.data || typeof reponse.data.code !== "string") {
    throw new EcoleError("Le serveur ne répond pas. Réessayez plus tard.");
  }
  return {
    code: reponse.data.code,
    nom: typeof reponse.data.nom === "string" ? reponse.data.nom : null,
  };
};

// Informations publiques de l'école (GET /api/ecole), pour confirmer le choix
export const fetchEcoleInfo = async (
  apiUrl: string,
  code: string | null = null,
): Promise<Pick<Ecole, "nom" | "ville" | "logoUrl">> => {
  let data: any;
  try {
    const reponse = await fetchJson(
      `${apiUrl}/ecole`,
      code ? { "X-Ecole": code } : {},
    );
    if (!reponse.data) {
      throw new EcoleError(
        reponse.status === 403 && reponse.message
          ? reponse.message
          : "Le serveur de cette école ne répond pas. Réessayez plus tard.",
      );
    }
    data = reponse.data;
  } catch (e) {
    if (e instanceof EcoleError) throw e;
    throw new EcoleError(
      "Le serveur de cette école ne répond pas. Réessayez plus tard.",
    );
  }
  return {
    nom: typeof data?.nom === "string" ? data.nom : null,
    ville: typeof data?.ville === "string" ? data.ville : null,
    // l'adresse du logo contient déjà le code de l'école (?ecole=...)
    logoUrl:
      typeof data?.logo === "string" && data.logo.startsWith("/")
        ? `${serverOrigin(apiUrl)}${data.logo}`
        : null,
  };
};
