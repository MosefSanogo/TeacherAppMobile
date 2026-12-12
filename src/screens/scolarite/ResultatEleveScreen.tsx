import { useNavigation, useRoute } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Pencil, Save } from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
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
  Card,
  Chips,
  EmptyState,
  LoadingState,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { ScolariteStackNavigationProp } from "@/navigation/stacks/ScolariteStack";
import { submitOrQueue } from "@/offline/sync";
import { useOfflineOwner } from "@/offline/use-outbox";
import noteService from "@/services/note.service";
import { showToast } from "@/utils/toast";
import { colorFor } from "@/utils/color";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

// L'API ne renvoie pas le barème des évaluations : on suppose /20
const NOTE_SUR = 20;

type Mode = "eval" | "compo";

type Params = {
  resultatEleve: {
    idEleve: number;
    nom: string;
    prenom: string;
    idC: number;
    annee: string;
    matieresProf: string[];
  };
};

type NoteRow = {
  id: number;
  mat: string;
  lib: string;
  note: number;
  periode: string | number | null;
};

const toNumber = (v: any) => (v === null || v === undefined ? 0 : Number(v));

const noteColor = (note: number) =>
  note >= NOTE_SUR * 0.7
    ? COLORS.success
    : note >= NOTE_SUR / 2
      ? COLORS.warning
      : COLORS.danger;

const ResultatEleveScreen = () => {
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const owner = useOfflineOwner();
  const { resultatEleve } = useRoute().params as Params;
  const { idEleve, nom, prenom, idC, annee, matieresProf } = resultatEleve;

  const [mode, setMode] = useState<Mode>("eval");
  const [editing, setEditing] = useState<NoteRow | null>(null);
  const [value, setValue] = useState("");

  const evalQuery = useQuery<any[]>({
    queryKey: ["notes-eval", idEleve, annee, idC],
    queryFn: async () =>
      (await noteService.getStudentNotes(idEleve, annee, idC)) ?? [],
  });
  const compoQuery = useQuery<any[]>({
    queryKey: ["notes-compo", idEleve, annee, idC],
    queryFn: async () =>
      (await noteService.getStudentCompo(idEleve, annee, idC)) ?? [],
  });

  const current = mode === "eval" ? evalQuery : compoQuery;

  // coefficient par matière (seulement dans la requête des évaluations)
  const coefs = useMemo(() => {
    const map: Record<string, number> = {};
    (evalQuery.data ?? []).forEach((r) => {
      if (r.coef !== undefined && r.coef !== null) map[r.mat] = Number(r.coef);
    });
    return map;
  }, [evalQuery.data]);

  // lignes groupées par matière, matières du prof en premier
  const groupes = useMemo(() => {
    const map: Record<string, NoteRow[]> = {};
    (current.data ?? []).forEach((r) => {
      (map[r.mat] ??= []).push({
        id: r.id,
        mat: r.mat,
        lib: r.lib,
        note: toNumber(r.note),
        periode: r.periode ?? null,
      });
    });
    return Object.entries(map).sort(([a], [b]) => {
      const pa = matieresProf.includes(a) ? 0 : 1;
      const pb = matieresProf.includes(b) ? 0 : 1;
      return pa - pb || a.localeCompare(b);
    });
  }, [current.data, matieresProf]);

  const updateMutation = useMutation({
    // hors ligne : la correction part dans la file d'attente
    mutationFn: ({ id, note }: { id: number; note: number }) =>
      submitOrQueue(
        owner,
        mode === "eval" ? "update_note" : "update_compo",
        { id, note },
        `Correction · ${prenom} ${nom} : ${note}/${NOTE_SUR}`,
      ),
    onSuccess: (resultat, { id, note }) => {
      const key = [mode === "eval" ? "notes-eval" : "notes-compo", idEleve];
      if (resultat === "queued") {
        // affichage immédiat de la nouvelle note, en attendant l'envoi
        queryClient.setQueriesData<any[]>({ queryKey: key }, (rows) =>
          rows?.map((r) => (r.id === id ? { ...r, note } : r)),
        );
        showToast("Hors ligne : correction envoyée au retour du réseau.");
      } else {
        queryClient.invalidateQueries({ queryKey: key });
      }
      setEditing(null);
    },
    onError: (error) => Alert.alert("Erreur", getErrorMessage(error)),
  });

  const openEdit = (row: NoteRow) => {
    setEditing(row);
    setValue(String(row.note));
  };

  const handleChange = (text: string) => {
    const cleaned = text.replace(",", ".").replace(/[^0-9.]/g, "");
    if (cleaned.split(".").length > 2) return;
    if (cleaned !== "" && Number(cleaned) > NOTE_SUR) return;
    setValue(cleaned);
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    if (value === "") {
      Alert.alert("Information", "Veuillez saisir une note.");
      return;
    }
    updateMutation.mutate({ id: editing.id, note: Number(value) });
  };

  const onRefresh = () => {
    evalQuery.refetch();
    compoQuery.refetch();
  };

  const queryError = evalQuery.error ?? compoQuery.error;

  return (
    <View style={styles.container}>
      <AppHeader
        title={`${prenom} ${nom}`}
        subtitle={`Résultats ${annee}`}
        onBack={() => navigation.goBack()}
      >
        <Chips<Mode>
          onDark
          value={mode}
          onChange={setMode}
          options={[
            {
              value: "eval",
              label: "Évaluations",
              count: evalQuery.data?.length,
            },
            {
              value: "compo",
              label: "Compositions",
              count: compoQuery.data?.length,
            },
          ]}
        />
      </AppHeader>

      {queryError ? (
        <ErrorState
          isNetworkError={isNetworkError(queryError)}
          message={getErrorMessage(queryError)}
          onRetry={onRefresh}
        />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + SIZES.space2XL },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={evalQuery.isRefetching || compoQuery.isRefetching}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          {current.isLoading ? (
            <LoadingState label="Chargement des notes..." />
          ) : groupes.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Aucune note"
              message={`Aucune ${mode === "eval" ? "évaluation" : "composition"} enregistrée.`}
            />
          ) : (
            groupes.map(([matiere, rows]) => {
              const estMaMatiere = matieresProf.includes(matiere);
              const color = colorFor(matiere);
              const moyenne =
                rows.reduce((s, r) => s + r.note, 0) / rows.length;
              return (
                <Card key={matiere} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={[styles.dot, { backgroundColor: color }]} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="subtitle">{matiere}</AppText>
                      <AppText variant="caption">
                        {coefs[matiere] !== undefined
                          ? `Coef. ${coefs[matiere]} · `
                          : ""}
                        {rows.length} note(s)
                        {estMaMatiere ? " · Ma matière" : ""}
                      </AppText>
                    </View>
                    <View style={styles.average}>
                      <AppText weight="800" color={noteColor(moyenne)}>
                        {moyenne.toFixed(2)}
                      </AppText>
                      <AppText variant="caption">moy.</AppText>
                    </View>
                  </View>

                  {rows.map((row) => (
                    <View key={row.id} style={styles.noteRow}>
                      <View style={{ flex: 1 }}>
                        <AppText weight="600" numberOfLines={1}>
                          {row.lib}
                        </AppText>
                        {row.periode !== null && (
                          <AppText variant="caption">
                            {String(row.periode)}
                          </AppText>
                        )}
                      </View>
                      <AppText weight="800" color={noteColor(row.note)}>
                        {row.note}
                        <AppText variant="caption"> /{NOTE_SUR}</AppText>
                      </AppText>
                      {estMaMatiere && (
                        <Pressable
                          onPress={() => openEdit(row)}
                          hitSlop={10}
                          accessibilityRole="button"
                          accessibilityLabel={`Modifier la note ${row.lib}`}
                          style={styles.editButton}
                        >
                          <Pencil size={16} color={COLORS.primary} />
                        </Pressable>
                      )}
                    </View>
                  ))}
                </Card>
              );
            })
          )}
        </ScrollView>
      )}

      <Modal
        visible={!!editing}
        transparent
        animationType="slide"
        onRequestClose={() => setEditing(null)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable style={styles.overlay} onPress={() => setEditing(null)}>
            <Pressable
              style={[
                styles.sheet,
                { paddingBottom: insets.bottom + SIZES.spaceLG },
              ]}
              onPress={() => {}}
            >
              <View style={styles.handle} />
              <View style={styles.sheetHeader}>
                <Avatar name={`${prenom} ${nom}`} size={44} />
                <View style={{ flex: 1 }}>
                  <AppText variant="title">Modifier la note</AppText>
                  <AppText variant="caption" numberOfLines={1}>
                    {editing?.mat} · {editing?.lib}
                  </AppText>
                </View>
              </View>

              <View style={styles.inputRow}>
                <TextInput
                  value={value}
                  onChangeText={handleChange}
                  keyboardType="decimal-pad"
                  maxLength={5}
                  autoFocus
                  selectTextOnFocus
                  style={styles.input}
                  accessibilityLabel="Nouvelle note"
                />
                <AppText variant="title" color={COLORS.textSecondary}>
                  /{NOTE_SUR}
                </AppText>
              </View>

              <View style={styles.actions}>
                <Button
                  title="Annuler"
                  variant="secondary"
                  onPress={() => setEditing(null)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Enregistrer"
                  icon={Save}
                  onPress={handleSaveEdit}
                  loading={updateMutation.isPending}
                  style={{ flex: 1 }}
                />
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

export default ResultatEleveScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG, gap: SIZES.spaceMD },
  card: { paddingVertical: SIZES.spaceMD },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingBottom: SIZES.spaceMD,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dot: { width: 10, height: 36, borderRadius: 5 },
  average: { alignItems: "center" },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingVertical: SIZES.spaceMD,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SIZES.spaceLG,
  },
  handle: {
    alignSelf: "center",
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    marginBottom: SIZES.spaceLG,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SIZES.spaceSM,
    marginVertical: SIZES.spaceXL,
  },
  input: {
    minWidth: 120,
    height: 72,
    borderRadius: SIZES.radiusLG,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    textAlign: "center",
    fontSize: 32,
    fontWeight: "800",
    color: COLORS.text,
  },
  actions: { flexDirection: "row", gap: SIZES.spaceMD },
});
