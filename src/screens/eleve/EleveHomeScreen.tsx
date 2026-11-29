import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  FolderOpen,
  LucideIcon,
  Mail,
  UserRound,
  Users,
  Wallet,
} from "lucide-react-native";
import { useMemo } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import CourseCard from "@/components/CourseCard";
import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Avatar,
  Card,
  EmptyState,
  HeaderActions,
  IconBox,
  LoadingState,
  SectionHeader,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useMoi } from "@/context/EnfantContext";
import { useNotificationsSummary } from "@/hooks/use-notifications-summary";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import eleveService from "@/services/eleve.service";
import { greeting } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

type Action = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  onPress: () => void;
};

const QuickAction = ({ title, subtitle, icon, color, onPress }: Action) => (
  <Card onPress={onPress} style={styles.action} accessibilityLabel={title}>
    <IconBox icon={icon} color={color} size={46} />
    <View>
      <AppText variant="subtitle" numberOfLines={1}>
        {title}
      </AppText>
      <AppText variant="caption" numberOfLines={1}>
        {subtitle}
      </AppText>
    </View>
  </Card>
);

// Jour courant au format MySQL DAYOFWEEK (1 = dimanche)
const todayDow = () => new Date().getDay() + 1;

const EleveHomeScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { moi, annee, query } = useMoi();
  const { messages } = useNotificationsSummary();

  const emploi = useQuery({
    queryKey: ["eleve", "emploi", annee],
    queryFn: () => eleveService.getEmploi(annee),
    enabled: !!annee,
  });

  const cours = useMemo(
    () =>
      (emploi.data ?? [])
        .filter((c) => Number(c.jour) === todayDow())
        .sort((a, b) =>
          String(a.heure_debut).localeCompare(String(b.heure_debut)),
        ),
    [emploi.data],
  );

  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const fullName = moi ? `${moi.prenom} ${moi.nom}` : "";

  const actions: Action[] = [
    {
      title: "Mes notes",
      subtitle: "Notes et moyennes",
      icon: BarChart3,
      color: COLORS.purple,
      onPress: () => navigation.navigate("MainTabs", { screen: "Notes" }),
    },
    {
      title: "Emploi du temps",
      subtitle: "Cours de la semaine",
      icon: CalendarDays,
      color: COLORS.primary,
      onPress: () => navigation.navigate("MainTabs", { screen: "Planning" }),
    },
    {
      title: "Enseignants",
      subtitle: "Mes professeurs",
      icon: Users,
      color: COLORS.secondary,
      onPress: () => navigation.navigate("EleveEnseignants"),
    },
    {
      title: "Paiements",
      subtitle: "Scolarité",
      icon: Wallet,
      color: COLORS.success,
      onPress: () => navigation.navigate("MainTabs", { screen: "Paiements" }),
    },
    {
      title: "Mon dossier",
      subtitle: "Absences, inscriptions",
      icon: FolderOpen,
      color: COLORS.warning,
      onPress: () =>
        moi && navigation.navigate("EnfantDossier", { idE: moi.id }),
    },
    {
      title: "Mon profil",
      subtitle: "Infos et parents",
      icon: UserRound,
      color: COLORS.info,
      onPress: () => navigation.navigate("MainTabs", { screen: "Profile" }),
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: SIZES.space2XL }}
        refreshControl={
          <RefreshControl
            refreshing={emploi.isRefetching || query.isRefetching}
            onRefresh={() => {
              emploi.refetch();
              query.refetch();
            }}
            colors={[COLORS.primary]}
            tintColor={COLORS.white}
          />
        }
      >
        <AppHeader
          eyebrow={today.charAt(0).toUpperCase() + today.slice(1)}
          title={`${greeting()}, ${moi?.prenom ?? ""}`}
          subtitle={annee ? `Année scolaire ${annee}` : undefined}
          right={<HeaderActions />}
        >
          <View style={styles.summary}>
            <Avatar name={fullName || "?"} image={moi?.img} size={48} />
            <View style={{ flex: 1 }}>
              <AppText weight="700" color={COLORS.white} numberOfLines={1}>
                {fullName}
              </AppText>
              <AppText
                variant="caption"
                color="rgba(255,255,255,0.85)"
                numberOfLines={1}
              >
                {moi?.classe
                  ? `Classe de ${moi.classe}`
                  : "Classe non renseignée"}
                {moi?.matricule ? ` · ${moi.matricule}` : ""}
              </AppText>
            </View>
          </View>
        </AppHeader>

        <View style={styles.body}>
          {messages > 0 && (
            <Pressable
              onPress={() => navigation.navigate("Messages")}
              style={({ pressed }) => [
                styles.alert,
                pressed && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
            >
              <IconBox icon={Mail} color={COLORS.white} size={40} solid />
              <View style={{ flex: 1 }}>
                <AppText weight="700" color={COLORS.primaryDark}>
                  {messages} nouveau{messages > 1 ? "x" : ""} message
                  {messages > 1 ? "s" : ""}
                </AppText>
                <AppText variant="caption" color={COLORS.primary}>
                  De la part de l&apos;administration
                </AppText>
              </View>
              <ChevronRight size={20} color={COLORS.primary} />
            </Pressable>
          )}

          <SectionHeader
            title="Aujourd'hui"
            subtitle="Tes cours du jour"
            actionLabel="Semaine"
            onAction={() =>
              navigation.navigate("MainTabs", { screen: "Planning" })
            }
          />

          {emploi.isError ? (
            <Card>
              <ErrorState
                isNetworkError={isNetworkError(emploi.error)}
                message={getErrorMessage(emploi.error)}
                onRetry={() => emploi.refetch()}
              />
            </Card>
          ) : emploi.isLoading || !annee ? (
            <LoadingState label="Chargement des cours..." />
          ) : cours.length === 0 ? (
            <Card>
              <EmptyState
                icon={CalendarDays}
                title="Pas de cours aujourd'hui"
                message="Profites-en pour réviser tes leçons."
              />
            </Card>
          ) : (
            <View style={{ gap: SIZES.spaceMD }}>
              {cours.map((c) => (
                <CourseCard
                  key={c.id}
                  matiere={c.matiere}
                  classe={c.enseignant ?? "Enseignant non renseigné"}
                  metaIcon={UserRound}
                  heureDebut={c.heure_debut}
                  heureFin={c.heure_fin}
                  isToday
                />
              ))}
            </View>
          )}

          <SectionHeader title="Accès rapide" />
          <View style={styles.grid}>
            {actions.map((action) => (
              <View key={action.title} style={styles.gridItem}>
                <QuickAction {...action} />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default EleveHomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusLG,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  body: { paddingHorizontal: SIZES.spaceLG },
  alert: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    marginTop: SIZES.spaceLG,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusLG,
    backgroundColor: COLORS.primaryLight,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  gridItem: { width: "50%", padding: 6 },
  action: { gap: SIZES.spaceMD, minHeight: 124 },
});
