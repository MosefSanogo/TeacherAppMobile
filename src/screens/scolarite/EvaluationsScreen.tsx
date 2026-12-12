import DateTimePicker from "@react-native-community/datetimepicker";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Hash,
  Layers,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Button,
  Card,
  IconBox,
  SelectField,
  SelectOption,
  TextField,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAnneeScolaire } from "@/hooks/use-annee-scolaire";
import { ScolariteStackNavigationProp } from "@/navigation/stacks/ScolariteStack";
import type { EvaluationDraft } from "@/offline/outbox";
import { isOfflineError, isOnline } from "@/offline/sync";
import affectationService from "@/services/affectation.service";
import { newIdempotencyKey } from "@/services/api";
import evaluationService from "@/services/evaluation.service";
import otherService from "@/services/other.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";
import { showToast } from "@/utils/toast";

// 15/08/2026
const formatDisplay = (d: Date) =>
  d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const BAREMES = ["10", "20", "40", "100"];

export default function EvaluationsScreen() {
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const { userInfo } = useAuth();
  const annee = useAnneeScolaire();
  const id = Number(userInfo?.id);

  const [periode, setPeriode] = useState("");
  const [classe, setClasse] = useState("");
  const [matiere, setMatiere] = useState("");
  const [libelle, setLibelle] = useState("");
  const [noteSur, setNoteSur] = useState("20");
  const [dateValue, setDateValue] = useState<Date | null>(() => new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [afficheBulletin, setAfficheBulletin] = useState(true);
  const [loader, setLoader] = useState(false);

  const date = dateValue ? formatDisplay(dateValue) : "";

  // bornes du calendrier = l'année scolaire (ex : 2025-2026)
  const [anneeDebut, anneeFin] = annee.split("-").map(Number);
  const minDate = anneeDebut ? new Date(anneeDebut, 0, 1) : undefined;
  const maxDate = anneeFin ? new Date(anneeFin, 11, 31) : undefined;

  const affectationsQuery = useQuery({
    queryKey: ["affectations", id],
    queryFn: () => affectationService.getAffectations(id),
    enabled: !!userInfo?.id,
  });
  const periodesQuery = useQuery<any[]>({
    queryKey: ["periodes"],
    queryFn: () => otherService.getPeriode(),
  });

  const periodes: SelectOption[] = useMemo(
    () =>
      (periodesQuery.data ?? []).map((p) => ({ value: p.lib, label: p.lib })),
    [periodesQuery.data],
  );

  // une affectation = une matière dans une classe : on dédoublonne les classes
  const classes: SelectOption[] = useMemo(() => {
    const map = new Map<string, SelectOption>();
    (affectationsQuery.data ?? []).forEach((a) => {
      const value = String(a.idC);
      if (!map.has(value))
        map.set(value, { value, label: a.name, hint: a.niveau });
    });
    return Array.from(map.values());
  }, [affectationsQuery.data]);

  // uniquement les matières enseignées dans la classe choisie
  const matieres: SelectOption[] = useMemo(
    () =>
      classe
        ? (affectationsQuery.data ?? [])
            .filter((a) => String(a.idC) === classe)
            .map((a) => ({ value: String(a.matiere), label: a.matiere }))
        : [],
    [affectationsQuery.data, classe],
  );

  const handleClasseChange = (value: string) => {
    setClasse(value);
    // une seule matière dans cette classe : on la choisit directement
    const list = (affectationsQuery.data ?? []).filter(
      (a) => String(a.idC) === value,
    );
    setMatiere(list.length === 1 ? String(list[0].matiere) : "");
  };

  const handleDateChange = (_event: unknown, selected: Date) => {
    setShowPicker(false);
    setDateValue(selected);
  };

  const handleCreate = async () => {
    const stop = (message: string) => Alert.alert("Information", message);

    if (!periode) return stop("Veuillez sélectionner une période.");
    if (!classe) return stop("Veuillez sélectionner une classe.");
    if (!matiere) return stop("Veuillez sélectionner une matière.");
    if (!libelle.trim())
      return stop("Veuillez donner un titre à l'évaluation.");

    const bareme = Number(noteSur.replace(",", "."));
    if (
      !noteSur.trim() ||
      Number.isNaN(bareme) ||
      bareme <= 0 ||
      bareme > 100
    ) {
      return stop("La note maximale doit être un nombre entre 1 et 100.");
    }
    if (!date) return stop("Veuillez choisir la date.");

    const [an1, an2] = annee.split("-");
    const year = date.split("/")[2];
    if (year !== an1 && year !== an2) {
      return stop(`La date doit être dans l'année scolaire ${annee}.`);
    }

    const evaluation: EvaluationDraft = {
      periode,
      classe,
      matiere,
      titre: libelle.trim(),
      note: bareme,
      date,
      affiche: afficheBulletin,
      annee,
    };
    const base = {
      noteSur: bareme,
      matiere,
      annee,
      classeId: Number(classe),
      type: "evaluation" as const,
    };

    // Une clé par création : même renvoyée, l'évaluation n'existe qu'une fois
    const cle = newIdempotencyKey();

    // Hors ligne : l'évaluation sera créée sur le serveur avec ses notes
    const continuerHorsLigne = () => {
      showToast("Hors ligne : l'évaluation sera créée à l'envoi des notes.");
      navigation.navigate("SaisieNote", {
        noteForm: { ...base, evalId: "", draft: evaluation, draftCle: cle },
      });
      setLibelle("");
    };

    setLoader(true);
    try {
      if (!(await isOnline())) {
        continuerHorsLigne();
        return;
      }
      const response = await evaluationService.register(evaluation, cle);
      showToast("Évaluation créée. Saisissez maintenant les notes.");
      navigation.navigate("SaisieNote", {
        noteForm: { ...base, evalId: String(response.id) },
      });
      setLibelle("");
    } catch (error) {
      if (isOfflineError(error)) {
        continuerHorsLigne();
        return;
      }
      Alert.alert("Impossible de créer l'évaluation", getErrorMessage(error));
    } finally {
      setLoader(false);
    }
  };

  const queryError = affectationsQuery.error ?? periodesQuery.error;
  const classeLabel = classes.find((c) => c.value === classe)?.label;

  return (
    <View style={styles.container}>
      <AppHeader
        title="Nouvelle évaluation"
        subtitle="Étape 1 sur 2 · ensuite, la saisie des notes"
        onBack={() => navigation.goBack()}
      />

      {queryError ? (
        <ErrorState
          isNetworkError={isNetworkError(queryError)}
          message={getErrorMessage(queryError)}
          onRetry={() => {
            affectationsQuery.refetch();
            periodesQuery.refetch();
          }}
        />
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + SIZES.space2XL },
            ]}
          >
            <AppText variant="title" style={styles.section}>
              Pour quelle classe ?
            </AppText>
            <Card>
              <SelectField
                label="Classe"
                placeholder="Choisir une classe"
                icon={GraduationCap}
                value={classe}
                options={classes}
                onChange={handleClasseChange}
                emptyMessage="Aucune classe affectée"
              />
              <SelectField
                label="Matière"
                placeholder={
                  classe
                    ? "Choisir une matière"
                    : "Choisissez d'abord la classe"
                }
                icon={BookOpen}
                value={matiere}
                options={matieres}
                onChange={setMatiere}
                disabled={!classe}
              />
              <SelectField
                label="Période"
                placeholder="Choisir une période"
                icon={Layers}
                value={periode}
                options={periodes}
                onChange={setPeriode}
              />
            </Card>

            <AppText variant="title" style={styles.section}>
              L&apos;évaluation
            </AppText>
            <Card>
              <TextField
                label="Titre"
                icon={ClipboardList}
                placeholder="Ex. Contrôle sur les fractions"
                value={libelle}
                onChangeText={setLibelle}
                maxLength={45}
              />

              <AppText variant="label" style={{ marginBottom: SIZES.spaceSM }}>
                Noté sur
              </AppText>
              <View style={styles.baremes}>
                {BAREMES.map((b) => (
                  <Pressable
                    key={b}
                    onPress={() => setNoteSur(b)}
                    style={[
                      styles.bareme,
                      noteSur === b && styles.baremeActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: noteSur === b }}
                  >
                    <AppText
                      weight="700"
                      color={noteSur === b ? COLORS.white : COLORS.text}
                    >
                      /{b}
                    </AppText>
                  </Pressable>
                ))}
                <View style={{ flex: 1.3 }}>
                  <TextField
                    icon={Hash}
                    value={BAREMES.includes(noteSur) ? "" : noteSur}
                    onChangeText={(t) => setNoteSur(t.replace(/[^0-9.,]/g, ""))}
                    placeholder="Autre"
                    keyboardType="numeric"
                    maxLength={5}
                  />
                </View>
              </View>

              <AppText variant="label" style={{ marginBottom: SIZES.spaceSM }}>
                Date
              </AppText>
              <Pressable
                style={styles.dateInput}
                onPress={() => setShowPicker(true)}
                accessibilityRole="button"
                accessibilityLabel={`Date : ${date || "non choisie"}`}
              >
                <CalendarDays size={20} color={COLORS.primary} />
                <AppText
                  style={{ flex: 1 }}
                  color={date ? COLORS.text : COLORS.textMuted}
                >
                  {date || "JJ/MM/AAAA"}
                </AppText>
                {!!date && (
                  <Pressable onPress={() => setDateValue(null)} hitSlop={10}>
                    <X size={18} color={COLORS.textSecondary} />
                  </Pressable>
                )}
              </Pressable>
              {showPicker && (
                <DateTimePicker
                  value={dateValue ?? new Date()}
                  mode="date"
                  display={Platform.OS === "ios" ? "inline" : "default"}
                  minimumDate={minDate}
                  maximumDate={maxDate}
                  onValueChange={handleDateChange}
                  onDismiss={() => setShowPicker(false)}
                />
              )}

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <AppText weight="600">Compter dans le bulletin</AppText>
                  <AppText variant="caption">
                    La note apparaîtra sur le bulletin de l&apos;élève.
                  </AppText>
                </View>
                <Switch
                  value={afficheBulletin}
                  onValueChange={setAfficheBulletin}
                  trackColor={{
                    false: COLORS.border,
                    true: COLORS.primaryLight,
                  }}
                  thumbColor={
                    afficheBulletin ? COLORS.primary : COLORS.textMuted
                  }
                />
              </View>
            </Card>

            {!!classeLabel && !!matiere && !!libelle.trim() && (
              <Card style={styles.summary}>
                <IconBox
                  icon={ClipboardList}
                  color={COLORS.primary}
                  size={40}
                />
                <View style={{ flex: 1 }}>
                  <AppText weight="700" numberOfLines={1}>
                    {libelle.trim()}
                  </AppText>
                  <AppText variant="caption">
                    {classeLabel} · {matiere} · /{noteSur || "?"}
                    {date ? ` · ${date}` : ""}
                  </AppText>
                </View>
              </Card>
            )}

            <Button
              title="Continuer vers la saisie des notes"
              icon={ArrowRight}
              onPress={handleCreate}
              loading={loader}
              style={{ marginTop: SIZES.spaceXL }}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG },
  section: { marginTop: SIZES.spaceMD, marginBottom: SIZES.spaceMD },
  baremes: { flexDirection: "row", gap: SIZES.spaceSM },
  bareme: {
    flex: 1,
    height: SIZES.inputHeight,
    borderRadius: SIZES.radiusMD,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
  },
  baremeActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dateInput: {
    minHeight: SIZES.inputHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingHorizontal: SIZES.spaceLG,
    borderRadius: SIZES.radiusMD,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    marginBottom: SIZES.spaceLG,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingTop: SIZES.spaceMD,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    marginTop: SIZES.spaceLG,
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryLight,
  },
});
