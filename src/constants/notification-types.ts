import {
  BadgeCheck,
  BarChart3,
  Bell,
  FileText,
  LucideIcon,
  Mail,
  Newspaper,
  Trophy,
  UserX,
  Wallet,
} from "lucide-react-native";

import { COLORS } from "./theme";

// Icône, couleur et titre selon le type de notification
// (liste des notifications et bannière temps réel)
const TYPE_STYLE: Record<
  string,
  { icon: LucideIcon; color: string; title: string }
> = {
  dossier: { icon: BadgeCheck, color: COLORS.success, title: "Dossier" },
  demande: { icon: FileText, color: COLORS.warning, title: "Demande" },
  paiement: { icon: Wallet, color: COLORS.purple, title: "Paiement" },
  message: { icon: Mail, color: COLORS.primary, title: "Nouveau message" },
  note: { icon: BarChart3, color: COLORS.purple, title: "Nouvelle note" },
  notes: { icon: BarChart3, color: COLORS.purple, title: "Nouvelle note" },
  compo: { icon: Trophy, color: COLORS.warning, title: "Note de composition" },
  absence: { icon: UserX, color: COLORS.danger, title: "Absence" },
  actualite: { icon: Newspaper, color: COLORS.info, title: "Actualité" },
};

export const styleFor = (type?: string | null) =>
  TYPE_STYLE[String(type ?? "").toLowerCase()] ?? {
    icon: Bell,
    color: COLORS.info,
    title: "Notification",
  };
