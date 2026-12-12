import type { EvaluationDraft } from "@/offline/outbox";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
export type NoteForm = {
  noteSur: number;
  matiere: string;
  annee: string;
  classeId: number;
  evalId: string;
  type: "evaluation" | "composition";
  // évaluation créée hors ligne (pas encore sur le serveur) : elle sera
  // créée avec ses notes à l'envoi. evalId vaut alors "".
  draft?: EvaluationDraft;
  // clé anti-doublon déjà utilisée pour tenter de créer l'évaluation : si
  // le serveur l'a créée malgré la coupure, elle ne le sera pas deux fois
  draftCle?: string;
};
export type ClasseType = {
  id: number;
  nom: string; // nom de la classe
  matiere: string; // matière enseignée par le prof dans cette classe
};
export type ScolariteStackParamList = {
  MainTabs: { screen?: string };
  Evaluations: undefined;
  Compositions: undefined;
  Classes: { classe: ClasseType };
  Presences: undefined;
  SaisieNote: { noteForm: NoteForm };
  Resultats: undefined;
  ResultatEleve: {
    resultatEleve: {
      idEleve: number;
      nom: string;
      prenom: string;
      idC: number;
      annee: string;
      matieresProf: string[]; // matières enseignées par le prof dans cette classe
    };
  };
  HistoriquePaie: undefined;
  Messages: undefined;
  MessageDetail: { id: number };
  ActualiteDetail: { id: number }; // les trois espaces
  Notifications: undefined;
  NouvelleDemande: undefined;
  StudentProfil: {
    studentProfil: {
      idEleve: number;
      mat: string; // nom de la matière (comme enregistré dans createPresence)
      idC: number; // id de la classe
      annee: string;
    };
  };
};
export type ScolariteStackNavigationProp =
  NativeStackNavigationProp<ScolariteStackParamList>;

// Routes du portail parent (en plus de MainTabs, Messages, MessageDetail
// et Notifications, partagées avec l'espace enseignant)
export type ParentStackParamList = {
  EnfantDossier: { idE: number }; // aussi "Mon dossier" de l'élève
};

// Routes du portail élève
export type EleveStackParamList = {
  EleveEnseignants: undefined;
};

// Écrans avant connexion
export type AuthStackParamList = {
  Ecole: undefined; // code de l'école (mode plusieurs écoles)
  Welcome: undefined;
  login: undefined;
  ChangePassword: undefined; // 1re connexion élève / parent
};

// Toutes les routes de l'application (pile racine)
// MainTabs : onglets enseignant (Home, Planning, Scolarite, Demandes, Profile)
//            ou parent (Home, Notes, Paiements, Profile)
//            ou élève (Home, Notes, Planning, Paiements, Profile)
export type RootStackParamList = ScolariteStackParamList &
  ParentStackParamList &
  EleveStackParamList &
  AuthStackParamList;
