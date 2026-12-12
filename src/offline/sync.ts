import NetInfo from "@react-native-community/netinfo";
import { isAxiosError } from "axios";

import { newIdempotencyKey } from "@/services/api";
import evaluationService from "@/services/evaluation.service";
import noteService from "@/services/note.service";
import otherService from "@/services/other.service";
import { getErrorMessage } from "@/utils/handleApiError";

import {
  enqueue,
  Idempotence,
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

const isEnCours = (error: unknown) =>
  isAxiosError(error) &&
  error.response?.status === 409 &&
  error.response.data?.error?.status === "EN_COURS";

export const isOnline = async () => {
  const state = await NetInfo.fetch();
  return state.isConnected !== false && state.isInternetReachable !== false;
};

// ---------- Envoi d'une saisie ----------

// Les clés voyagent dans l'en-tête, pas dans le corps de la requête
const corps = <P extends Idempotence>(payload: P) => {
  const { cle: _cle, cleNotes: _cleNotes, ...body } = payload;
  return body;
};

// Saisies mises en file avant l'ajout des clés : on leur en donne une
const avecCles = <T extends OutboxType>(
  type: T,
  payload: OutboxPayloads[T],
): OutboxPayloads[T] => ({
  ...payload,
  cle: payload.cle ?? newIdempotencyKey(),
  cleNotes:
    type === "evaluation_notes"
      ? (payload.cleNotes ?? newIdempotencyKey())
      : undefined,
});

const send = async <T extends OutboxType>(
  type: T,
  payload: OutboxPayloads[T],
  // évaluation créée hors ligne : élément de la file à mettre à jour
  itemId?: number,
) => {
  const cle = payload.cle;
  switch (type) {
    case "notes":
      return noteService.create(corps(payload), cle);
    case "compo":
      return noteService.createComp(corps(payload), cle);
    case "evaluation_notes": {
      const p = payload as OutboxPayloads["evaluation_notes"];
      // renvoyée avec la même clé, l'évaluation n'est pas recréée : le
      // serveur redonne son identifiant
      const created = await evaluationService.register(p.evaluation, cle);
      const notes: OutboxPayloads["notes"] = {
        eleves: p.eleves,
        idE: Number(created.id),
        cle: p.cleNotes ?? newIdempotencyKey(),
      };
      // l'évaluation existe désormais : si l'envoi des notes échoue, on ne
      // la recréera pas au prochain essai
      if (itemId) await replaceOutboxItem(itemId, "notes", notes);
      return noteService.create(corps(notes), notes.cle);
    }
    case "absences": {
      const p = payload as OutboxPayloads["absences"];
      return otherService.createPresence(p.absences, p.form, cle);
    }
    case "update_note": {
      const p = payload as OutboxPayloads["update_note"];
      return noteService.updateNote(p.id, p.note, cle);
    }
    case "update_compo": {
      const p = payload as OutboxPayloads["update_compo"];
      return noteService.updateCompo(p.id, p.note, cle);
    }
  }
};

/**
 * Envoie tout de suite si possible, sinon met la saisie en file d'attente.
 * Renvoie "sent" ou "queued". Une erreur du serveur (données refusées)
 * est relancée : l'écran l'affiche comme avant.
 * La clé anti-doublon est fixée ici, une fois : si l'envoi direct échoue
 * faute de réseau (alors que le serveur a peut-être enregistré), la file
 * renverra la même clé.
 */
export const submitOrQueue = async <T extends OutboxType>(
  owner: string | null,
  type: T,
  payload: OutboxPayloads[T],
  label: string,
): Promise<"sent" | "queued"> => {
  const keyed = avecCles(type, payload);
  if (owner && !(await isOnline())) {
    await enqueue(owner, type, keyed, label);
    return "queued";
  }
  try {
    await send(type, keyed);
    return "sent";
  } catch (error) {
    if (owner && isOfflineError(error)) {
      await enqueue(owner, type, keyed, label);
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
      let payload = item.payload;
      if (!payload.cle) {
        payload = avecCles(item.type, payload);
        await replaceOutboxItem(item.id, item.type, payload);
      }
      await send(item.type, payload as never, item.id);
      await removeOutboxItem(item.id);
      sent += 1;
    } catch (error) {
      const status = statusOf(error);
      // réseau coupé, session expirée (401 : reconnexion puis reprise),
      // serveur en difficulté, trop de requêtes, ou même saisie encore en
      // cours de traitement (409 EN_COURS) : on réessaiera plus tard
      if (
        isOfflineError(error) ||
        status === 401 ||
        status === 429 ||
        status >= 500 ||
        isEnCours(error)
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
