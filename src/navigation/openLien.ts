import { navigationRef } from "./navigationRef";

// Ouvre l'écran correspondant au champ "lien" d'une notification.
// Formats acceptés (insensibles à la casse) :
//   "message/12", "messages/12", "message:12" -> détail du message 12
//   "messages"                                -> liste des messages
//   "demande", "demandes"                     -> onglet Demandes
//   "paie", "paiement(s)", "salaire"          -> historique de paie
//   "profil", "dossier"                       -> onglet Profil
//   "planning", "emploi"                      -> onglet Planning
// Renvoie false si le lien n'est pas reconnu.
export const openLien = (lien?: string | null): boolean => {
  if (!lien || !navigationRef.isReady()) return false;

  const value = lien.trim().toLowerCase().replace(/^\/+/, "");

  const message = value.match(/^messages?[/:](\d+)/);
  if (message) {
    navigationRef.navigate("MessageDetail", { id: Number(message[1]) });
    return true;
  }

  const tab = (screen: string) => {
    navigationRef.navigate("MainTabs", { screen });
    return true;
  };

  if (value.startsWith("message")) {
    navigationRef.navigate("Messages");
    return true;
  }
  if (value.startsWith("demande")) return tab("Demandes");
  if (/^(paie|paiement|salaire)/.test(value)) {
    navigationRef.navigate("HistoriquePaie");
    return true;
  }
  if (/^(profil|dossier)/.test(value)) return tab("Profile");
  if (/^(planning|emploi)/.test(value)) return tab("Planning");
  if (/^(scolarite|notes|evaluation)/.test(value)) return tab("Scolarite");

  return false;
};
