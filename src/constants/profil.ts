import { Backpack, GraduationCap, LucideIcon, Users } from "lucide-react-native";

import { COLORS } from "./theme";

// Espace choisi à la première ouverture de l'app (gardé sur le téléphone)
export type Profil = "enseignant" | "parent" | "eleve";

export const PROFIL_LIST: Profil[] = ["enseignant", "parent", "eleve"];

export const PROFIL_KEY = "profil";

export const PROFILS: Record<
  Profil,
  {
    label: string;
    titre: string;
    description: string;
    icon: LucideIcon;
    color: string;
  }
> = {
  enseignant: {
    label: "Enseignant",
    titre: "EduQ Enseignant",
    description: "Vos classes, notes et présences au même endroit.",
    icon: GraduationCap,
    color: COLORS.primary,
  },
  parent: {
    label: "Parent",
    titre: "EduQ Parent",
    description: "Suivez les notes, paiements et le dossier de vos enfants.",
    icon: Users,
    color: COLORS.secondary,
  },
  eleve: {
    label: "Élève",
    titre: "EduQ Élève",
    description: "Tes notes, ton emploi du temps et tes enseignants.",
    icon: Backpack,
    color: COLORS.purple,
  },
};

// Rôle renvoyé par l'API (user.role) -> espace de l'application
export const profilOfRole = (role?: string | null): Profil => {
  const r = String(role ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (r === "parent") return "parent";
  if (r === "eleve") return "eleve";
  return "enseignant";
};
