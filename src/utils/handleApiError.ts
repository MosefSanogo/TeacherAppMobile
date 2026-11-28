import { isAxiosError } from "axios";

interface ApiErrorResponse {
  error?: {
    code?: number | string;
    status?: number | string;
    message?: string;
    details?: unknown;
  };
}

export type ApiError = {
  code: string;
  status: number;
  message: string;
  details: unknown;
};

const NETWORK_MESSAGES: Record<string, string> = {
  NETWORK_ERROR:
    "Pas de connexion Internet. Vérifiez votre réseau et réessayez.",
  SERVER_UNREACHABLE:
    "Le serveur est injoignable. Vérifiez votre connexion ou réessayez plus tard.",
};

// Format renvoyé par le backend :
// { error: { code: 400, status: "VALIDATION_ERROR", message, details } }
export function handleApiError(error: unknown): ApiError {
  if (isAxiosError<ApiErrorResponse>(error)) {
    const apiError = error.response?.data?.error;
    const httpStatus = error.response?.status ?? 500;

    let message = apiError?.message ?? "Une erreur est survenue.";

    // Erreurs de validation : on affiche le premier champ en faute
    if (Array.isArray(apiError?.details) && apiError.details.length > 0) {
      const first = apiError.details[0] as { field?: string; message?: string };
      if (first?.message) {
        message = `${message} (${first.field ? `${first.field} : ` : ""}${first.message})`;
      }
    }

    if (httpStatus === 429 && !apiError?.message) {
      message = "Trop de tentatives. Veuillez patienter avant de réessayer.";
    }

    return {
      code: String(apiError?.status ?? apiError?.code ?? "UNKNOWN_ERROR"),
      status: httpStatus,
      message,
      details: apiError?.details ?? null,
    };
  }

  if (error instanceof Error && NETWORK_MESSAGES[error.message]) {
    return {
      code: error.message,
      status: 0,
      message: NETWORK_MESSAGES[error.message],
      details: null,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    status: 500,
    message: "Une erreur inattendue est survenue.",
    details: null,
  };
}

export const isNetworkError = (error: unknown) =>
  error instanceof Error &&
  (error.message === "NETWORK_ERROR" || error.message === "SERVER_UNREACHABLE");

export const getErrorMessage = (error: unknown) => handleApiError(error).message;
