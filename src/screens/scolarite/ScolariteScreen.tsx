import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  ChevronRight,
  ClipboardList,
  FileText,
  GraduationCap,
  LucideIcon,
  UserCheck,
  Users,
} from "lucide-react-native";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Card,
  EmptyState,
  HeaderActions,
  IconBox,
  LoadingState,
  SectionHeader,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import affectationService from "@/services/affectation.service";
import { colorFor } from "@/utils/color";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

type Module = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  route: "Evaluations" | "Compositions" | "Presences" | "Resultats";
};

const MODULES: Module[] = [
  {
    title: "Évaluations",
    subtitle: "Créer un contrôle puis saisir les notes",
    icon: ClipboardList,
    color: COLORS.primary,
    route: "Evaluations",
  },
  {
    title: "Compositions",
    subtitle: "Notes des examens de l'administration",
    icon: FileText,
    color: COLORS.secondary,
    route: "Compositions",
  },
  {
    title: "Présences",
    subtitle: "Faire l'appel de votre classe",
    icon: UserCheck,
    color: COLORS.success,
    route: "Presences",
  },
  {
    title: "Résultats",
    subtitle: "Consulter et corriger les notes",
    icon: BarChart3,
    color: COLORS.purple,
    route: "Resultats",
  },
];

const ScolariteScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userInfo } = useAuth();
  const id = Number(userInfo?.id);

  const {
    data: affectations,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["affectations", id],
    queryFn: () => affectationService.getAffectations(id),
    enabled: !!userInfo?.id,
  });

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
          title="Scolarité"
          subtitle="Notes, présences et résultats"
          right={<HeaderActions />}
        />

        <View style={styles.body}>
          <SectionHeader title="Que voulez-vous faire ?" />
          <View style={{ gap: SIZES.spaceMD }}>
            {MODULES.map((m, cardIndex) => (
              <Card index={cardIndex}
                key={m.route}
                onPress={() => navigation.navigate(m.route)}
                style={styles.module}
                accessibilityLabel={m.title}
              >
                <IconBox icon={m.icon} color={m.color} size={48} />
                <View style={{ flex: 1 }}>
                  <AppText variant="subtitle">{m.title}</AppText>
                  <AppText variant="caption">{m.subtitle}</AppText>
                </View>
                <ChevronRight size={20} color={COLORS.textMuted} />
              </Card>
            ))}
          </View>

          <SectionHeader
            title="Mes classes"
            subtitle={
              affectations?.length
                ? `${affectations.length} affectation(s)`
                : undefined
            }
          />

          {isError ? (
            <Card>
              <ErrorState
                isNetworkError={isNetworkError(error)}
                message={getErrorMessage(error)}
                onRetry={() => refetch()}
              />
            </Card>
          ) : isLoading ? (
            <LoadingState label="Chargement de vos classes..." />
          ) : !affectations || affectations.length === 0 ? (
            <Card>
              <EmptyState
                icon={GraduationCap}
                title="Aucune classe"
                message="Vous n'avez pas encore de classe affectée. Contactez l'administration."
              />
            </Card>
          ) : (
            <View style={styles.classes}>
              {affectations.map((a) => {
                const color = colorFor(a.matiere);
                return (
                  <View key={`${a.idC}-${a.matiere}`} style={styles.classItem}>
                    <Card
                      onPress={() =>
                        navigation.navigate("Classes", {
                          classe: { id: a.idC, nom: a.name, matiere: a.matiere },
                        })
                      }
                      style={styles.classCard}
                      accessibilityLabel={`${a.name}, ${a.matiere}`}
                    >
                      <IconBox icon={Users} color={color} size={40} />
                      <AppText variant="subtitle" numberOfLines={1}>
                        {a.name}
                      </AppText>
                      <View style={[styles.tag, { backgroundColor: `${color}1A` }]}>
                        <AppText
                          style={styles.tagText}
                          color={color}
                          numberOfLines={1}
                        >
                          {a.matiere}
                        </AppText>
                      </View>
                      {!!a.niveau && (
                        <AppText variant="caption" numberOfLines={1}>
                          {a.niveau}
                        </AppText>
                      )}
                    </Card>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default ScolariteScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { paddingHorizontal: SIZES.spaceLG },
  module: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceMD },
  classes: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  classItem: { width: "50%", padding: 6 },
  classCard: { gap: SIZES.spaceSM, minHeight: 150 },
  tag: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: "100%",
  },
  tagText: { fontSize: 12, fontWeight: "700" },
});
