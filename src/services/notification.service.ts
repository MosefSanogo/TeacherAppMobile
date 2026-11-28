import { api } from "./api";

export type NotificationItem = {
  id: number;
  type: string;
  texte: string;
  lien: string | null;
  lu: number | boolean;
  created_at: string;
};

export type NotificationSummary = {
  notifications: number; // notifications non lues
  messages: number; // messages non lus
};

const getNotifications = async (
  limit = 50,
  offset = 0,
): Promise<NotificationItem[]> => {
  const response = await api.get<NotificationItem[]>("/notifications", {
    params: { limit, offset },
  });
  return response.data;
};

const getSummary = async (): Promise<NotificationSummary> => {
  const response = await api.get<NotificationSummary>("/notifications/summary");
  return response.data;
};

const markAsRead = async (id: number) => {
  const response = await api.patch(`/notifications/${id}/read`);
  return response.data;
};

const markAllAsRead = async () => {
  const response = await api.patch("/notifications/read-all");
  return response.data;
};

const savePushToken = async (token: string, platform: "ios" | "android") => {
  const response = await api.post("/notifications/push-token", {
    token,
    platform,
  });
  return response.data;
};

const deletePushToken = async (token: string) => {
  const response = await api.delete("/notifications/push-token", {
    data: { token },
  });
  return response.data;
};

export default {
  getNotifications,
  getSummary,
  markAsRead,
  markAllAsRead,
  savePushToken,
  deletePushToken,
};
