import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  GraduationCap,
  Layers,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Button,
  Card,
  EmptyState,
  LoadingState,
  SelectField,
  SelectOption,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAnneeScolaire } from "@/hooks/use-annee-scolaire";
import { ScolariteStackNavigationProp } from "@/navigation/stacks/ScolariteStack";
import affectationService from "@/services/affectation.service";
import otherService, { ExamenType } from "@/services/other.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

export default function CompositionsScreen() {
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const annee = useAnneeScolaire();
  const { userInfo } = useAuth();
  const id = Number(userInfo?.id);

  const [classeId, setClasseId] = useState("");
  const [matiere, setMatiere] = useState("");
  const [periode, setPeriode] = useState("");
  const [examenId, setExamenId] = useState<number | null>(null);

  const affectationsQuery = useQuery({
    queryKey: ["affectations", id],
    queryFn: () => affectationService.getAffectations(id),
    enabled: !!userInfo?.id,
  });
  const periodesQuery = useQuery<any[]>({
    queryKey: ["periodes"],
    queryFn: () => otherService.getPeriode(),
  });

  // une affectation = une matière dans une classe : on dédoublonne les classes
  const classes = useMemo(() => {
    const map = new Map<string, SelectOption & { niveau: string }>();
    (affectationsQuery.data ?? []).forEach((a) => {
      const value = String(a.idC);
      if (!map.has(value))
        map.set(value, { value, label: a.name, hint: a.niveau, niveau: a.niveau });
    });
    return Array.from(map.values());
  }, [affectationsQuery.data]);

  const selectedClasse = classes.find((c) => c.value === classeId);

  const matieres: SelectOption[] = useMemo(
    () =>
      (affectationsQuery.data ?? [])
        .filter((a) => String(a.idC) === classeId)
        .map((a) => ({ value: String(a.matiere), label: a.matiere })),
    [affectationsQuery.data, classeId],
  );

  const periodes: SelectOption[] = useMemo(
    () => (periodesQuery.data ?? []).map((p) => ({ value: p.lib, label: p.lib })),
    [periodesQuery.data],
  );

  const examensQuery = useQuery<ExamenType[]>({
    queryKey: ["examens", selectedClasse?.niveau, periode],
    queryFn: () => otherService.getExamen(selectedClasse?.niveau, periode),
    enabled: !!selectedClasse?.niveau && !!periode,
  });

  const handleClasse = (value: string) => {
    setClasseId(value);
    const list = (affectationsQuery.data ?? []).filter((a) => String(a.idC) === value);
    setMatiere(list.length === 1 ? String(list[0].matiere) : "");
    setExamenId(null);
  };

  const handlePeriode = (value: string) => {
    setPeriode(value);
    setExamenId(null);
  };

  const handleContinue = () => {
    if (!selectedClasse || !matiere || !periode || !examenId) {
      Alert.alert("Information", "Choisissez la classe, la matière, la période et l'examen.");
      return;
    }
    if (!annee) {
      Alert.alert("Information", "Année scolaire introuvable. Reconnectez-vous.");
      return;
    }
    navigation.navigate("SaisieNote", {
      noteForm: {
        noteSur: 20,
        matiere,
        annee,
        classeId: Number(selectedClasse.value),
        evalId: String(examenId),
        type: "composition",
      },
    });
  };

  const queryError =
    affectationsQuery.error ?? periodesQuery.error ?? examensQuery.error;

  return (
    <View style={styles.container}>
      <AppHeader
        title="Compositions"
        subtitle="Saisir les notes d'un examen de l'administration"
        onBack={() => navigation.goBack()}
      />

      {queryError ? (
        <ErrorState
          isNetworkError={isNetworkError(queryError)}
          message={getErrorMessage(queryError)}
          onRetry={() => {
            affectationsQuery.refetch();
            periodesQuery.refetch();
            if (selectedClasse && periode) examensQuery.refetch();
          }}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + SIZES.space2XL },
          ]}
        >
          <Card>
            <SelectField
              label="Classe"
              placeholder="Choisir une classe"
              icon={GraduationCap}
              value={classeId}
              options={classes}
              onChange={handleClasse}
              emptyMessage="Aucune classe affectée"
            />
            <SelectField
              label="Matière"
              placeholder={classeId ? "Choisir une matière" : "Choisissez d'abord la classe"}
              icon={BookOpen}
              value={matiere}
              options={matieres}
              onChange={setMatiere}
              disabled={!classeId}
            />
            <SelectField
              label="Période"
              placeholder="Choisir une période"
              icon={Layers}
              value={periode}
              options={periodes}
              onChange={handlePeriode}
            />
          </Card>

          <AppText variant="title" style={styles.section}>
            Examen
          </AppText>
          {!selectedClasse || !periode ? (
            <Card>
              <EmptyState
                icon={ClipboardList}
                title="Choisissez une classe et une période"
                message="Les examens prévus pour ce niveau s'afficheront ici."
              />
            </Card>
          ) : examensQuery.isLoading ? (
            <LoadingState label="Recherche des examens..." />
          ) : (examensQuery.data ?? []).length === 0 ? (
            <Card>
              <EmptyState
                icon={ClipboardList}
                title="Aucun examen"
                message={`Aucun examen n'a été créé pour ${selectedClasse.niveau} — ${periode}.`}
              />
            </Card>
          ) : (
            <View style={{ gap: SIZES.spaceSM }}>
              {(examensQuery.data ?? []).map((examen) => {
                const selected = examenId === examen.id;
                return (
                  <Card
                    key={examen.id}
                    onPress={() => setExamenId(examen.id)}
                    highlighted={selected}
                    style={styles.examen}
                    accessibilityLabel={examen.lib}
                  >
                    {selected ? (
                      <CheckCircle2 size={24} color={COLORS.primary} />
                    ) : (
                      <Circle size={24} color={COLORS.borderStrong} />
                    )}
                    <View style={{ flex: 1 }}>
                      <AppText variant="subtitle">{examen.lib}</AppText>
                      <AppText variant="caption">
                        {examen.niveau} · {examen.periode}
                      </AppText>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <Button
            title="Saisir les notes"
            icon={ArrowRight}
            onPress={handleContinue}
            disabled={!selectedClasse || !matiere || !periode || !examenId}
            style={{ marginTop: SIZES.spaceXL }}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG },
  section: { marginTop: SIZES.spaceXL, marginBottom: SIZES.spaceMD },
  examen: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceMD },
});
