import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  clearSavedEcole,
  DEFAULT_API_URL,
  Ecole,
  fetchEcoleInfo,
  loadSavedEcole,
  MULTI_ECOLES,
  saveEcole,
  setApiUrl,
} from "@/services/ecole";
import { disconnectRealtime } from "@/services/realtime";

interface EcoleContextType {
  // École reliée à l'app (null = pas encore choisie, mode plusieurs écoles)
  ecole: Ecole | null;
  // true si l'app sert plusieurs écoles (annuaire configuré)
  multi: boolean;
  choisirEcole: (ecole: Ecole) => Promise<void>;
  // À n'appeler que déconnecté : retourne à l'écran du code école
  changerEcole: () => Promise<void>;
}

const EcoleContext = createContext<EcoleContextType | undefined>(undefined);

// Doit entourer l'AuthProvider : l'adresse de l'API est fixée AVANT que la
// session soit restaurée et que le temps réel / les push démarrent.
export const EcoleProvider = ({ children }: { children: ReactNode }) => {
  const [ready, setReady] = useState(false);
  const [ecole, setEcole] = useState<Ecole | null>(null);

  useEffect(() => {
    const init = async () => {
      if (MULTI_ECOLES) {
        const saved = await loadSavedEcole();
        if (saved) {
          setApiUrl(saved.apiUrl);
          setEcole(saved);
        }
        setReady(true);
        return;
      }

      // Une seule école : API fixe. Nom et logo chargés en arrière-plan
      // (l'app fonctionne aussi avec un ancien backend sans /api/ecole).
      setApiUrl(DEFAULT_API_URL);
      const base: Ecole = {
        code: null,
        apiUrl: DEFAULT_API_URL,
        nom: null,
        ville: null,
        logoUrl: null,
      };
      setEcole(base);
      setReady(true);
      fetchEcoleInfo(DEFAULT_API_URL)
        .then((info) => setEcole({ ...base, ...info }))
        .catch(() => {});
    };
    init();
  }, []);

  const choisirEcole = useCallback(async (value: Ecole) => {
    disconnectRealtime();
    setApiUrl(value.apiUrl);
    await saveEcole(value).catch(() => {});
    setEcole(value);
  }, []);

  const changerEcole = useCallback(async () => {
    if (!MULTI_ECOLES) return;
    disconnectRealtime();
    await clearSavedEcole().catch(() => {});
    setEcole(null);
  }, []);

  // Rien n'est affiché tant que l'adresse de l'API n'est pas connue
  if (!ready) return null;

  return (
    <EcoleContext.Provider
      value={{ ecole, multi: MULTI_ECOLES, choisirEcole, changerEcole }}
    >
      {children}
    </EcoleContext.Provider>
  );
};

export const useEcole = (): EcoleContextType => {
  const context = useContext(EcoleContext);
  if (!context) {
    throw new Error("useEcole doit être utilisé à l'intérieur d'un EcoleProvider");
  }
  return context;
};
