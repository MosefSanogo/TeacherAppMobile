import {
  CalendarDays,
  Info,
  LucideIcon,
  TriangleAlert,
  Trophy,
} from "lucide-react-native";

import { COLORS } from "./theme";

// Présentation de chaque genre d'actualité (champ actualite.genre)
export const GENRE_ACTUALITE: Record<
  string,
  { icon: LucideIcon; color: string; label: string }
> = {
  info: { icon: Info, color: COLORS.info, label: "Information" },
  evenement: { icon: CalendarDays, color: COLORS.purple, label: "Événement" },
  urgent: { icon: TriangleAlert, color: COLORS.danger, label: "Important" },
  honneur: { icon: Trophy, color: COLORS.warning, label: "Tableau d'honneur" },
};

export const genreActualite = (genre?: string | null) =>
  GENRE_ACTUALITE[String(genre ?? "")] ?? GENRE_ACTUALITE.info;

// Couleur de la médaille selon le rang (or, argent, bronze)
export const couleurRang = (rang: number) =>
  rang === 1
    ? "#CA8A04"
    : rang === 2
      ? "#78716C"
      : rang === 3
        ? "#B45309"
        : COLORS.textSecondary;
