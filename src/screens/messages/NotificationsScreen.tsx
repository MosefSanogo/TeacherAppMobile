import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bell,
  BadgeCheck,
  CheckCheck,
  FileText,
  Trophy,
  UserX,
  LucideIcon,
  Mail,
  Wallet,
} from "lucide-react-native";
import { useMemo } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Button,
  Card,
  EmptyState,
  IconBox,
  LoadingState,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { SUMMARY_KEY } from "@/hooks/use-notifications-summary";
import { openLien } from "@/navigation/openLien";
import notificationService, {
  NotificationItem,
} from "@/services/notification.service";
import { formatRelative } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";
import { showToast } from "@/utils/toast";

// Icône et couleur selon le type de notification
const TYPE_STYLE: Record<string, { icon: LucideIcon; color: string }> = {
  dossier: { icon: BadgeCheck, color: COLORS.success },
  demande: { icon: FileText, color: COLORS.warning },
  paiement: { icon: Wallet, color: COLORS.purple },
  message: { icon: Mail, color: COLORS.primary },
  note: { icon: BarChart3, color: COLORS.purple },
  compo: { icon: Trophy, color: COLORS.warning },
  absence: { icon: UserX, color: COLORS.danger },
};
const styleFor = (type?: string) =>
  TYPE_STYLE[String(type ?? "").toLowerCase()] ?? {
    icon: Bell,
    color: COLORS.info,
  };

const NotificationsScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationService.getNotifications(100, 0),
  });

  const unread = useMemo(() => (data ?? []).filter((n) => !n.lu).length, [data]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
  };

  const readOne = useMutation({
    mutationFn: (id: number) => notificationService.markAsRead(id),
    onSuccess: refresh,
  });

  const readAll = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      refresh();
      showToast("Toutes les notifications sont lues");
    },
    onError: (e) => showToast(getErrorMessage(e)),
  });

  const handlePress = (item: NotificationItem) => {
    if (!item.lu) readOne.mutate(item.id);
    openLien(item.lien);
  };

  const renderItem = ({ item }: { item: NotificationItem }) => {
    const { icon, color } = styleFor(item.type);
    const isUnread = !item.lu;
    return (
      <Card
        onPress={() => handlePress(item)}
        highlighted={isUnread}
        style={styles.card}
        accessibilityLabel={`${isUnread ? "Non lue, " : ""}${item.texte}`}
      >
        <View style={styles.row}>
          <IconBox icon={icon} color={color} size={42} />
          <View style={{ flex: 1 }}>
            <AppText weight={isUnread ? "700" : "500"} style={{ lineHeight: 21 }}>
              {item.texte}
            </AppText>
            <AppText variant="caption" style={{ marginTop: 4 }}>
              {formatRelative(item.created_at)}
            </AppText>
          </View>
          {isUnread && <View style={styles.dot} />}
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} non lue(s)` : "Vous êtes à jour"}
        onBack={() => navigation.goBack()}
      />

      {isError ? (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + SIZES.spaceXL },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListHeaderComponent={
            unread > 0 ? (
              <Button
                title="Tout marquer comme lu"
                icon={CheckCheck}
                variant="secondary"
                compact
                loading={readAll.isPending}
                onPress={() => readAll.mutate()}
                style={{ alignSelf: "flex-end" }}
              />
            ) : undefined
          }
          ListEmptyComponent={
            isLoading ? (
              <LoadingState label="Chargement des notifications..." />
            ) : (
              <EmptyState
                icon={Bell}
                title="Aucune notification"
                message="Vos nouvelles notes, absences et réponses de l'administration apparaîtront ici."
              />
            )
          }
        />
      )}
    </View>
  );
};

export default NotificationsScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceMD },
  card: { padding: SIZES.spaceMD },
  row: { flexDirection: "row", gap: SIZES.spaceMD, alignItems: "flex-start" },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginTop: 6,
  },
});
