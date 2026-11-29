import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Cake,
  CalendarCheck,
  ChevronRight,
  GraduationCap,
  Hash,
  LucideIcon,
  MapPin,
  User,
  UserX,
  Wallet,
} from "lucide-react-native";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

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
  StatusPill,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useEnfants } from "@/context/EnfantContext";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import { formatJour } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

const InfoRow = ({
  icon,
  label,
  value,
  last,
}: {
  icon: LucideIcon;
  label: string;
  value?: string | null;
  last?: boolean;
}) => (
  <View style={[styles.row, !last && styles.rowBorder]}>
    <IconBox icon={icon} color={COLORS.primary} size={38} />
    <View style={{ flex: 1 }}>
      <AppText variant="caption">{label}</AppText>
      <AppText weight="600" numberOfLines={1}>
        {value || "Non renseigné"}
      </AppText>
    </View>
  </View>
);

export default function EnfantDossierScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { idE } =
    useRoute<RouteProp<RootStackParamList, "EnfantDossier">>().params;
  const { enfants, selectEnfant, annee, api, scope } = useEnfants();
  const enfant = enfants.find((e) => e.id === idE);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: [scope, "dossier", idE, annee],
    queryFn: () => api.getDossier(idE, annee),
    enabled: !!annee,
  });

  const eleve = data?.eleve;
  const fullName = eleve
    ? `${eleve.prenom} ${eleve.nom}`
    : enfant
      ? `${enfant.prenom} ${enfant.nom}`
      : "Dossier";

  const absences = (data?.absences ?? []).filter((a) =>
    String(a.type).toLowerCase().startsWith("abs"),
  );
  const retards = (data?.absences ?? []).filter((a) =>
    String(a.type).toLowerCase().startsWith("ret"),
  );

  const openTab = (screen: "Notes" | "Paiements") => {
    selectEnfant(idE);
    navigation.navigate("MainTabs", { screen });
  };

  const body = () => {
    if (isLoading || !annee)
      return <LoadingState label="Chargement du dossier..." />;
    if (isError) {
      return (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      );
    }
    if (!data || !eleve) return null;

    return (
      <>
        <View style={styles.stats}>
          <Card style={styles.stat}>
            <AppText style={styles.statValue} color={COLORS.danger}>
              {absences.length}
            </AppText>
            <AppText variant="caption">Absence(s)</AppText>
          </Card>
          <Card style={styles.stat}>
            <AppText style={styles.statValue} color={COLORS.warning}>
              {retards.length}
            </AppText>
            <AppText variant="caption">Retard(s)</AppText>
          </Card>
          <Card style={styles.stat}>
            <AppText style={styles.statValue} color={COLORS.primary}>
              {data.inscriptions.length}
            </AppText>
            <AppText variant="caption">Année(s)</AppText>
          </Card>
        </View>

        <SectionHeader title="Accès rapide" />
        <View style={{ gap: SIZES.spaceSM }}>
          <Card onPress={() => openTab("Notes")} style={styles.menu}>
            <IconBox icon={BarChart3} color={COLORS.purple} size={40} />
            <AppText weight="600" style={{ flex: 1 }}>
              Notes et moyennes
            </AppText>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </Card>
          <Card onPress={() => openTab("Paiements")} style={styles.menu}>
            <IconBox icon={Wallet} color={COLORS.success} size={40} />
            <AppText weight="600" style={{ flex: 1 }}>
              Paiements de scolarité
            </AppText>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </Card>
        </View>

        <SectionHeader title="Informations" />
        <Card style={{ paddingVertical: SIZES.spaceSM }}>
          <InfoRow icon={Hash} label="Matricule" value={data.matricule} />
          <InfoRow icon={User} label="Sexe" value={eleve.sexe} />
          <InfoRow
            icon={Cake}
            label="Date de naissance"
            value={formatJour(eleve.dob)}
          />
          <InfoRow icon={MapPin} label="Lieu de naissance" value={eleve.pob} />
          <InfoRow
            icon={CalendarCheck}
            label="Admission"
            value={eleve.date}
            last
          />
        </Card>

        <SectionHeader title="Scolarité" subtitle="Inscriptions par année" />
        {data.inscriptions.length === 0 ? (
          <Card>
            <EmptyState icon={GraduationCap} title="Aucune inscription" />
          </Card>
        ) : (
          <Card style={{ paddingVertical: SIZES.spaceSM }}>
            {data.inscriptions.map((i, index) => (
              <View
                key={i.id}
                style={[
                  styles.row,
                  index < data.inscriptions.length - 1 && styles.rowBorder,
                ]}
              >
                <IconBox
                  icon={GraduationCap}
                  color={COLORS.secondary}
                  size={38}
                />
                <View style={{ flex: 1 }}>
                  <AppText weight="700">
                    {i.classe ?? "Classe inconnue"}
                  </AppText>
                  <AppText variant="caption">
                    {i.annee}
                    {i.niveau ? ` · ${i.niveau}` : ""}
                  </AppText>
                </View>
                {!!i.statut && <StatusPill label={i.statut} tone="neutral" />}
              </View>
            ))}
          </Card>
        )}

        <SectionHeader
          title="Absences et retards"
          subtitle={`Année ${annee}`}
        />
        {data.absences.length === 0 ? (
          <Card>
            <EmptyState
              icon={CalendarCheck}
              title="Aucune absence"
              message="Aucune absence ni retard enregistré cette année."
            />
          </Card>
        ) : (
          <Card style={{ paddingVertical: SIZES.spaceSM }}>
            {data.absences.map((a, index) => {
              const retard = String(a.type).toLowerCase().startsWith("ret");
              return (
                <View
                  key={a.id}
                  style={[
                    styles.row,
                    index < data.absences.length - 1 && styles.rowBorder,
                  ]}
                >
                  <IconBox
                    icon={UserX}
                    color={retard ? COLORS.warning : COLORS.danger}
                    size={38}
                  />
                  <View style={{ flex: 1 }}>
                    <AppText weight="600">{a.matiere}</AppText>
                    <AppText variant="caption">{formatJour(a.date)}</AppText>
                  </View>
                  <StatusPill
                    label={retard ? "Retard" : "Absent"}
                    tone={retard ? "warning" : "danger"}
                  />
                </View>
              );
            })}
          </Card>
        )}
      </>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: SIZES.space2XL }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            colors={[COLORS.primary]}
            tintColor={COLORS.white}
          />
        }
      >
        <AppHeader
          title={scope === "eleve" ? "Mon dossier" : "Dossier"}
          onBack={() => navigation.goBack()}
        >
          <View style={styles.identity}>
            <Avatar
              name={fullName}
              image={eleve?.img ?? enfant?.img}
              size={72}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="title" color={COLORS.white} numberOfLines={2}>
                {fullName}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.85)">
                {enfant?.classe
                  ? `Classe de ${enfant.classe}`
                  : "Classe non renseignée"}
                {annee ? ` · ${annee}` : ""}
              </AppText>
              {!!eleve?.statut && (
                <View style={styles.tag}>
                  <AppText variant="caption" color={COLORS.white} weight="700">
                    {eleve.statut}
                  </AppText>
                </View>
              )}
            </View>
          </View>
        </AppHeader>
        <View style={styles.body}>{body()}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { paddingHorizontal: SIZES.spaceLG },
  identity: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceLG },
  tag: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  stats: { flexDirection: "row", gap: SIZES.spaceSM, marginTop: SIZES.spaceLG },
  stat: { flex: 1, alignItems: "center", paddingVertical: SIZES.spaceMD },
  statValue: { fontSize: 24, fontWeight: "800" },
  menu: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingVertical: SIZES.spaceMD,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.surfaceMuted },
});
