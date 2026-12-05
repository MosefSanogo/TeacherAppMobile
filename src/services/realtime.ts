import { io, Socket } from "socket.io-client";

import { API_URL } from "./api";
import { getToken } from "./token-storage";

// =====================================================
// Connexion temps réel au backend (Socket.IO, WebSocket uniquement).
// Le serveur envoie :
//   "notification" { ref, id, type, texte, lien }
//   "message"      { ref, id, sujet }
// Le serveur est le même que l'API, sans le suffixe "/api".
// =====================================================

export type RealtimeNotification = {
  ref: string | null;
  id: number | null;
  type: string;
  texte: string;
  lien: string | null;
};

export type RealtimeMessage = {
  ref: string;
  id: number;
  sujet: string;
};

export const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

let socket: Socket | null = null;

// Une seule connexion pour toute l'app. Le token est relu à chaque
// (re)connexion : un nouveau token (changement de mot de passe) est pris
// en compte sans rien faire de plus.
export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      path: "/socket.io",
      transports: ["websocket"],
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      auth: (cb) => {
        getToken()
          .then((token) => cb({ token }))
          .catch(() => cb({}));
      },
    });
  }
  return socket;
};

export const isRealtimeConnected = () => socket?.connected ?? false;

export const disconnectRealtime = () => {
  socket?.disconnect();
};
