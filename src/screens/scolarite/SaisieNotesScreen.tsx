import {
  useNavigation,
  usePreventRemove,
  useRoute,
} from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, Search, Users } from "lucide-react-native";
import { ComponentRef, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Avatar,
  Button,
  EmptyState,
  LoadingState,
  SearchBar,
} from "@/components/ui";
import { COLORS, SHADOWS, SIZES } from "@/constants/theme";
import {
  NoteForm,
  ScolariteStackNavigationProp,
} from "@/navigation/stacks/ScolariteStack";
import { submitOrQueue } from "@/offline/sync";
import { useOfflineOwner } from "@/offline/use-outbox";
import evaluationService from "@/services/evaluation.service";
import studentService from "@/services/student.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

type Eleve = {
  id: number;
  nom: string;
  prenom: string;
  note?: string;
};

export default function SaisieNotesScreen() {
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { noteForm } = useRoute().params as { noteForm: NoteForm };
  const owner = useOfflineOwner();

  // notes saisies, par id d'élève
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [searchValue, setSearchValue] = useState("");
  const [edit, setEdit] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loader, setLoader] = useState(false);
  const inputs = useRef<Record<number, ComponentRef<typeof TextInput> | null>>(
    {},
  );

  const {
    data: students,
    isLoading,
    error,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["eleves", noteForm.classeId, noteForm.annee],
    queryFn: () =>
      studentService.getStudents(noteForm.classeId, noteForm.annee),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // liste dérivée : élèves de la classe (ordre alphabétique) + note saisie
  const eleves: Eleve[] = useMemo(
    () =>
      [...(students ?? [])]
        .sort((a, b) =>
          `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`),
        )
        .map((e) => ({
          id: e.id,
          nom: e.nom,
          prenom: e.prenom,
          note: notes[e.id],
        })),
    [students, notes],
  );

  const q = searchValue.trim().toLowerCase();
  const elevesFilter = eleves.filter(
    (e) =>
      (e.nom ?? "").toLowerCase().includes(q) ||
      (e.prenom ?? "").toLowerCase().includes(q),
  );

  const saisies = eleves.filter((e) => e.note !== undefined && e.note !== "");
  const moyenne =
    saisies.length > 0
      ? saisies.reduce((s, e) => s + Number(e.note), 0) / saisies.length
      : null;
  const progress = eleves.length > 0 ? saisies.length / eleves.length : 0;

  const handleNoteChange = (id: number, value: string) => {
    // chiffres et un seul séparateur décimal
    const cleaned = value.replace(",", ".").replace(/[^0-9.]/g, "");
    if (cleaned.split(".").length > 2) return;
    if (cleaned !== "" && Number(cleaned) > noteForm.noteSur) return;
    setEdit(true);
    setNotes((current) => ({ ...current, [id]: cleaned }));
  };

  const focusNext = (index: number) => {
    const next = elevesFilter[index + 1];
    if (next) inputs.current[next.id]?.focus();
  };

  const saveNotes = async () => {
    setLoader(true);
    const payload = eleves.map((e) => ({
      id: e.id,
      prenom: e.prenom,
      nom: e.nom,
      note: e.note ? Number(e.note) : 0,
    }));

    try {
      // Sans réseau, les notes vont dans la file d'attente (SQLite) et
      // partiront toutes seules au retour du réseau
      let resultat: "sent" | "queued";
      if (noteForm.draft) {
        resultat = await submitOrQueue(
          owner,
          "evaluation_notes",
          {
            evaluation: noteForm.draft,
            eleves: payload,
            cle: noteForm.draftCle,
          },
          `${noteForm.draft.titre} · ${noteForm.matiere} (${payload.length} notes)`,
        );
      } else if (noteForm.type === "evaluation") {
        resultat = await submitOrQueue(
          owner,
          "notes",
          { eleves: payload, idE: Number(noteForm.evalId) },
          `Notes · ${noteForm.matiere} (${payload.length} élèves)`,
        );
      } else {
        resultat = await submitOrQueue(
          owner,
          "compo",
          {
            eleves: payload.map((item) => ({ id: item.id, note: item.note })),
            mat: noteForm.matiere,
            annee: noteForm.annee,
            idC: noteForm.classeId,
            idE: Number(noteForm.evalId),
          },
          `Composition · ${noteForm.matiere} (${payload.length} élèves)`,
        );
      }
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ["notes-eval"] });
      queryClient.invalidateQueries({ queryKey: ["notes-compo"] });
      Alert.alert(
        resultat === "queued"
          ? "Notes enregistrées hors ligne"
          : "Notes enregistrées",
        resultat === "queued"
          ? `${payload.length} note(s) gardée(s) sur le téléphone. Elles seront envoyées automatiquement au retour du réseau.`
          : `${payload.length} note(s) enregistrée(s) avec succès.`,
        [
          {
            text: "OK",
            onPress: () =>
              navigation.reset({
                index: 0,
                routes: [{ name: "MainTabs", params: { screen: "Scolarite" } }],
              }),
          },
        ],
        { cancelable: false },
      );
    } catch (e) {
      Alert.alert("Impossible d'enregistrer les notes", getErrorMessage(e));
    } finally {
      setLoader(false);
    }
  };

  const handleSave = () => {
    if (eleves.length === 0) {
      Alert.alert("Information", "Aucun élève dans cette classe.");
      return;
    }
    const manquantes = eleves.length - saisies.length;
    if (manquantes > 0) {
      Alert.alert(
        "Notes manquantes",
        `${manquantes} élève(s) n'ont pas de note. Elles seront enregistrées à 0. Continuer ?`,
        [
          { text: "Compléter", style: "cancel" },
          { text: "Enregistrer", onPress: () => saveNotes() },
        ],
      );
      return;
    }
    saveNotes();
  };

  // Quitter l'écran (bouton retour, retour Android, geste iOS) :
  // - avec des notes saisies, on demande confirmation ;
  // - une évaluation créée mais jamais notée est supprimée.
  // Désactivé une fois les notes enregistrées.
  usePreventRemove(
    !saved && (edit || noteForm.type === "evaluation"),
    ({ data }) => {
      const leave = async () => {
        try {
          // brouillon hors ligne : rien n'existe encore sur le serveur
          if (noteForm.type === "evaluation" && !noteForm.draft) {
            await evaluationService.deleteEval(Number(noteForm.evalId));
          }
        } catch {
          // l'évaluation restera dans la liste "à noter" : pas bloquant
        } finally {
          navigation.dispatch(data.action);
        }
      };

      if (!edit) {
        leave();
        return;
      }
      Alert.alert(
        "Quitter sans enregistrer ?",
        "Les notes saisies seront perdues.",
        [
          { text: "Rester", style: "cancel" },
          { text: "Quitter", style: "destructive", onPress: leave },
        ],
        { cancelable: true },
      );
    },
  );

  const renderEleve = ({ item, index }: { item: Eleve; index: number }) => {
    const filled = item.note !== undefined && item.note !== "";
    return (
      <View style={[styles.row, filled && styles.rowFilled]}>
        <Avatar name={`${item.prenom} ${item.nom}`} size={40} />
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle" numberOfLines={1}>
            {item.nom}
          </AppText>
          <AppText variant="caption" numberOfLines={1}>
            {item.prenom}
          </AppText>
        </View>
        <View style={[styles.noteBox, filled && styles.noteBoxFilled]}>
          <TextInput
            ref={(r) => {
              inputs.current[item.id] = r;
            }}
            value={item.note ?? ""}
            onChangeText={(v) => handleNoteChange(item.id, v)}
            keyboardType="decimal-pad"
            returnKeyType={index < elevesFilter.length - 1 ? "next" : "done"}
            onSubmitEditing={() => focusNext(index)}
            submitBehavior={
              index < elevesFilter.length - 1 ? "submit" : "blurAndSubmit"
            }
            placeholder="—"
            placeholderTextColor={COLORS.textMuted}
            style={styles.noteInput}
            maxLength={5}
            selectTextOnFocus
            accessibilityLabel={`Note de ${item.prenom} ${item.nom}`}
          />
          <AppText variant="caption">/{noteForm.noteSur}</AppText>
        </View>
      </View>
    );
  };

  const title = `${noteForm.type === "composition" ? "Composition" : "Contrôle"} · ${noteForm.matiere}`;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <AppHeader
        title={title}
        subtitle={`Étape 2 sur 2 · notes sur ${noteForm.noteSur}`}
        onBack={() => navigation.goBack()}
      >
        <View style={styles.progressCard}>
          <View style={styles.progressRow}>
            <AppText weight="700" color={COLORS.white}>
              {saisies.length}/{eleves.length} notes saisies
            </AppText>
            {moyenne !== null && (
              <AppText weight="700" color={COLORS.white}>
                Moyenne {moyenne.toFixed(2)}
              </AppText>
            )}
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressBar, { width: `${progress * 100}%` }]}
            />
          </View>
        </View>
        <View style={{ marginTop: SIZES.spaceMD }}>
          <SearchBar
            value={searchValue}
            onChangeText={setSearchValue}
            placeholder="Rechercher un élève"
          />
        </View>
      </AppHeader>

      {isError ? (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={elevesFilter}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderEleve}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            isLoading ? (
              <LoadingState label="Chargement des élèves..." />
            ) : searchValue ? (
              <EmptyState
                icon={Search}
                title="Aucun élève trouvé"
                message="Essayez un autre nom."
              />
            ) : (
              <EmptyState icon={Users} title="Aucun élève dans cette classe" />
            )
          }
        />
      )}

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + SIZES.spaceMD },
        ]}
      >
        <Button
          title={`Enregistrer ${saisies.length > 0 ? `(${saisies.length})` : "les notes"}`}
          icon={Save}
          onPress={handleSave}
          loading={loader}
          disabled={eleves.length === 0}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  progressCard: {
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusLG,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  progressRow: { flexDirection: "row", justifyContent: "space-between" },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.25)",
    marginTop: SIZES.spaceSM,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: COLORS.white,
  },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceSM, paddingBottom: 120 },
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
  rowFilled: { borderColor: COLORS.successLight },
  noteBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: SIZES.spaceSM,
    height: 48,
    borderRadius: SIZES.radiusMD,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  noteBoxFilled: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.successLight,
  },
  noteInput: {
    width: 52,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.text,
    paddingVertical: 0,
  },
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
