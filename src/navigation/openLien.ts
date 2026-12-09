import { getSessionProfil, selectEnfantFromOutside } from "@/services/session";
import { navigationRef } from "./navigationRef";

// Ouvre l'écran correspondant au champ "lien" d'une notification.
// Formats acceptés (insensibles à la casse, préfixe web "/Education/" ignoré) :
//   "message/12", "message:12", "messages?m=12" -> détail du message 12
//   "messages"                                  -> liste des messages
//   "notification(s)"                           -> liste des notifications
//   "profil", "dossier"                         -> onglet Profil / Accueil (parent)
//   "actualite/12", "actualite:12"              -> détail de l'actualité 12
//   "actualite(s)", "actu"                      -> onglet Actu (les trois espaces)
// Enseignant :
//   "demande(s)" -> Demandes, "paie|paiement|salaire" -> historique de paie,
//   "planning|emploi" -> Planning, "scolarite|notes|evaluation" -> Scolarité
// Parent :
//   "notes|evaluation|composition|bulletin" -> Notes,
//   "paiement|scolarite|frais" -> Paiements, "enfant/4", "eleve/4" -> dossier,
//   "notes/4" -> notes de l'enfant 4
// Élève :
//   "notes|evaluation|composition|bulletin" -> Notes, "paiement|frais" -> Paiements,
//   "planning|emploi|cours" -> Cours, "enseignant|prof" -> enseignants,
//   "dossier|absence" -> mon dossier, "profil|parent" -> Profil
// Renvoie false si le lien n'est pas reconnu.
export const openLien = (lien?: string | null): boolean => {
  if (!lien || !navigationRef.isReady()) return false;

  const value = lien
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/^\/+/, "")
    .replace(/^education\//, "");

  const message = value.match(/^messages?(?:[/:]|\?m=)(\d+)/);
  if (message) {
    navigationRef.navigate("MessageDetail", { id: Number(message[1]) });
    return true;
  }

  const tab = (screen: string) => {
    navigationRef.navigate("MainTabs", { screen });
    return true;
  };

  const actualite = value.match(/^actu(?:alites?)?(?:[/:]|\?id=)(\d+)/);
  if (actualite) {
    navigationRef.navigate("ActualiteDetail", { id: Number(actualite[1]) });
    return true;
  }
  if (value.startsWith("actu")) return tab("Actualites");

  if (value.startsWith("message")) {
    navigationRef.navigate("Messages");
    return true;
  }
  if (value.startsWith("notification")) {
    navigationRef.navigate("Notifications");
    return true;
  }

  if (getSessionProfil() === "eleve") {
    if (/^(notes?|evaluation|composition|bulletin|resultat)/.test(value))
      return tab("Notes");
    if (/^(paiement|scolarite|frais)/.test(value)) return tab("Paiements");
    if (/^(planning|emploi|cours)/.test(value)) return tab("Planning");
    if (/^(enseignant|prof)/.test(value)) {
      navigationRef.navigate("EleveEnseignants");
      return true;
    }
    if (/^(profil|parent|dossier|absence|eleve)/.test(value))
      return tab("Profile");
    return false;
  }

  if (getSessionProfil() === "parent") {
    const notesEnfant = value.match(/^notes?[/:](\d+)/);
    if (notesEnfant) {
      selectEnfantFromOutside(Number(notesEnfant[1]));
      return tab("Notes");
    }
    const enfant = value.match(/^(?:enfants?|eleves?)[/:?=a-z]*(\d+)/);
    if (enfant) {
      navigationRef.navigate("EnfantDossier", { idE: Number(enfant[1]) });
      return true;
    }
    if (/^(notes?|evaluation|composition|bulletin|resultat)/.test(value))
      return tab("Notes");
    if (/^(paiement|scolarite|frais)/.test(value)) return tab("Paiements");
    if (/^(dossier|enfant|eleve)/.test(value)) return tab("Home");
    if (value.startsWith("profil")) return tab("Profile");
    return false;
  }

  if (value.startsWith("demande")) return tab("Demandes");
  if (/^(paie|paiement|salaire)/.test(value)) {
    navigationRef.navigate("HistoriquePaie");
    return true;
  }
  if (/^(profil|dossier|personnel)/.test(value)) return tab("Profile");
  if (/^(planning|emploi)/.test(value)) return tab("Planning");
  if (/^(scolarite|notes|evaluation)/.test(value)) return tab("Scolarite");

  return false;
};
