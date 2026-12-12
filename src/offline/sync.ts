import NetInfo from "@react-native-community/netinfo";
import { isAxiosError } from "axios";

import evaluationService from "@/services/evaluation.service";
import noteService from "@/services/note.service";
import otherService from "@/services/other.service";
import { getErrorMessage } from "@/utils/handleApiError";

import {
  enqueue,
  listOutbox,
  markAttempt,
  markFailed,
  OutboxItem,
  OutboxPayloads,
  OutboxType,
  removeOutboxItem,
  replaceOutboxItem,
} from "./outbox";

// Propriétaire des saisies : un enseignant d'une école
export const ownerOf = (
  userId: number | string | undefined | null,
  ecoleCode: string | null | undefined,
) => (userId ? `${ecoleCode ?? "-"}:${userId}` : null);

// Pas de réponse du serveur : réseau coupé, serveur injoignable, délai dépassé
export const isOfflineError = (error: unknown) => {
  if (isAxiosError(error)) return !error.response;
  return (
    error instanceof Error &&
    ["NETWORK_ERROR", "SERVER_UNREACHABLE"].includes(error.message)
  );
};

const statusOf = (error: unknown) =>
  isAxiosError(error) ? (error.response?.status ?? 0) : 0;

export const isOnline = async () => {
  const state = await NetInfo.fetch();
  return state.isConnected !== false && state.isInternetReachable !== false;
};

// ---------- Envoi d'une saisie ----------

const send = async <T extends OutboxType>(
  type: T,
  payload: OutboxPayloads[T],
  // évaluation créée hors ligne : élément de la file à mettre à jour
  itemId?: number,
) => {
  switch (type) {
    case "notes":
      return noteService.create(payload);
    case "compo":
      return noteService.createComp(payload);
    case "evaluation_notes": {
      const p = payload as OutboxPayloads["evaluation_notes"];
      const created = await evaluationService.register(p.evaluation);
      const notes = { eleves: p.eleves, idE: Number(created.id) };
      // l'évaluation existe désormais : si l'envoi des notes échoue, on ne
      // la recréera pas au prochain essai
      if (itemId) await replaceOutboxItem(itemId, "notes", notes);
      return noteService.create(notes);
    }
    case "absences": {
      const p = payload as OutboxPayloads["absences"];
      return otherService.createPresence(p.absences, p.form);
    }
    case "update_note": {
      const p = payload as OutboxPayloads["update_note"];
      return noteService.updateNote(p.id, p.note);
    }
    case "update_compo": {
      const p = payload as OutboxPayloads["update_compo"];
      return noteService.updateCompo(p.id, p.note);
    }
  }
};

/**
 * Envoie tout de suite si possible, sinon met la saisie en file d'attente.
 * Renvoie "sent" ou "queued". Une erreur du serveur (données refusées)
 * est relancée : l'écran l'affiche comme avant.
 */
export const submitOrQueue = async <T extends OutboxType>(
  owner: string | null,
  type: T,
  payload: OutboxPayloads[T],
  label: string,
): Promise<"sent" | "queued"> => {
  if (owner && !(await isOnline())) {
    await enqueue(owner, type, payload, label);
    return "queued";
  }
  try {
    await send(type, payload);
    return "sent";
  } catch (error) {
    if (owner && isOfflineError(error)) {
      await enqueue(owner, type, payload, label);
      return "queued";
    }
    throw error;
  }
};

// ---------- Synchronisation de la file ----------

export type SyncResult = { sent: number; failed: number; remaining: number };

let running: Promise<SyncResult> | null = null;

const syncOnce = async (owner: string): Promise<SyncResult> => {
  const items = (await listOutbox(owner)).filter((i) => i.status === "pending");
  let sent = 0;
  let failed = 0;

  for (const item of items as OutboxItem[]) {
    try {
      await send(item.type, item.payload as never, item.id);
      await removeOutboxItem(item.id);
      sent += 1;
    } catch (error) {
      const status = statusOf(error);
      // réseau coupé, session expirée (401 : reconnexion puis reprise),
      // serveur en difficulté ou trop de requêtes : on réessaiera plus tard
      if (
        isOfflineError(error) ||
        status === 401 ||
        status === 429 ||
        status >= 500
      ) {
        await markAttempt(item.id);
        break;
      }
      // données refusées (400, 403, 404, 409...) : visible par l'enseignant
      await markFailed(item.id, getErrorMessage(error));
      failed += 1;
    }
  }

  const remaining = (await listOutbox(owner)).filter(
    (i) => i.status === "pending",
  ).length;
  return { sent, failed, remaining };
};

// Un seul envoi à la fois (réseau qui revient + retour au premier plan)
export const syncOutbox = (owner: string): Promise<SyncResult> => {
  if (!running) {
    running = syncOnce(owner).finally(() => {
      running = null;
    });
  }
  return running;
};

export const isSyncing = () => running !== null;
