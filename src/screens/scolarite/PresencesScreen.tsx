import { useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Check,
  CheckCheck,
  GraduationCap,
  Save,
  UserCheck,
  Users,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  LoadingState,
  SelectField,
  SelectOption,
} from "@/components/ui";
import { COLORS, SHADOWS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAnneeScolaire } from "@/hooks/use-annee-scolaire";
import { ScolariteStackNavigationProp } from "@/navigation/stacks/ScolariteStack";
import affectationService from "@/services/affectation.service";
import { submitOrQueue } from "@/offline/sync";
import { useOfflineOwner } from "@/offline/use-outbox";
import studentService, { StudentType } from "@/services/student.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

// date du jour en heure locale, format AAAA-MM-JJ
// (toISOString() est en UTC et peut donner la veille ou le lendemain)
const todayLocal = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

const PresencesScreen = () => {
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const annee = useAnneeScolaire();
  const { userInfo } = useAuth();
  const owner = useOfflineOwner();

  const [classeId, setClasseId] = useState("");
  const [matiere, setMatiere] = useState("");
  const [absents, setAbsents] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  const affectationsQuery = useQuery({
    queryKey: ["affectations", Number(userInfo?.id)],
    queryFn: () => affectationService.getAffectations(Number(userInfo?.id)),
    enabled: !!userInfo?.id,
  });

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

  const matieres: SelectOption[] = useMemo(
    () =>
      (affectationsQuery.data ?? [])
        .filter((a) => String(a.idC) === classeId)
        .map((a) => ({ value: String(a.matiere), label: a.matiere })),
    [affectationsQuery.data, classeId],
  );

  const studentsQuery = useQuery({
    queryKey: ["eleves", Number(classeId), annee],
    queryFn: () => studentService.getStudents(Number(classeId), annee),
    enabled: !!classeId && !!matiere && !!annee,
  });

  const eleves = useMemo(
    () =>
      [...(studentsQuery.data ?? [])].sort((a, b) =>
        `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`),
      ),
    [studentsQuery.data],
  );

  const handleClasse = (value: string) => {
    setClasseId(value);
    const list = (affectationsQuery.data ?? []).filter(
      (a) => String(a.idC) === value,
    );
    setMatiere(list.length === 1 ? String(list[0].matiere) : "");
    setAbsents(new Set());
  };

  const toggle = (id: number) =>
    setAbsents((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleSave = async () => {
    if (!classeId || !matiere) return;

    // seules les absences sont enregistrées côté serveur
    const list = eleves
      .filter((e) => absents.has(e.id))
      .map((e) => ({ id: e.id, statut: "absent" }));

    if (list.length === 0) {
      Alert.alert(
        "Appel terminé",
        "Tous les élèves sont présents : aucune absence à enregistrer.",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
      return;
    }

    setLoading(true);
    try {
      const classeNom =
        (affectationsQuery.data ?? []).find(
          (a) => String(a.idC) === String(classeId),
        )?.name ?? "";
      const resultat = await submitOrQueue(
        owner,
        "absences",
        {
          absences: list,
          form: {
            matiere,
            classe: Number(classeId),
            annee,
            date: todayLocal(),
          },
        },
        `Appel · ${classeNom} ${matiere} du ${todayLocal()} (${list.length} absence(s))`,
      );
      queryClient.invalidateQueries({ queryKey: ["presences"] });
      Alert.alert(
        resultat === "queued"
          ? "Appel enregistré hors ligne"
          : "Appel enregistré",
        resultat === "queued"
          ? `${list.length} absence(s) gardée(s) sur le téléphone, envoyée(s) automatiquement au retour du réseau.`
          : `${list.length} absence(s) enregistrée(s).`,
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    } catch (error) {
      // on reste sur l'écran pour ne pas perdre l'appel
      Alert.alert("Erreur lors de l'enregistrement", getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const renderEleve = ({ item }: { item: StudentType }) => {
    const absent = absents.has(item.id);
    return (
      <Pressable
        onPress={() => toggle(item.id)}
        accessibilityRole="switch"
        accessibilityState={{ checked: !absent }}
        accessibilityLabel={`${item.prenom} ${item.nom} : ${absent ? "absent" : "présent"}`}
        style={({ pressed }) => [
          styles.row,
          absent && styles.rowAbsent,
          pressed && { opacity: 0.85 },
        ]}
      >
        <Avatar name={`${item.prenom} ${item.nom}`} size={40} />
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle" numberOfLines={1}>
            {item.nom} {item.prenom}
          </AppText>
          <AppText
            variant="caption"
            color={absent ? COLORS.danger : COLORS.success}
          >
            {absent ? "Absent" : "Présent"}
          </AppText>
        </View>
        <View
          style={[
            styles.toggle,
            absent ? styles.toggleAbsent : styles.togglePresent,
          ]}
        >
          {absent ? (
            <X size={20} color={COLORS.white} />
          ) : (
            <Check size={20} color={COLORS.white} />
          )}
        </View>
      </Pressable>
    );
  };

  const queryError = affectationsQuery.error ?? studentsQuery.error;
  const ready = !!classeId && !!matiere;
  const presents = eleves.length - absents.size;
  const dateLabel = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <View style={styles.container}>
      <AppHeader
        title="Faire l'appel"
        subtitle={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
        onBack={() => navigation.goBack()}
      >
        {ready && eleves.length > 0 && (
          <View style={styles.stats}>
            <View style={styles.stat}>
              <AppText variant="title" color={COLORS.white}>
                {presents}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.85)">
                Présents
              </AppText>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <AppText variant="title" color={COLORS.white}>
                {absents.size}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.85)">
                Absents
              </AppText>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <AppText variant="title" color={COLORS.white}>
                {eleves.length}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.85)">
                Élèves
              </AppText>
            </View>
          </View>
        )}
      </AppHeader>

      {queryError ? (
        <ErrorState
          isNetworkError={isNetworkError(queryError)}
          message={getErrorMessage(queryError)}
          onRetry={() => {
            affectationsQuery.refetch();
            if (ready) studentsQuery.refetch();
          }}
        />
      ) : (
        <FlatList
          data={ready ? eleves : []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderEleve}
          contentContainerStyle={[styles.list, ready && { paddingBottom: 120 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              <Card style={{ marginBottom: SIZES.spaceMD }}>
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
                  placeholder={
                    classeId
                      ? "Choisir une matière"
                      : "Choisissez d'abord la classe"
                  }
                  icon={BookOpen}
                  value={matiere}
                  options={matieres}
                  onChange={(v) => {
                    setMatiere(v);
                    setAbsents(new Set());
                  }}
                  disabled={!classeId}
                />
              </Card>
              {ready && eleves.length > 0 && (
                <View style={styles.listHeader}>
                  <AppText variant="caption" style={{ flex: 1 }}>
                    Touchez un élève pour le marquer absent.
                  </AppText>
                  {absents.size > 0 && (
                    <Button
                      title="Tous présents"
                      icon={CheckCheck}
                      variant="ghost"
                      compact
                      onPress={() => setAbsents(new Set())}
                    />
                  )}
                </View>
              )}
            </View>
          }
          ListEmptyComponent={
            !ready ? (
              <EmptyState
                icon={UserCheck}
                title="Choisissez la classe"
                message="Sélectionnez la classe et la matière pour afficher la liste d'appel."
              />
            ) : studentsQuery.isLoading || !annee ? (
              <LoadingState label="Chargement des élèves..." />
            ) : (
              <EmptyState icon={Users} title="Aucun élève dans cette classe" />
            )
          }
        />
      )}

      {ready && eleves.length > 0 && (
        <View
          style={[
            styles.footer,
            { paddingBottom: insets.bottom + SIZES.spaceMD },
          ]}
        >
          <Button
            title={
              absents.size > 0
                ? `Enregistrer ${absents.size} absence(s)`
                : "Valider l'appel"
            }
            icon={Save}
            onPress={handleSave}
            loading={loading}
          />
        </View>
      )}
    </View>
  );
};

export default PresencesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  stats: {
    flexDirection: "row",
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusLG,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  stat: { flex: 1, alignItems: "center" },
  statDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.25)" },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceSM },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SIZES.spaceXS,
    minHeight: 40,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusLG,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowAbsent: { backgroundColor: COLORS.dangerLight, borderColor: "#FCA5A5" },
  toggle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  togglePresent: { backgroundColor: COLORS.success },
  toggleAbsent: { backgroundColor: COLORS.danger },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SIZES.spaceLG,
    paddingTop: SIZES.spaceMD,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOWS.medium,
  },
});
