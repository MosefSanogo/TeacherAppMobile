import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/context/AuthContext";
import notificationService from "@/services/notification.service";

export const SUMMARY_KEY = ["notifications-summary"] as const;

// Nombre de messages et notifications non lus (badges).
// Rafraîchi toutes les minutes et à chaque retour au premier plan.
export const useNotificationsSummary = () => {
  const { userToken, mustChange } = useAuth();

  const { data } = useQuery({
    queryKey: SUMMARY_KEY,
    queryFn: () => notificationService.getSummary(),
    // bloqué par l'API tant que le mot de passe n'est pas changé
    enabled: !!userToken && !mustChange,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    retry: false,
  });

  return {
    messages: data?.messages ?? 0,
    notifications: data?.notifications ?? 0,
  };
};
