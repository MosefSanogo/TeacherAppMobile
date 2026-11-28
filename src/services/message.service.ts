import { api } from "./api";

// Messages envoyés par l'administration (lecture seule pour l'enseignant)
export type MessageItem = {
  id: number;
  expediteur: string | null;
  sujet: string;
  apercu?: string;
  corps?: string;
  cible: string | null;
  created_at: string;
  lu: number | boolean;
  lu_at: string | null;
};

const getMessages = async (limit = 30, offset = 0): Promise<MessageItem[]> => {
  const response = await api.get<MessageItem[]>("/messages", {
    params: { limit, offset },
  });
  return response.data;
};

// Ouvrir un message le marque comme lu côté serveur
const getMessage = async (id: number): Promise<MessageItem> => {
  const response = await api.get<MessageItem>(`/messages/${id}`);
  return response.data;
};

export default {
  getMessages,
  getMessage,
};
