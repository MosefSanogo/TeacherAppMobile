import { api } from "./api";
import type {
  DossierEnfant,
  Enfant,
  NotesEnfant,
  PaiementsEnfant,
} from "./parent.service";

// Portail élève : l'élève est toujours celui du token (pas d'id dans l'URL)

export type Enseignant = {
  id: number;
  nom: string;
  prenom: string;
  sexe?: string;
  email?: string | null;
  img?: string | null;
  matieres: string[];
};

export type ParentEleve = {
  id: number;
  nom: string;
  prenom: string;
  sexe?: string;
  tel?: string | null;
  email?: string | null;
};

export type CoursEleve = {
  id: number;
  jour: number; // DAYOFWEEK MySQL : 1 = dimanche, 2 = lundi...
  heure_debut: string;
  heure_fin: string;
  matiere: string;
  enseignant?: string | null;
};

const enc = encodeURIComponent;

const getMoi = async (annee: string): Promise<Enfant> =>
  (await api.get(`/eleve/moi/${enc(annee)}`)).data;

const getDossier = async (annee: string): Promise<DossierEnfant> =>
  (await api.get(`/eleve/dossier/${enc(annee)}`)).data;

const getNotes = async (annee: string): Promise<NotesEnfant> =>
  (await api.get(`/eleve/notes/${enc(annee)}`)).data;

const getPaiements = async (annee: string): Promise<PaiementsEnfant> =>
  (await api.get(`/eleve/paiements/${enc(annee)}`)).data;

const getEnseignants = async (annee: string): Promise<Enseignant[]> =>
  (await api.get(`/eleve/enseignants/${enc(annee)}`)).data;

const getEmploi = async (annee: string): Promise<CoursEleve[]> =>
  (await api.get(`/eleve/emploi/${enc(annee)}`)).data;

const getParents = async (): Promise<ParentEleve[]> =>
  (await api.get(`/eleve/parents`)).data;

export default {
  getMoi,
  getDossier,
  getNotes,
  getPaiements,
  getEnseignants,
  getEmploi,
  getParents,
};
