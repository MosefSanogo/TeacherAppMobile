import {
  AsyncStorage,
  experimental_createQueryPersister,
} from "@tanstack/query-persist-client-core";
import type { QueryClient } from "@tanstack/react-query";

import { getDb } from "./db";

// =====================================================
// Cache des requêtes (TanStack Query) enregistré dans SQLite.
// Chaque requête réussie est sauvegardée ; au démarrage, tout est rechargé
// en mémoire : les écrans s'affichent même sans réseau.
// =====================================================

const MAX_AGE = 1000 * 60 * 60 * 24 * 30; // 30 jours

const storage: AsyncStorage<string> = {
  getItem: async (key) => {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM query_cache WHERE key = ?",
      [key],
    );
    return row?.value ?? null;
  },
  setItem: async (key, value) => {
    const db = await getDb();
    await db.runAsync(
      "INSERT OR REPLACE INTO query_cache (key, value, updated_at) VALUES (?, ?, ?)",
      [key, value, Date.now()],
    );
  },
  removeItem: async (key) => {
    const db = await getDb();
    await db.runAsync("DELETE FROM query_cache WHERE key = ?", [key]);
  },
  entries: async () => {
    const db = await getDb();
    const rows = await db.getAllAsync<{ key: string; value: string }>(
      "SELECT key, value FROM query_cache",
    );
    return rows.map((r) => [r.key, r.value] as [string, string]);
  },
};

export const queryPersister = experimental_createQueryPersister<string>({
  storage,
  maxAge: MAX_AGE,
  prefix: "q",
  // changer cette valeur efface les caches incompatibles (format des données)
  buster: "v1",
  // messages et notifications : toujours à jour grâce au temps réel
  filters: {
    predicate: (query) =>
      ![
        "messages",
        "message",
        "notifications",
        "notifications-summary",
      ].includes(String(query.queryKey[0])),
  },
});

// Recharge en mémoire tout ce qui a été enregistré (démarrage de l'app)
export const restoreQueryCache = async (queryClient: QueryClient) => {
  try {
    await queryPersister.restoreQueries(queryClient);
    queryPersister.persisterGc().catch(() => {});
  } catch (e) {
    console.log(`Cache hors ligne indisponible : ${e}`);
  }
};

// Déconnexion : rien ne doit rester pour le compte suivant
export const clearQueryCache = async () => {
  try {
    const db = await getDb();
    await db.runAsync("DELETE FROM query_cache");
  } catch {
    // pas bloquant
  }
};
