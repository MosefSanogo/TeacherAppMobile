import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { Profil } from "@/constants/profil";
import { useAuth } from "@/context/AuthContext";
import eleveService from "@/services/eleve.service";
import parentService, {
  DossierEnfant,
  Enfant,
  NotesEnfant,
  PaiementsEnfant,
} from "@/services/parent.service";
import { setEnfantSelector } from "@/services/session";

// Élève(s) suivi(s) par le compte connecté :
//   parent -> ses enfants (un seul affiché à la fois dans Notes / Paiements)
//   élève  -> lui-même
// Les écrans Notes, Paiements et Dossier sont communs aux deux espaces :
// `api` appelle les bonnes routes selon le rôle.
type ScolariteApi = {
  getNotes: (idE: number, annee: string) => Promise<NotesEnfant>;
  getPaiements: (idE: number, annee: string) => Promise<PaiementsEnfant>;
  getDossier: (idE: number, annee: string) => Promise<DossierEnfant>;
};

type EnfantContextType = {
  enfants: Enfant[];
  enfant: Enfant | null;
  selectEnfant: (id: number) => void;
  annee: string;
  query: ReturnType<typeof useEnfantsQuery>;
  api: ScolariteApi;
  // préfixe des clés de cache (["parent", ...] ou ["eleve", ...])
  scope: Profil;
};

const PARENT_API: ScolariteApi = {
  getNotes: parentService.getNotes,
  getPaiements: parentService.getPaiements,
  getDossier: parentService.getDossier,
};

// l'élève n'envoie jamais d'identifiant : le backend prend celui du token
const ELEVE_API: ScolariteApi = {
  getNotes: (_idE, annee) => eleveService.getNotes(annee),
  getPaiements: (_idE, annee) => eleveService.getPaiements(annee),
  getDossier: (_idE, annee) => eleveService.getDossier(annee),
};

const EnfantContext = createContext<EnfantContextType | undefined>(undefined);

const useEnfantsQuery = (annee: string, espace: Profil | null) =>
  useQuery({
    queryKey: [espace, "enfants", annee],
    queryFn: async (): Promise<Enfant[]> =>
      espace === "eleve"
        ? [await eleveService.getMoi(annee)]
        : parentService.getEnfants(annee),
    enabled: (espace === "parent" || espace === "eleve") && !!annee,
  });

export function EnfantProvider({ children }: { children: ReactNode }) {
  const { espace, userToken, userInfo, mustChange } = useAuth();
  // Le token change à chaque renouvellement (30 min) : on se cale sur
  // l'objet utilisateur, recréé seulement à la connexion.
  const session = userToken ? userInfo : null;
  // Année et enfant choisi sont liés à la session : une nouvelle connexion
  // repart de zéro sans avoir à les réinitialiser.
  const [stored, setStored] = useState<{
    session: object;
    annee: string;
  } | null>(null);
  const [selected, setSelected] = useState<{
    session: object;
    id: number;
  } | null>(null);

  // Année saisie à la connexion (relue à chaque nouvelle session)
  useEffect(() => {
    if (!session) return;
    let active = true;
    AsyncStorage.getItem("anneeScolaire")
      .then((value) => {
        if (active) setStored({ session, annee: value ?? "" });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [session]);

  const annee = stored && stored.session === session ? stored.annee : "";
  const selectedId =
    selected && selected.session === session ? selected.id : null;

  const selectEnfant = useCallback(
    (id: number) => {
      if (session) setSelected({ session, id });
    },
    [session],
  );

  // pour les notifications touchées ("notes/4")
  useEffect(() => {
    setEnfantSelector(selectEnfant);
    return () => setEnfantSelector(null);
  }, [selectEnfant]);

  const query = useEnfantsQuery(
    annee,
    userToken && !mustChange ? espace : null,
  );

  const enfants = useMemo(() => query.data ?? [], [query.data]);
  // par défaut : le premier enfant
  const enfant = enfants.find((e) => e.id === selectedId) ?? enfants[0] ?? null;

  const scope: Profil = espace === "eleve" ? "eleve" : "parent";
  const api = scope === "eleve" ? ELEVE_API : PARENT_API;

  return (
    <EnfantContext.Provider
      value={{ enfants, enfant, selectEnfant, annee, query, api, scope }}
    >
      {children}
    </EnfantContext.Provider>
  );
}

export const useEnfants = () => {
  const context = useContext(EnfantContext);
  if (!context) {
    throw new Error("useEnfants doit être utilisé dans un EnfantProvider");
  }
  return context;
};

// Hook pour un écran propre à l'élève : l'élève connecté et l'année
export const useMoi = () => {
  const { enfant, annee, query } = useEnfants();
  return { moi: enfant, annee, query };
};
