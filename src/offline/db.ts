import * as SQLite from "expo-sqlite";

// =====================================================
// Base SQLite locale du mode hors ligne (enseignants).
//   query_cache : données déjà chargées (classes, élèves, planning...),
//                 pour les consulter sans réseau
//   outbox      : saisies faites hors ligne, envoyées au retour du réseau
// =====================================================

const DB_NAME = "eduq-offline.db";
const VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const migrate = async (db: SQLite.SQLiteDatabase) => {
  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  const current = row?.user_version ?? 0;
  if (current >= VERSION) return;

  if (current < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS query_cache (
        key        TEXT PRIMARY KEY NOT NULL,
        value      TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS outbox (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        owner      TEXT NOT NULL,   -- "<code école>:<id enseignant>"
        type       TEXT NOT NULL,
        payload    TEXT NOT NULL,   -- JSON
        label      TEXT NOT NULL,   -- description lisible
        created_at INTEGER NOT NULL,
        status     TEXT NOT NULL DEFAULT 'pending', -- pending | failed
        attempts   INTEGER NOT NULL DEFAULT 0,
        error      TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_outbox_owner ON outbox (owner, status, id);
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${VERSION}`);
};

export const getDb = (): Promise<SQLite.SQLiteDatabase> => {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync("PRAGMA journal_mode = WAL;");
      await migrate(db);
      return db;
    })().catch((err) => {
      dbPromise = null; // nouvel essai au prochain appel
      throw err;
    });
  }
  return dbPromise;
};
