import { useNavigation, useRoute } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search, Users } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Avatar,
  Card,
  EmptyState,
  LoadingState,
  SearchBar,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAnneeScolaire } from "@/hooks/use-annee-scolaire";
import {
  ClasseType,
  ScolariteStackNavigationProp,
} from "@/navigation/stacks/ScolariteStack";
import studentService, { StudentType } from "@/services/student.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

const ClasseScreen = () => {
  const [recherche, setRecherche] = useState("");
  const annee = useAnneeScolaire();
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const { classe } = useRoute().params as { classe: ClasseType };

  const {
    data: students,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["eleves", classe.id, annee],
    queryFn: () => studentService.getStudents(classe.id, annee),
    enabled: !!annee,
  });

  const eleves = useMemo(
    () =>
      [...(students ?? [])].sort((a, b) =>
        `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`),
      ),
    [students],
  );

  const elevesFiltres = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return eleves;
    return eleves.filter((e) =>
      `${e.prenom} ${e.nom} ${e.matricule}`.toLowerCase().includes(terme),
    );
  }, [recherche, eleves]);

  const renderEleve = ({ item, index }: { item: StudentType; index: number }) => (
    <Card
      style={styles.row}
      accessibilityLabel={`${item.prenom} ${item.nom}`}
      onPress={() =>
        navigation.navigate("StudentProfil", {
          studentProfil: {
            idEleve: item.id,
            mat: classe.matiere,
            idC: classe.id,
            annee,
          },
        })
      }
    >
      <AppText variant="caption" weight="700" style={styles.index}>
        {String(index + 1).padStart(2, "0")}
      </AppText>
      <Avatar name={`${item.prenom} ${item.nom}`} size={42} />
      <View style={{ flex: 1 }}>
        <AppText variant="subtitle" numberOfLines={1}>
          {item.nom} {item.prenom}
        </AppText>
        <AppText variant="caption">Matricule {item.matricule}</AppText>
      </View>
      <ChevronRight size={18} color={COLORS.textMuted} />
    </Card>
  );

  return (
    <View style={styles.container}>
      <AppHeader
        title={classe.nom}
        subtitle={`${classe.matiere} · ${eleves.length} élève(s)`}
        onBack={() => navigation.goBack()}
      >
        <SearchBar
          value={recherche}
          onChangeText={setRecherche}
          placeholder="Nom, prénom ou matricule"
        />
      </AppHeader>

      {isError ? (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={elevesFiltres}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderEleve}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + SIZES.spaceXL },
          ]}
          keyboardShouldPersistTaps="handled"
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
            recherche && elevesFiltres.length > 0 ? (
              <AppText variant="label">
                {elevesFiltres.length} résultat(s)
              </AppText>
            ) : undefined
          }
          ListEmptyComponent={
            isLoading || !annee ? (
              <LoadingState label="Chargement des élèves..." />
            ) : recherche ? (
              <EmptyState
                icon={Search}
                title="Aucun élève trouvé"
                message="Essayez un autre nom ou matricule."
              />
            ) : (
              <EmptyState
                icon={Users}
                title="Aucun élève"
                message={`Aucun élève inscrit dans cette classe pour ${annee}.`}
              />
            )
          }
        />
      )}
    </View>
  );
};

export default ClasseScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceSM + 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
  },
  index: { width: 22, textAlign: "center" },
});
