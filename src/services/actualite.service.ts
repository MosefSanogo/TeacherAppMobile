import { api } from "./api";
import { getApiUrl, getEcoleCode } from "./ecole";
import { getToken } from "./token-storage";

// Actualités publiées par l'administration (lecture seule).
// Le serveur ne renvoie que celles destinées à l'utilisateur (tous, ou son
// public : enseignants, parents ou élèves), publiées et non expirées.

export type GenreActualite = "info" | "evenement" | "urgent" | "honneur";

export type Actualite = {
  id: number;
  genre: GenreActualite;
  titre: string;
  contenu: string;
  cible: string;
  epingle: boolean;
  publieLe: string;
  expireLe: string | null;
  auteur: string | null;
  nbRangs?: number; // liste : nombre d'élèves au tableau d'honneur
};

export type EleveHonneur = {
  id: number;
  rang: number;
  nom: string;
  moyenne: number | null;
  idEleve: number | null;
  photo: string | null; // chemin relatif à l'API, chargé avec le token
};

export type ClasseHonneur = { classe: string; eleves: EleveHonneur[] };

export type ActualiteDetail = Actualite & { classes: ClasseHonneur[] };

const getActualites = async (limit = 50, offset = 0): Promise<Actualite[]> => {
  const response = await api.get<Actualite[]>("/actualites", {
    params: { limit, offset },
  });
  return response.data;
};

const getActualite = async (id: number): Promise<ActualiteDetail> => {
  const response = await api.get<ActualiteDetail>(`/actualites/${id}`);
  return response.data;
};

// En-têtes pour charger une photo protégée avec expo-image (hors axios)
const photoHeaders = async (): Promise<Record<string, string>> => {
  const headers: Record<string, string> = {};
  const token = await getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const code = getEcoleCode();
  if (code) headers["X-Ecole"] = code;
  return headers;
};

const photoUrl = (path: string) => `${getApiUrl()}${path}`;

export default {
  getActualites,
  getActualite,
  photoHeaders,
  photoUrl,
};
