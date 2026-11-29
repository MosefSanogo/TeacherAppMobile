import { Profil } from "@/constants/profil";

// Espace de l'utilisateur connecté, lisible hors des composants React
// (ex : ouvrir le bon écran quand on touche une notification).
// Mis à jour par l'AuthContext.
let current: Profil | null = null;

export const setSessionProfil = (profil: Profil | null) => {
  current = profil;
};

export const getSessionProfil = () => current;

// Choix de l'enfant affiché (portail parent), branché par l'EnfantProvider.
// Permet à une notification "notes/4" d'ouvrir les notes du bon enfant.
let enfantSelector: ((id: number) => void) | null = null;

export const setEnfantSelector = (fn: ((id: number) => void) | null) => {
  enfantSelector = fn;
};

export const selectEnfantFromOutside = (id: number) => enfantSelector?.(id);
