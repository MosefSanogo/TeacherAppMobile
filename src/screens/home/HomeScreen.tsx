import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  FileText,
  LucideIcon,
  Mail,
  UserCheck,
  Wallet,
} from "lucide-react-native";
import { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import CourseCard from "@/components/CourseCard";
import { OfflineSyncStatus } from "@/components/OfflineSyncStatus";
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
import { useAuth } from "@/context/AuthContext";
import { useAnneeScolaire } from "@/hooks/use-annee-scolaire";
import { useNotificationsSummary } from "@/hooks/use-notifications-summary";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import emploiService from "@/services/emploi.service";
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

const HomeScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const annee = useAnneeScolaire();
  const { userInfo } = useAuth();
  const { messages } = useNotificationsSummary();

  const {
    data: planningData,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["planningToday", userInfo?.id, annee],
    queryFn: () => emploiService.getTodayEmploi(Number(userInfo?.id), annee),
    enabled: !!userInfo?.id && !!annee,
  });

  const cours = useMemo(
    () =>
      [...(planningData ?? [])].sort((a: any, b: any) =>
        String(a.heure_debut).localeCompare(String(b.heure_debut)),
      ),
    [planningData],
  );

  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const actions: Action[] = [
    {
      title: "Évaluation",
      subtitle: "Créer et noter",
      icon: ClipboardList,
      color: COLORS.primary,
      onPress: () => navigation.navigate("Evaluations"),
    },
    {
      title: "Présences",
      subtitle: "Faire l'appel",
      icon: UserCheck,
      color: COLORS.success,
      onPress: () => navigation.navigate("Presences"),
    },
    {
      title: "Compositions",
      subtitle: "Saisir les notes",
      icon: FileText,
      color: COLORS.secondary,
      onPress: () => navigation.navigate("Compositions"),
    },
    {
      title: "Résultats",
      subtitle: "Notes des élèves",
      icon: BarChart3,
      color: COLORS.purple,
      onPress: () => navigation.navigate("Resultats"),
    },
    {
      title: "Demande",
      subtitle: "Absence, document…",
      icon: FilePlus2,
      color: COLORS.warning,
      onPress: () => navigation.navigate("NouvelleDemande"),
    },
    {
      title: "Paie",
      subtitle: "Historique",
      icon: Wallet,
      color: COLORS.danger,
      onPress: () => navigation.navigate("HistoriquePaie"),
    },
  ];

  const fullName = `${userInfo?.prenom ?? ""} ${userInfo?.nom ?? ""}`.trim();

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
          eyebrow={today.charAt(0).toUpperCase() + today.slice(1)}
          title={`${greeting()}, ${userInfo?.prenom ?? ""}`}
          subtitle={annee ? `Année scolaire ${annee}` : undefined}
          right={<HeaderActions />}
        >
          <View style={styles.summary}>
            <Avatar name={fullName || "?"} image={userInfo?.img} size={48} />
            <View style={{ flex: 1 }}>
              <AppText weight="700" color={COLORS.white} numberOfLines={1}>
                {fullName}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.85)">
                {isLoading
                  ? "Chargement de votre journée..."
                  : cours.length === 0
                    ? "Aucun cours aujourd'hui"
                    : `${cours.length} cours aujourd'hui`}
              </AppText>
            </View>
          </View>
        </AppHeader>

        <View style={styles.body}>
          {/* saisies hors ligne en attente d'envoi ou refusées */}
          <OfflineSyncStatus />

          {messages > 0 && (
            <Pressable
              onPress={() => navigation.navigate("Messages")}
              style={({ pressed }) => [styles.alert, pressed && { opacity: 0.85 }]}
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
            subtitle="Votre emploi du temps du jour"
            actionLabel="Semaine"
            onAction={() => navigation.navigate("MainTabs", { screen: "Planning" })}
          />

          {isError ? (
            <Card>
              <ErrorState
                isNetworkError={isNetworkError(error)}
                message={getErrorMessage(error)}
                onRetry={() => refetch()}
              />
            </Card>
          ) : isLoading || !annee ? (
            <LoadingState label="Chargement du planning..." />
          ) : cours.length === 0 ? (
            <Card>
              <EmptyState
                icon={CalendarDays}
                title="Pas de cours aujourd'hui"
                message="Profitez-en pour préparer vos évaluations."
              />
            </Card>
          ) : (
            <View style={{ gap: SIZES.spaceMD }}>
              {cours.map((item: any, i: number) => (
                <CourseCard
                  key={item.id ?? i}
                  matiere={item.matiere}
                  classe={item.nom_classe}
                  heureDebut={item.heure_debut}
                  heureFin={item.heure_fin}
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

export default HomeScreen;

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
