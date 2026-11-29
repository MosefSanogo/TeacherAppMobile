import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Cake,
  CalendarDays,
  ChevronRight,
  FolderOpen,
  Hash,
  LogOut,
  LucideIcon,
  Mail,
  Phone,
  School,
  User,
  Users,
} from "lucide-react-native";
import { useCallback, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  AppHeader,
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  HeaderActions,
  IconBox,
  LoadingState,
  SectionHeader,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useMoi } from "@/context/EnfantContext";
import { useNotificationsSummary } from "@/hooks/use-notifications-summary";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import eleveService from "@/services/eleve.service";
import { formatJour } from "@/utils/date";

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

const MenuRow = ({
  icon,
  color,
  label,
  badge,
  onPress,
}: {
  icon: LucideIcon;
  color: string;
  label: string;
  badge?: number;
  onPress: () => void;
}) => (
  <Card onPress={onPress} style={styles.menuRow} accessibilityLabel={label}>
    <IconBox icon={icon} color={color} size={40} />
    <AppText weight="600" style={{ flex: 1 }}>
      {label}
    </AppText>
    {!!badge && badge > 0 && (
      <View style={styles.badge}>
        <AppText style={styles.badgeText}>{badge}</AppText>
      </View>
    )}
    <ChevronRight size={18} color={COLORS.textMuted} />
  </Card>
);

const EleveProfilScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userInfo, logout } = useAuth();
  const { moi, annee } = useMoi();
  const { messages, notifications } = useNotificationsSummary();
  const [ecole, setEcole] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const parents = useQuery({
    queryKey: ["eleve", "parents"],
    queryFn: () => eleveService.getParents(),
  });

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem("ecole")
        .then((v) => setEcole(v ?? ""))
        .catch(() => {});
    }, []),
  );

  const confirmLogout = () =>
    Alert.alert(
      "Se déconnecter ?",
      "Tu devras saisir à nouveau tes identifiants.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Se déconnecter",
          style: "destructive",
          onPress: async () => {
            setLoggingOut(true);
            await logout();
          },
        },
      ],
    );

  const fullName = `${userInfo?.prenom ?? ""} ${userInfo?.nom ?? ""}`.trim();

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: SIZES.space2XL }}
      >
        <AppHeader title="Mon profil" right={<HeaderActions />}>
          <View style={styles.identity}>
            <Avatar
              name={fullName || "?"}
              image={moi?.img ?? userInfo?.img}
              size={72}
            />
            <View style={{ flex: 1 }}>
              <AppText variant="title" color={COLORS.white} numberOfLines={2}>
                {fullName}
              </AppText>
              <View style={styles.role}>
                <AppText variant="caption" color={COLORS.white} weight="700">
                  Élève{moi?.classe ? ` · ${moi.classe}` : ""}
                </AppText>
              </View>
            </View>
          </View>
        </AppHeader>

        <View style={styles.body}>
          <SectionHeader title="Informations" />
          <Card style={{ paddingVertical: SIZES.spaceSM }}>
            <InfoRow
              icon={Hash}
              label="Matricule"
              value={moi?.matricule ?? userInfo?.matricule}
            />
            <InfoRow
              icon={User}
              label="Identifiant"
              value={userInfo?.username}
            />
            <InfoRow
              icon={Cake}
              label="Date de naissance"
              value={formatJour(moi?.dob ?? userInfo?.dob)}
            />
            <InfoRow icon={School} label="École" value={ecole} />
            <InfoRow
              icon={CalendarDays}
              label="Année scolaire"
              value={annee}
              last
            />
          </Card>

          <SectionHeader
            title={
              (parents.data?.length ?? 0) > 1 ? "Mes parents" : "Mon parent"
            }
          />
          {parents.isLoading ? (
            <LoadingState />
          ) : (parents.data ?? []).length === 0 ? (
            <Card>
              <EmptyState
                icon={Users}
                title="Aucun parent rattaché"
                message="Demande à l'administration d'enregistrer tes parents."
              />
            </Card>
          ) : (
            <View style={{ gap: SIZES.spaceSM }}>
              {(parents.data ?? []).map((p, cardIndex) => (
                <Card index={cardIndex} key={p.id} style={styles.parent}>
                  <Avatar name={`${p.prenom} ${p.nom}`} size={46} />
                  <View style={{ flex: 1 }}>
                    <AppText weight="700" numberOfLines={1}>
                      {p.prenom} {p.nom}
                    </AppText>
                    <AppText variant="caption" numberOfLines={1}>
                      {p.tel || p.email || "Coordonnées non renseignées"}
                    </AppText>
                  </View>
                  {!!p.tel && (
                    <Pressable
                      onPress={() =>
                        Linking.openURL(`tel:${p.tel!.replace(/\s/g, "")}`)
                      }
                      style={({ pressed }) => [
                        styles.call,
                        pressed && { opacity: 0.7 },
                      ]}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Appeler ${p.prenom}`}
                    >
                      <Phone size={18} color={COLORS.success} />
                    </Pressable>
                  )}
                </Card>
              ))}
            </View>
          )}

          <SectionHeader title="Raccourcis" />
          <View style={{ gap: SIZES.spaceSM }}>
            <MenuRow
              icon={FolderOpen}
              color={COLORS.warning}
              label="Mon dossier scolaire"
              onPress={() =>
                moi && navigation.navigate("EnfantDossier", { idE: moi.id })
              }
            />
            <MenuRow
              icon={Users}
              color={COLORS.secondary}
              label="Mes enseignants"
              onPress={() => navigation.navigate("EleveEnseignants")}
            />
            <MenuRow
              icon={Mail}
              color={COLORS.primary}
              label="Messages de l'administration"
              badge={messages}
              onPress={() => navigation.navigate("Messages")}
            />
            <MenuRow
              icon={Bell}
              color={COLORS.info}
              label="Notifications"
              badge={notifications}
              onPress={() => navigation.navigate("Notifications")}
            />
          </View>

          <Button
            title="Se déconnecter"
            icon={LogOut}
            variant="danger"
            onPress={confirmLogout}
            loading={loggingOut}
            style={{ marginTop: SIZES.spaceXL }}
          />
        </View>
      </ScrollView>
    </View>
  );
};

export default EleveProfilScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  identity: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceLG },
  role: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  body: { paddingHorizontal: SIZES.spaceLG },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingVertical: SIZES.spaceMD,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.surfaceMuted },
  parent: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceMD },
  call: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.successLight,
    alignItems: "center",
    justifyContent: "center",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    padding: SIZES.spaceMD,
  },
  badge: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 7,
    borderRadius: 12,
    backgroundColor: COLORS.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
});
