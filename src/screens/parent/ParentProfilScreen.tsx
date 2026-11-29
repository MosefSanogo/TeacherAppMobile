import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  LogOut,
  LucideIcon,
  Mail,
  Phone,
  School,
  User,
} from "lucide-react-native";
import { useCallback, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

import {
  AppHeader,
  AppText,
  Avatar,
  Button,
  Card,
  HeaderActions,
  IconBox,
  SectionHeader,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useEnfants } from "@/context/EnfantContext";
import { useNotificationsSummary } from "@/hooks/use-notifications-summary";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";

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

const ParentProfilScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userInfo, logout } = useAuth();
  const { enfants, annee } = useEnfants();
  const { messages, notifications } = useNotificationsSummary();
  const [ecole, setEcole] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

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
      "Vous devrez saisir à nouveau vos identifiants.",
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
            <Avatar name={fullName || "?"} size={72} />
            <View style={{ flex: 1 }}>
              <AppText variant="title" color={COLORS.white} numberOfLines={2}>
                {fullName}
              </AppText>
              <View style={styles.role}>
                <AppText variant="caption" color={COLORS.white} weight="700">
                  Parent · {enfants.length} enfant
                  {enfants.length > 1 ? "s" : ""}
                </AppText>
              </View>
            </View>
          </View>
        </AppHeader>

        <View style={styles.body}>
          <SectionHeader title="Informations" />
          <Card style={{ paddingVertical: SIZES.spaceSM }}>
            <InfoRow
              icon={User}
              label="Identifiant"
              value={userInfo?.username}
            />
            <InfoRow icon={Phone} label="Téléphone" value={userInfo?.tel} />
            <InfoRow icon={Mail} label="E-mail" value={userInfo?.email} />
            <InfoRow icon={School} label="École" value={ecole} />
            <InfoRow
              icon={CalendarDays}
              label="Année scolaire"
              value={annee}
              last
            />
          </Card>

          <SectionHeader title="Raccourcis" />
          <View style={{ gap: SIZES.spaceSM }}>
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

          <AppText
            variant="caption"
            center
            style={{ marginTop: SIZES.spaceLG }}
          >
            Une information est incorrecte ? Contactez l&apos;administration de
            l&apos;école.
          </AppText>

          <Button
            title="Se déconnecter"
            icon={LogOut}
            variant="danger"
            onPress={confirmLogout}
            loading={loggingOut}
            style={{ marginTop: SIZES.spaceLG }}
          />
        </View>
      </ScrollView>
    </View>
  );
};

export default ParentProfilScreen;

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
