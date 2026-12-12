import { Profil, PROFIL_KEY, profilOfRole } from "@/constants/profil";
import { clearQueryCache, restoreQueryCache } from "@/offline/query-cache";
import { setUnauthorizedHandler } from "@/services/api";
import { unregisterPushNotifications } from "@/services/push";
import { setSessionProfil } from "@/services/session";
import { getToken, removeToken, setToken } from "@/services/token-storage";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { useQueryClient } from "@tanstack/react-query";
import { jwtDecode } from "jwt-decode";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

// 1. Définition des types/interfaces
export interface User {
  id?: string;
  name?: string;
  email?: string;
  role?: string; // "Enseignant" | "Parent"
  [key: string]: any; // Permet d'ajouter d'autres propriétés dynamiques si besoin
}

interface AuthContextType {
  userToken: string | null;
  userInfo: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  // Espace choisi sur ce téléphone (null = pas encore choisi)
  profil: Profil | null;
  setProfil: (profil: Profil) => Promise<void>;
  // Espace du compte connecté (null = pas connecté)
  espace: Profil | null;
  isParent: boolean;
  isEleve: boolean;
  // élève / parent qui doit changer son mot de passe avant d'utiliser l'app
  mustChange: boolean;
  login: (token: string, userData: User) => Promise<void>;
  logout: () => Promise<void>;
}

interface AuthProviderProps {
  children: ReactNode;
}
interface JwtPayload {
  exp: number; // Date d'expiration en secondes (Unix timestamp)
}

const isProfil = (value: unknown): value is Profil =>
  value === "enseignant" || value === "parent" || value === "eleve";

// 2. Création du contexte avec un typage fort (undefined par défaut)
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<User | null>(null);
  const [profil, setProfilState] = useState<Profil | null>(null);
  const queryClient = useQueryClient();

  const setProfil = useCallback(async (value: Profil) => {
    setProfilState(value);
    await AsyncStorage.setItem(PROFIL_KEY, value).catch(() => {});
  }, []);

  // Connexion : on enregistre d'abord le token (SecureStore), car
  // l'intercepteur axios le relit à chaque requête.
  const login = async (token: string, userData: User): Promise<void> => {
    await setToken(token);
    await AsyncStorage.setItem("userInfo", JSON.stringify(userData));
    // l'espace suit le compte réellement connecté
    await setProfil(profilOfRole(userData.role));
    setSessionProfil(profilOfRole(userData.role));
    queryClient.clear();
    await clearQueryCache();
    setUserInfo(userData);
    setUserToken(token);
  };

  // Déconnexion (vide aussi le cache pour ne pas mélanger deux comptes).
  // L'espace choisi est conservé : on revient sur la bonne page de connexion.
  const clearSession = useCallback(async () => {
    setUserToken(null);
    setUserInfo(null);
    setSessionProfil(null);
    queryClient.clear();
    // le cache hors ligne aussi (les saisies non envoyées sont conservées)
    await clearQueryCache();
    await removeToken().catch(() => {});
    await AsyncStorage.removeItem("userInfo").catch(() => {});
  }, [queryClient]);

  // Déconnexion volontaire : on retire d'abord l'appareil des push
  // (requête authentifiée), puis on efface la session.
  const logout = async (): Promise<void> => {
    await unregisterPushNotifications();
    await clearSession();
  };

  // Vérification de la session au démarrage de l'application
  useEffect(() => {
    const restore = async () => {
      try {
        const savedProfil = await AsyncStorage.getItem(PROFIL_KEY);
        if (isProfil(savedProfil)) setProfilState(savedProfil);

        const token = await getToken();
        const data = await AsyncStorage.getItem("userInfo");

        if (token && data) {
          const decoded = jwtDecode<JwtPayload>(token);
          const user: User = JSON.parse(data);
          const expire = decoded.exp < Date.now() / 1000;

          // Mode hors ligne (enseignant) : sans réseau, on garde la session
          // même si le token a expiré, pour consulter et saisir. Au retour
          // du réseau, l'API répond 401 : reconnexion, puis envoi des saisies.
          let garder = !expire;
          if (expire && user.role === "Enseignant") {
            const net = await NetInfo.fetch();
            garder =
              net.isConnected === false || net.isInternetReachable === false;
          }

          if (!garder) {
            await clearSession(); // token expiré
          } else {
            // données consultées lors des sessions précédentes
            await restoreQueryCache(queryClient);
            setSessionProfil(profilOfRole(user.role));
            setUserToken(token);
            setUserInfo(user);
          }
        }
      } catch (e) {
        console.log(`Erreur de restauration de session : ${e}`);
        await clearSession();
      } finally {
        setIsLoading(false);
      }
    };
    restore();
  }, [clearSession]);

  // Token expiré côté serveur (401) : retour à l'écran de connexion
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        login,
        logout,
        isLoading,
        userToken,
        userInfo,
        isAuthenticated: !!userToken,
        profil,
        setProfil,
        espace: userInfo ? profilOfRole(userInfo.role) : null,
        isParent: !!userInfo && profilOfRole(userInfo.role) === "parent",
        isEleve: !!userInfo && profilOfRole(userInfo.role) === "eleve",
        mustChange: !!userInfo?.mustChange,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// 3. Hook personnalisé avec sécurité contre l'utilisation hors Provider
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error(
      "useAuth doit être utilisé à l'intérieur d'un AuthProvider",
    );
  }
  return context;
};
