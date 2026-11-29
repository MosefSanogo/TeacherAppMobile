import { api } from "./api";

export type Enfant = {
  id: number; // admission.id
  nom: string;
  prenom: string;
  sexe?: string;
  dob?: string;
  img?: string | null; // base64
  matricule?: string | null;
  idC?: number | null;
  classe?: string | null;
  niveau?: string | null;
  statut?: string | null; // Externe / Interne
};

export type NoteEvaluation = {
  id: number;
  matiere: string;
  note: number;
  bareme: number;
  lib: string;
  date: string;
  periode: string;
};

export type NoteComposition = {
  id: number;
  matiere: string;
  note: number;
  lib: string;
  periode: string;
};

export type Moyenne = { id: number; periode: string; moyenne: number; idC: number };

export type NotesEnfant = {
  evaluations: NoteEvaluation[];
  compositions: NoteComposition[];
  moyennes: Moyenne[];
};

export type PaiementScolarite = {
  id: number;
  type: string;
  mois: string;
  date: string;
  heure: string;
  montant: number;
  annee: string;
  classe?: string | null;
};

export type PaiementsEnfant = {
  paiements: PaiementScolarite[];
  classe: { id: number; nom: string; frais: number } | null;
};

export type DossierEnfant = {
  eleve: {
    id: number;
    nom: string;
    prenom: string;
    sexe: string;
    dob: string;
    pob: string;
    img: string | null;
    date: string; // année d'admission
    statut: string; // Passant / Doublant
  };
  matricule: string | null;
  inscriptions: {
    id: number;
    annee: string;
    statut: string;
    idC: number;
    classe: string | null;
    niveau: string | null;
  }[];
  absences: { id: number; matiere: string; type: string; date: string }[];
};

const enc = encodeURIComponent;

const getEnfants = async (annee: string): Promise<Enfant[]> =>
  (await api.get(`/parent/enfants/${enc(annee)}`)).data;

const getDossier = async (idE: number, annee: string): Promise<DossierEnfant> =>
  (await api.get(`/parent/enfants/${idE}/dossier/${enc(annee)}`)).data;

const getNotes = async (idE: number, annee: string): Promise<NotesEnfant> =>
  (await api.get(`/parent/enfants/${idE}/notes/${enc(annee)}`)).data;

const getPaiements = async (idE: number, annee: string): Promise<PaiementsEnfant> =>
  (await api.get(`/parent/enfants/${idE}/paiements/${enc(annee)}`)).data;

export default { getEnfants, getDossier, getNotes, getPaiements };
