import type { QueryClient } from "@tanstack/react-query";

import affectationService from "@/services/affectation.service";
import emploiService from "@/services/emploi.service";
import otherService, { PeriodeType } from "@/services/other.service";
import studentService from "@/services/student.service";

// =====================================================
// Préchargement pour le mode hors ligne : avec du réseau, on charge à
// l'avance tout ce dont l'enseignant a besoin (classes, élèves de chaque
// classe, périodes, examens, emploi du temps). Le cache SQLite garde tout.
// Les clés sont EXACTEMENT celles des écrans, sinon ils ne retrouvent rien.
// =====================================================

const MIN_INTERVAL_MS = 10 * 60 * 1000;
let lastRun = 0;

export const prefetchTeacherData = async (
  queryClient: QueryClient,
  // id tel qu'il est dans userInfo (les écrans de planning l'utilisent brut)
  rawId: string | number,
  annee: string,
  { force = false } = {},
) => {
  if (!rawId || !annee) return;
  if (!force && Date.now() - lastRun < MIN_INTERVAL_MS) return;
  lastRun = Date.now();

  const id = Number(rawId);
  try {
    const [affectations, periodes] = await Promise.all([
      queryClient.fetchQuery({
        queryKey: ["affectations", id],
        queryFn: () => affectationService.getAffectations(id),
      }),
      queryClient.fetchQuery<PeriodeType[]>({
        queryKey: ["periodes"],
        queryFn: () => otherService.getPeriode(),
      }),
    ]);

    const classes = [...new Set(affectations.map((a) => Number(a.idC)))];
    const niveaux = [
      ...new Set(affectations.map((a) => a.niveau).filter(Boolean)),
    ];

    await Promise.allSettled([
      // élèves de chaque classe (notes, appel, résultats)
      ...classes.map((idC) =>
        queryClient.prefetchQuery({
          queryKey: ["eleves", idC, annee],
          queryFn: () => studentService.getStudents(idC, annee),
        }),
      ),
      // examens de composition par niveau et par période
      ...niveaux.flatMap((niveau) =>
        (periodes ?? []).map((p) =>
          queryClient.prefetchQuery({
            queryKey: ["examens", niveau, p.lib],
            queryFn: () => otherService.getExamen(niveau, p.lib),
          }),
        ),
      ),
      queryClient.prefetchQuery({
        queryKey: ["plannings", rawId, annee],
        queryFn: () => emploiService.getEmploi(id, annee),
      }),
      queryClient.prefetchQuery({
        queryKey: ["planningToday", rawId, annee],
        queryFn: () => emploiService.getTodayEmploi(id, annee),
      }),
    ]);
  } catch {
    // réseau instable : on réessaiera au prochain retour du réseau
    lastRun = 0;
  }
};

export const resetPrefetch = () => {
  lastRun = 0;
};
