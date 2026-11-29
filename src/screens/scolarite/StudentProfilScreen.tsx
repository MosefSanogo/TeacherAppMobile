import { useNavigation, useRoute } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Calendar,
  CircleX,
  GraduationCap,
  LucideIcon,
  MapPin,
  Trash2,
  User,
} from "lucide-react-native";
import { useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Avatar,
  Card,
  EmptyState,
  IconBox,
  LoadingState,
  SectionHeader,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { ScolariteStackNavigationProp } from "@/navigation/stacks/ScolariteStack";
import studentService from "@/services/student.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";
import { showToast } from "@/utils/toast";

type RouteParams = {
  idEleve: number;
  mat: string;
  idC: number;
  annee: string;
};

type Admission = {
  nom: string;
  prenom: string;
  sexe: string;
  dob: string;
  pob: string;
  date: string;
  img?: string | null;
};

type Matricule = { id: number; IdE: number; matricule: string };

type Presence = {
  id: number;
  idE: number;
  mat: string;
  idC: number;
  type: string;
  annee: string;
  date: string;
};

const formatDate = (date?: string) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return date;
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
};

const formatSexe = (sexe?: string) => {
  const s = sexe?.toLowerCase();
  if (s === "m" || s === "masculin") return "Masculin";
  if (s === "f" || s === "feminin" || s === "féminin") return "Féminin";
  return sexe || "-";
};

// l'API peut renvoyer un objet ou un tableau d'un seul élément
const first = <T,>(data: T | T[] | undefined | null): T | null =>
  Array.isArray(data) ? (data[0] ?? null) : (data ?? null);

const InfoRow = ({
  icon,
  label,
  value,
  last,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  last?: boolean;
}) => (
  <View style={[styles.infoRow, !last && styles.infoBorder]}>
    <IconBox icon={icon} color={COLORS.primary} size={38} />
    <View style={{ flex: 1 }}>
      <AppText variant="caption">{label}</AppText>
      <AppText weight="600">{value}</AppText>
    </View>
  </View>
);

const StudentProfilScreen = () => {
  const navigation = useNavigation<ScolariteStackNavigationProp>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { studentProfil } = useRoute().params as { studentProfil: RouteParams };
  const { idEleve, mat, idC, annee } = studentProfil;

  const admissionQuery = useQuery({
    queryKey: ["admission", idEleve],
    queryFn: async () => first<Admission>(await studentService.getAdmission(idEleve)),
  });
  const matriculeQuery = useQuery({
    queryKey: ["matricule", idEleve],
    queryFn: async () => first<Matricule>(await studentService.getMatricule(idEleve)),
  });
  const presenceQuery = useQuery({
    queryKey: ["presences", idEleve, annee],
    queryFn: async () =>
      ((await studentService.getPresence(idEleve, annee)) as Presence[]) ?? [],
  });

  // uniquement les absences enregistrées dans la matière et la classe du prof
  const presences = useMemo(
    () =>
      (presenceQuery.data ?? [])
        .filter((p) => p.mat === mat && Number(p.idC) === Number(idC))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [presenceQuery.data, mat, idC],
  );

  const deleteMutation = useMutation({
    mutationFn: (id: number) => studentService.deletePresence(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["presences", idEleve] });
      showToast("L'absence a été supprimée");
    },
    onError: (error) => Alert.alert("Erreur", getErrorMessage(error)),
  });

  const handleDelete = (presence: Presence) =>
    Alert.alert(
      "Supprimer l'absence ?",
      `L'absence du ${formatDate(presence.date)} sera retirée.`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: () => deleteMutation.mutate(presence.id),
        },
      ],
    );

  const onRefresh = () => {
    admissionQuery.refetch();
    matriculeQuery.refetch();
    presenceQuery.refetch();
  };

  const admission = admissionQuery.data;
  const matricule = matriculeQuery.data;
  const queryError = admissionQuery.error ?? presenceQuery.error ?? matriculeQuery.error;
  const fullName = admission ? `${admission.prenom} ${admission.nom}` : "";

  return (
    <View style={styles.container}>
      <AppHeader title="Fiche élève" subtitle={`${mat} · ${annee}`} onBack={() => navigation.goBack()}>
        {admission && (
          <View style={styles.identity}>
            <Avatar name={fullName} image={admission.img} size={64} />
            <View style={{ flex: 1 }}>
              <AppText variant="title" color={COLORS.white} numberOfLines={2}>
                {fullName}
              </AppText>
              <View style={styles.matricule}>
                <BadgeCheck size={14} color={COLORS.white} />
                <AppText variant="caption" color={COLORS.white} weight="700">
                  {matriculeQuery.isLoading
                    ? "Chargement..."
                    : (matricule?.matricule ?? "Matricule non attribué")}
                </AppText>
              </View>
            </View>
          </View>
        )}
      </AppHeader>

      {queryError ? (
        <ErrorState
          isNetworkError={isNetworkError(queryError)}
          message={getErrorMessage(queryError)}
          onRetry={onRefresh}
        />
      ) : admissionQuery.isLoading ? (
        <LoadingState />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + SIZES.space2XL },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={
                admissionQuery.isRefetching ||
                matriculeQuery.isRefetching ||
                presenceQuery.isRefetching
              }
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          {admission && (
            <Card style={{ paddingVertical: SIZES.spaceSM }}>
              <InfoRow icon={User} label="Sexe" value={formatSexe(admission.sexe)} />
              <InfoRow icon={Calendar} label="Date de naissance" value={formatDate(admission.dob)} />
              <InfoRow icon={MapPin} label="Lieu de naissance" value={admission.pob || "-"} />
              <InfoRow
                icon={GraduationCap}
                label="Admission"
                value={admission.date ? formatDate(admission.date) : "-"}
                last
              />
            </Card>
          )}

          <SectionHeader
            title={`Absences (${presences.length})`}
            subtitle={`En ${mat}, année ${annee}`}
          />

          {presenceQuery.isLoading ? (
            <LoadingState />
          ) : presences.length === 0 ? (
            <Card>
              <EmptyState
                icon={BadgeCheck}
                title="Aucune absence"
                message="Cet élève n'a aucune absence enregistrée dans votre matière."
              />
            </Card>
          ) : (
            <View style={{ gap: SIZES.spaceSM }}>
              {presences.map((presence, cardIndex) => (
                <Card index={cardIndex} key={presence.id} style={styles.presenceRow}>
                  <IconBox icon={CircleX} color={COLORS.danger} size={40} />
                  <View style={{ flex: 1 }}>
                    <AppText weight="700">Absent</AppText>
                    <AppText variant="caption">{formatDate(presence.date)}</AppText>
                  </View>
                  <Pressable
                    onPress={() => handleDelete(presence)}
                    disabled={deleteMutation.isPending}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Supprimer cette absence"
                    style={styles.deleteButton}
                  >
                    {deleteMutation.isPending && deleteMutation.variables === presence.id ? (
                      <ActivityIndicator size="small" color={COLORS.danger} />
                    ) : (
                      <Trash2 size={18} color={COLORS.danger} />
                    )}
                  </Pressable>
                </Card>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default StudentProfilScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG },
  identity: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceLG },
  matricule: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingVertical: SIZES.spaceMD,
  },
  infoBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.surfaceMuted },
  presenceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.dangerLight,
    alignItems: "center",
    justifyContent: "center",
  },
});
