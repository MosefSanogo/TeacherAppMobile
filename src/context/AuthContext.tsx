import { setUnauthorizedHandler } from "@/services/api";
import { unregisterPushNotifications } from "@/services/push";
import { getToken, removeToken, setToken } from "@/services/token-storage";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
  [key: string]: any; // Permet d'ajouter d'autres propriétés dynamiques si besoin
}

interface AuthContextType {
  userToken: string | null;
  userInfo: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (token: string, userData: User) => Promise<void>;
  logout: () => Promise<void>;
}

interface AuthProviderProps {
  children: ReactNode;
}
interface JwtPayload {
  exp: number; // Date d'expiration en secondes (Unix timestamp)
}

// 2. Création du contexte avec un typage fort (undefined par défaut)
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<User | null>(null);
  const queryClient = useQueryClient();

  // Connexion : on enregistre d'abord le token (SecureStore), car
  // l'intercepteur axios le relit à chaque requête.
  const login = async (token: string, userData: User): Promise<void> => {
    await setToken(token);
    await AsyncStorage.setItem("userInfo", JSON.stringify(userData));
    queryClient.clear();
    setUserInfo(userData);
    setUserToken(token);
  };

  // Déconnexion (vide aussi le cache pour ne pas mélanger deux comptes)
  const clearSession = useCallback(async () => {
    setUserToken(null);
    setUserInfo(null);
    queryClient.clear();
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
        const token = await getToken();
        const data = await AsyncStorage.getItem("userInfo");

        if (token && data) {
          const decoded = jwtDecode<JwtPayload>(token);
          if (decoded.exp < Date.now() / 1000) {
            await clearSession(); // token expiré
          } else {
            setUserToken(token);
            setUserInfo(JSON.parse(data));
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
