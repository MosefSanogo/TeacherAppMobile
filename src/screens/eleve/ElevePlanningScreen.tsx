import { useQuery } from "@tanstack/react-query";
import { CalendarDays, UserRound } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import CourseCard from "@/components/CourseCard";
import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Chips,
  EmptyState,
  HeaderActions,
  LoadingState,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useMoi } from "@/context/EnfantContext";
import eleveService from "@/services/eleve.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

// Jours au format MySQL DAYOFWEEK (1 = dimanche, 2 = lundi, ... 7 = samedi)
const DAYS = [
  { value: 2, label: "Lun", long: "Lundi" },
  { value: 3, label: "Mar", long: "Mardi" },
  { value: 4, label: "Mer", long: "Mercredi" },
  { value: 5, label: "Jeu", long: "Jeudi" },
  { value: 6, label: "Ven", long: "Vendredi" },
  { value: 7, label: "Sam", long: "Samedi" },
];

const todayDow = () => new Date().getDay() + 1;

export default function ElevePlanningScreen() {
  // Par défaut : aujourd'hui (lundi si on est dimanche)
  const [day, setDay] = useState(() => (todayDow() === 1 ? 2 : todayDow()));
  const { moi, annee } = useMoi();

  const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
    queryKey: ["eleve", "emploi", annee],
    queryFn: () => eleveService.getEmploi(annee),
    enabled: !!annee,
  });

  const options = useMemo(
    () =>
      DAYS.map((d) => ({
        value: d.value,
        label: d.value === todayDow() ? `${d.label} •` : d.label,
        count: (data ?? []).filter((c) => Number(c.jour) === d.value).length,
      })),
    [data],
  );

  const cours = useMemo(
    () =>
      (data ?? [])
        .filter((c) => Number(c.jour) === day)
        .sort((a, b) =>
          String(a.heure_debut).localeCompare(String(b.heure_debut)),
        ),
    [data, day],
  );

  const dayLabel = DAYS.find((d) => d.value === day)?.long ?? "";

  return (
    <View style={styles.container}>
      <AppHeader
        title="Emploi du temps"
        subtitle={moi?.classe ? `Classe de ${moi.classe}` : annee}
        right={<HeaderActions />}
      >
        <Chips onDark value={day} onChange={setDay} options={options} />
      </AppHeader>

      {isError ? (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={cours}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            cours.length > 0 ? (
              <AppText
                variant="caption"
                style={{ marginBottom: SIZES.spaceSM }}
              >
                {dayLabel} · {cours.length} cours
              </AppText>
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          renderItem={({ item }) => (
            <CourseCard
              matiere={item.matiere}
              classe={item.enseignant ?? "Enseignant non renseigné"}
              metaIcon={UserRound}
              heureDebut={item.heure_debut}
              heureFin={item.heure_fin}
              isToday={day === todayDow()}
            />
          )}
          ListEmptyComponent={
            isLoading || !annee ? (
              <LoadingState label="Chargement de l'emploi du temps..." />
            ) : (
              <EmptyState
                icon={CalendarDays}
                title={`Pas de cours le ${dayLabel.toLowerCase()}`}
                message="Choisis un autre jour pour voir ton emploi du temps."
              />
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: {
    padding: SIZES.spaceLG,
    gap: SIZES.spaceMD,
    paddingBottom: SIZES.space2XL,
  },
});
