import { NativeStackNavigationProp } from "@react-navigation/native-stack";
export type NoteForm = {
  noteSur: number;
  matiere: string;
  annee: string;
  classeId: number;
  evalId: string;
  type: "evaluation" | "composition";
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

// Toutes les routes de l'application (pile racine)
export type RootStackParamList = ScolariteStackParamList;
