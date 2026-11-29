import { useNavigation } from "@react-navigation/native";
import { Bell, Mail } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { COLORS } from "@/constants/theme";
import { useNotificationsSummary } from "@/hooks/use-notifications-summary";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

const CountBadge = ({ count }: { count: number }) =>
  count > 0 ? (
    <View style={styles.badge}>
      <AppText style={styles.badgeText}>{count > 99 ? "99+" : count}</AppText>
    </View>
  ) : null;

// Boutons "messages" et "notifications" avec le nombre de non lus
export function HeaderActions() {
  const navigation = useNavigation<any>();
  const { messages, notifications } = useNotificationsSummary();

  return (
    <>
      <PressableScale
        onPress={() => navigation.navigate("Messages")}
        style={styles.button}
        scaleTo={0.9}
        accessibilityRole="button"
        accessibilityLabel={`Messages, ${messages} non lu(s)`}
        hitSlop={6}
      >
        <Mail size={21} color={COLORS.white} />
        <CountBadge count={messages} />
      </PressableScale>
      <PressableScale
        onPress={() => navigation.navigate("Notifications")}
        style={styles.button}
        scaleTo={0.9}
        accessibilityRole="button"
        accessibilityLabel={`Notifications, ${notifications} non lue(s)`}
        hitSlop={6}
      >
        <Bell size={21} color={COLORS.white} />
        <CountBadge count={notifications} />
      </PressableScale>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.7 },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: COLORS.danger,
    borderWidth: 2,
    borderColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 13,
  },
});
