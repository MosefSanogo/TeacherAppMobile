import {
  Building2,
  CalendarOff,
  FileText,
  LucideIcon,
  MoreHorizontal,
} from "lucide-react-native";

import { COLORS } from "./theme";

export type DemandeKind = "absence" | "document" | "administrative" | "other";
export type DemandeStatus = "pending" | "approved" | "rejected";

export const DEMANDE_TYPES: {
  value: DemandeKind;
  label: string;
  description: string;
  icon: LucideIcon;
  color: string;
}[] = [
  {
    value: "absence",
    label: "Absence",
    description: "Congé, maladie, empêchement",
    icon: CalendarOff,
    color: COLORS.warning,
  },
  {
    value: "document",
    label: "Document",
    description: "Attestation, certificat…",
    icon: FileText,
    color: COLORS.primary,
  },
  {
    value: "administrative",
    label: "Administrative",
    description: "Dossier, contrat, paie…",
    icon: Building2,
    color: COLORS.purple,
  },
  {
    value: "other",
    label: "Autre",
    description: "Toute autre demande",
    icon: MoreHorizontal,
    color: COLORS.secondary,
  },
];

export const demandeType = (value?: string) =>
  DEMANDE_TYPES.find((t) => t.value === value) ?? DEMANDE_TYPES[3];

export const DEMANDE_STATUS: Record<
  DemandeStatus,
  { label: string; tone: "warning" | "success" | "danger" }
> = {
  pending: { label: "En attente", tone: "warning" },
  approved: { label: "Acceptée", tone: "success" },
  rejected: { label: "Refusée", tone: "danger" },
};

export const demandeStatus = (value?: string) =>
  DEMANDE_STATUS[(value ?? "").toLowerCase() as DemandeStatus] ??
  DEMANDE_STATUS.pending;
