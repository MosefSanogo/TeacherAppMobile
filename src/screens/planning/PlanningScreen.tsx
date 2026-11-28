import { useQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react-native";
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
import { useAuth } from "@/context/AuthContext";
import { useAnneeScolaire } from "@/hooks/use-annee-scolaire";
import emploiService from "@/services/emploi.service";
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

const PlanningScreen = () => {
  // Par défaut : aujourd'hui (lundi si on est dimanche)
  const [day, setDay] = useState(() => (todayDow() === 1 ? 2 : todayDow()));
  const annee = useAnneeScolaire();
  const { userInfo } = useAuth();

  const {
    data: planningData,
    isLoading,
    isRefetching,
    refetch,
    isError,
    error,
  } = useQuery({
    queryKey: ["plannings", userInfo?.id, annee],
    queryFn: () => emploiService.getEmploi(Number(userInfo?.id), annee),
    enabled: !!userInfo?.id && !!annee,
  });

  // nombre de cours par jour, affiché dans les filtres
  const options = useMemo(
    () =>
      DAYS.map((d) => ({
        value: d.value,
        label: d.value === todayDow() ? `${d.label} •` : d.label,
        count: (planningData ?? []).filter((c: any) => Number(c.jour) === d.value)
          .length,
      })),
    [planningData],
  );

  const coursDuJour = useMemo(
    () =>
      (planningData ?? [])
        .filter((item: any) => Number(item.jour) === day)
        .sort((a: any, b: any) =>
          String(a.heure_debut).localeCompare(String(b.heure_debut)),
        ),
    [planningData, day],
  );

  const dayLabel = DAYS.find((d) => d.value === day)?.long ?? "";

  return (
    <View style={styles.container}>
      <AppHeader
        title="Planning"
        subtitle={annee ? `Emploi du temps ${annee}` : "Emploi du temps"}
        right={<HeaderActions />}
      >
        <Chips onDark options={options} value={day} onChange={setDay} />
      </AppHeader>

      {isError ? (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={coursDuJour}
          keyExtractor={(item: any, index) => String(item.id ?? index)}
          renderItem={({ item }: { item: any }) => (
            <CourseCard
              matiere={item.matiere}
              classe={item.nom_classe}
              heureDebut={item.heure_debut}
              heureFin={item.heure_fin}
              isToday={day === todayDow()}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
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
          ListHeaderComponent={
            coursDuJour.length > 0 ? (
              <AppText variant="label">
                {dayLabel} · {coursDuJour.length} cours
              </AppText>
            ) : undefined
          }
          ListEmptyComponent={
            isLoading || !annee ? (
              <LoadingState label="Chargement du planning..." />
            ) : (
              <EmptyState
                icon={CalendarDays}
                title={`Aucun cours le ${dayLabel.toLowerCase()}`}
                message="Choisissez un autre jour pour voir votre emploi du temps."
              />
            )
          }
        />
      )}
    </View>
  );
};

export default PlanningScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceMD, paddingBottom: 40 },
});
