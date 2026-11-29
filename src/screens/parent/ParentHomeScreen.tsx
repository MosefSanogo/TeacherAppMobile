import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  BarChart3,
  ChevronRight,
  FolderOpen,
  LucideIcon,
  Mail,
  Users,
  Wallet,
} from "lucide-react-native";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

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
  StatusPill,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useEnfants } from "@/context/EnfantContext";
import { useNotificationsSummary } from "@/hooks/use-notifications-summary";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import { Enfant } from "@/services/parent.service";
import { greeting } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

const Shortcut = ({
  icon: Icon,
  label,
  color,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  color: string;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.shortcut, pressed && { opacity: 0.75 }]}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <Icon size={18} color={color} />
    <AppText variant="caption" weight="700" color={COLORS.text}>
      {label}
    </AppText>
  </Pressable>
);

const ParentHomeScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userInfo } = useAuth();
  const { enfants, selectEnfant, annee, query } = useEnfants();
  const { messages } = useNotificationsSummary();

  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const fullName = `${userInfo?.prenom ?? ""} ${userInfo?.nom ?? ""}`.trim();

  const openTab = (e: Enfant, screen: "Notes" | "Paiements") => {
    selectEnfant(e.id);
    navigation.navigate("MainTabs", { screen });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: SIZES.space2XL }}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              query.refetch();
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
            <Avatar name={fullName || "?"} size={48} />
            <View style={{ flex: 1 }}>
              <AppText weight="700" color={COLORS.white} numberOfLines={1}>
                {fullName}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.85)">
                {query.isLoading
                  ? "Chargement..."
                  : enfants.length === 0
                    ? "Aucun enfant rattaché"
                    : `${enfants.length} enfant${enfants.length > 1 ? "s" : ""} suivi${enfants.length > 1 ? "s" : ""}`}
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
            title={enfants.length > 1 ? "Mes enfants" : "Mon enfant"}
            subtitle="Touchez une carte pour ouvrir le dossier"
          />

          {query.isError ? (
            <Card>
              <ErrorState
                isNetworkError={isNetworkError(query.error)}
                message={getErrorMessage(query.error)}
                onRetry={() => query.refetch()}
              />
            </Card>
          ) : query.isLoading || !annee ? (
            <LoadingState label="Chargement de vos enfants..." />
          ) : enfants.length === 0 ? (
            <Card>
              <EmptyState
                icon={Users}
                title="Aucun enfant rattaché"
                message="Contactez l'administration de l'école pour rattacher vos enfants à votre compte."
              />
            </Card>
          ) : (
            <View style={{ gap: SIZES.spaceMD }}>
              {enfants.map((e, cardIndex) => (
                <Card index={cardIndex}
                  key={e.id}
                  onPress={() =>
                    navigation.navigate("EnfantDossier", { idE: e.id })
                  }
                  accessibilityLabel={`Dossier de ${e.prenom} ${e.nom}`}
                >
                  <View style={styles.childTop}>
                    <Avatar
                      name={`${e.prenom} ${e.nom}`}
                      image={e.img}
                      size={56}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="subtitle" numberOfLines={1}>
                        {e.prenom} {e.nom}
                      </AppText>
                      <AppText variant="caption" numberOfLines={1}>
                        {e.classe
                          ? `Classe de ${e.classe}`
                          : "Classe non renseignée"}
                        {e.matricule ? ` · ${e.matricule}` : ""}
                      </AppText>
                      {!!e.statut && (
                        <View style={{ marginTop: 4 }}>
                          <StatusPill label={e.statut} tone="primary" />
                        </View>
                      )}
                    </View>
                    <ChevronRight size={20} color={COLORS.textMuted} />
                  </View>

                  <View style={styles.shortcuts}>
                    <Shortcut
                      icon={BarChart3}
                      label="Notes"
                      color={COLORS.purple}
                      onPress={() => openTab(e, "Notes")}
                    />
                    <Shortcut
                      icon={Wallet}
                      label="Paiements"
                      color={COLORS.success}
                      onPress={() => openTab(e, "Paiements")}
                    />
                    <Shortcut
                      icon={FolderOpen}
                      label="Dossier"
                      color={COLORS.warning}
                      onPress={() =>
                        navigation.navigate("EnfantDossier", { idE: e.id })
                      }
                    />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default ParentHomeScreen;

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
  childTop: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceMD },
  shortcuts: {
    flexDirection: "row",
    gap: SIZES.spaceSM,
    marginTop: SIZES.spaceMD,
    paddingTop: SIZES.spaceMD,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  shortcut: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.surfaceMuted,
  },
});
