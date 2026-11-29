import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, ChevronRight, GraduationCap, Search, Users } from "lucide-react-native";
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
  SelectField,
  SelectOption,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAnneeScolaire } from "@/hooks/use-annee-scolaire";
import { ScolariteStackNavigationProp } from "@/navigation/stacks/ScolariteStack";
import affectationService from "@/services/affectation.service";
import studentService, { StudentType } from "@/services/student.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

const ResultatScreen = () => {
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const { userInfo } = useAuth();
  const annee = useAnneeScolaire();
  const id = Number(userInfo?.id);

  const [classeId, setClasseId] = useState("");
  const [searchValue, setSearchValue] = useState("");

  const affectationsQuery = useQuery({
    queryKey: ["affectations", id],
    queryFn: () => affectationService.getAffectations(id),
    enabled: !!userInfo?.id,
  });

  // une affectation = une matière dans une classe : on dédoublonne les classes
  const classes: SelectOption[] = useMemo(() => {
    const map = new Map<string, SelectOption>();
    (affectationsQuery.data ?? []).forEach((a) => {
      const value = String(a.idC);
      if (!map.has(value)) map.set(value, { value, label: a.name, hint: a.niveau });
    });
    return Array.from(map.values());
  }, [affectationsQuery.data]);

  // matières du prof dans la classe choisie (lui seul peut les modifier)
  const matieresProf: string[] = useMemo(
    () =>
      (affectationsQuery.data ?? [])
        .filter((a) => String(a.idC) === classeId)
        .map((a) => a.matiere),
    [affectationsQuery.data, classeId],
  );

  const studentsQuery = useQuery({
    queryKey: ["eleves", Number(classeId), annee],
    enabled: !!classeId && !!annee,
    queryFn: () => studentService.getStudents(Number(classeId), annee),
  });

  const eleves = useMemo(() => {
    const q = searchValue.trim().toLowerCase();
    return [...(studentsQuery.data ?? [])]
      .sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`))
      .filter(
        (e) =>
          e.nom?.toLowerCase().includes(q) || e.prenom?.toLowerCase().includes(q),
      );
  }, [studentsQuery.data, searchValue]);

  const openEleve = (eleve: StudentType) =>
    navigation.navigate("ResultatEleve", {
      resultatEleve: {
        idEleve: Number(eleve.id),
        nom: eleve.nom,
        prenom: eleve.prenom,
        idC: Number(classeId),
        annee,
        matieresProf,
      },
    });

  const queryError = affectationsQuery.error ?? studentsQuery.error;

  return (
    <View style={styles.container}>
      <AppHeader
        title="Résultats"
        subtitle="Consultez et corrigez les notes de vos élèves"
        onBack={() => navigation.goBack()}
      >
        {!!classeId && (
          <SearchBar
            value={searchValue}
            onChangeText={setSearchValue}
            placeholder="Rechercher un élève"
          />
        )}
      </AppHeader>

      {queryError ? (
        <ErrorState
          isNetworkError={isNetworkError(queryError)}
          message={getErrorMessage(queryError)}
          onRetry={() => {
            affectationsQuery.refetch();
            if (classeId) studentsQuery.refetch();
          }}
        />
      ) : (
        <FlatList
          data={classeId ? eleves : []}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + SIZES.spaceXL },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={studentsQuery.isRefetching}
              onRefresh={() => {
                if (classeId) studentsQuery.refetch();
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListHeaderComponent={
            <Card style={{ marginBottom: SIZES.spaceSM }}>
              <SelectField
                label="Classe"
                placeholder="Choisir une classe"
                icon={GraduationCap}
                value={classeId}
                options={classes}
                onChange={(v) => {
                  setClasseId(v);
                  setSearchValue("");
                }}
                emptyMessage="Aucune classe affectée"
              />
              {!!classeId && (
                <AppText variant="caption">
                  Vos matières : {matieresProf.join(", ")} · {eleves.length} élève(s)
                </AppText>
              )}
            </Card>
          }
          renderItem={({ item, index }) => (
            <Card index={index}
              onPress={() => openEleve(item)}
              style={styles.row}
              accessibilityLabel={`Résultats de ${item.prenom} ${item.nom}`}
            >
              <Avatar name={`${item.prenom} ${item.nom}`} size={42} />
              <View style={{ flex: 1 }}>
                <AppText variant="subtitle" numberOfLines={1}>
                  {item.nom} {item.prenom}
                </AppText>
                <AppText variant="caption">Voir les notes</AppText>
              </View>
              <ChevronRight size={18} color={COLORS.textMuted} />
            </Card>
          )}
          ListEmptyComponent={
            !classeId ? (
              <EmptyState
                icon={BarChart3}
                title="Choisissez une classe"
                message="La liste de ses élèves s'affichera ici."
              />
            ) : studentsQuery.isLoading || !annee ? (
              <LoadingState label="Chargement des élèves..." />
            ) : searchValue ? (
              <EmptyState icon={Search} title="Aucun élève trouvé" />
            ) : (
              <EmptyState icon={Users} title="Aucun élève dans cette classe" />
            )
          }
        />
      )}
    </View>
  );
};

export default ResultatScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceSM + 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
  },
});
