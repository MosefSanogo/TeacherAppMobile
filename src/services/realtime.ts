import { io, Socket } from "socket.io-client";

import { getApiUrl, serverOrigin } from "./ecole";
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

let socket: Socket | null = null;
let socketUrl: string | null = null;

// Une seule connexion pour toute l'app. Le token est relu à chaque
// (re)connexion : un nouveau token (changement de mot de passe) est pris
// en compte sans rien faire de plus.
// Si l'école (donc le serveur) a changé, l'ancienne connexion est fermée.
export const getSocket = (): Socket => {
  const url = serverOrigin(getApiUrl());
  if (socket && socketUrl !== url) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  if (!socket) {
    socketUrl = url;
    socket = io(url, {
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
