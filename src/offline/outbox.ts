import { getDb } from "./db";

// =====================================================
// File d'attente des saisies faites hors ligne.
// Chaque élément appartient à un enseignant d'une école (owner) : il n'est
// envoyé qu'avec la session de ce compte, même après une reconnexion.
// =====================================================

export type EvaluationDraft = {
  periode: string;
  classe: string;
  matiere: string;
  titre: string;
  note: number;
  date: string;
  affiche: boolean;
  annee: string;
};

type NoteEleve = { id: number; prenom: string; nom: string; note: number };

type BasePayloads = {
  // notes d'une évaluation existante
  notes: { eleves: NoteEleve[]; idE: number };
  // évaluation créée hors ligne + ses notes (créées dans cet ordre à l'envoi)
  evaluation_notes: { evaluation: EvaluationDraft; eleves: NoteEleve[] };
  compo: {
    eleves: { id: number; note: number }[];
    mat: string;
    annee: string;
    idC: number;
    idE: number;
  };
  absences: {
    absences: { id: number; statut: string }[];
    form: { matiere: string; classe: number; annee: string; date: string };
  };
  update_note: { id: number; note: number };
  update_compo: { id: number; note: number };
};

// Clés anti-doublon (en-tête Idempotency-Key), fixées à la saisie et
// conservées dans la file : un renvoi ne crée jamais de doublon.
// cleNotes : notes d'une évaluation créée hors ligne (2e requête).
export type Idempotence = { cle?: string; cleNotes?: string };

export type OutboxPayloads = {
  [K in keyof BasePayloads]: BasePayloads[K] & Idempotence;
};

export type OutboxType = keyof OutboxPayloads;

export type OutboxItem = {
  id: number;
  owner: string;
  type: OutboxType;
  payload: OutboxPayloads[OutboxType];
  label: string;
  createdAt: number;
  status: "pending" | "failed";
  attempts: number;
  error: string | null;
};

type Row = {
  id: number;
  owner: string;
  type: OutboxType;
  payload: string;
  label: string;
  created_at: number;
  status: "pending" | "failed";
  attempts: number;
  error: string | null;
};

const toItem = (r: Row): OutboxItem => ({
  id: r.id,
  owner: r.owner,
  type: r.type,
  payload: JSON.parse(r.payload),
  label: r.label,
  createdAt: r.created_at,
  status: r.status,
  attempts: r.attempts,
  error: r.error,
});

// ---------- Abonnement (mise à jour de l'interface) ----------

const listeners = new Set<() => void>();

export const subscribeOutbox = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const notify = () => listeners.forEach((l) => l());

// ---------- Lecture / écriture ----------

export const enqueue = async <T extends OutboxType>(
  owner: string,
  type: T,
  payload: OutboxPayloads[T],
  label: string,
) => {
  const db = await getDb();
  await db.runAsync(
    "INSERT INTO outbox (owner, type, payload, label, created_at) VALUES (?, ?, ?, ?, ?)",
    [owner, type, JSON.stringify(payload), label, Date.now()],
  );
  notify();
};

export const listOutbox = async (owner: string): Promise<OutboxItem[]> => {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>(
    "SELECT * FROM outbox WHERE owner = ? ORDER BY id",
    [owner],
  );
  return rows.map(toItem);
};

export const removeOutboxItem = async (id: number) => {
  const db = await getDb();
  await db.runAsync("DELETE FROM outbox WHERE id = ?", [id]);
  notify();
};

// Remplace un élément (ex. évaluation créée : il ne reste que les notes)
export const replaceOutboxItem = async <T extends OutboxType>(
  id: number,
  type: T,
  payload: OutboxPayloads[T],
) => {
  const db = await getDb();
  await db.runAsync("UPDATE outbox SET type = ?, payload = ? WHERE id = ?", [
    type,
    JSON.stringify(payload),
    id,
  ]);
  notify();
};

export const markFailed = async (id: number, error: string) => {
  const db = await getDb();
  await db.runAsync(
    "UPDATE outbox SET status = 'failed', attempts = attempts + 1, error = ? WHERE id = ?",
    [error, id],
  );
  notify();
};

export const markAttempt = async (id: number) => {
  const db = await getDb();
  await db.runAsync("UPDATE outbox SET attempts = attempts + 1 WHERE id = ?", [
    id,
  ]);
};

// Remet en attente les éléments refusés (après correction côté serveur)
export const retryFailed = async (owner: string, id?: number) => {
  const db = await getDb();
  if (id) {
    await db.runAsync(
      "UPDATE outbox SET status = 'pending', error = NULL WHERE id = ? AND owner = ?",
      [id, owner],
    );
  } else {
    await db.runAsync(
      "UPDATE outbox SET status = 'pending', error = NULL WHERE owner = ? AND status = 'failed'",
      [owner],
    );
  }
  notify();
};

export const countPending = async (owner: string) => {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM outbox WHERE owner = ? AND status = 'pending'",
    [owner],
  );
  return row?.n ?? 0;
};
