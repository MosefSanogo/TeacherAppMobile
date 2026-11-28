import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { Mail, MailOpen } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Card,
  Chips,
  EmptyState,
  IconBox,
  LoadingState,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import messageService, { MessageItem } from "@/services/message.service";
import { formatRelative } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

type Filter = "all" | "unread";

// "expediteur" peut être un nom ou un identifiant : on affiche un libellé lisible
export const senderLabel = (expediteur?: string | null) =>
  expediteur && isNaN(Number(expediteur)) ? expediteur : "Administration";

const MessagesScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>("all");

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["messages"],
    queryFn: () => messageService.getMessages(100, 0),
  });

  const unread = useMemo(() => (data ?? []).filter((m) => !m.lu).length, [data]);
  const list = useMemo(
    () => (data ?? []).filter((m) => filter === "all" || !m.lu),
    [data, filter],
  );

  const renderItem = ({ item }: { item: MessageItem }) => {
    const isUnread = !item.lu;
    return (
      <Card
        onPress={() => navigation.navigate("MessageDetail", { id: item.id })}
        highlighted={isUnread}
        accessibilityLabel={`${isUnread ? "Non lu, " : ""}${item.sujet}`}
        style={styles.card}
      >
        <View style={styles.row}>
          <IconBox
            icon={isUnread ? Mail : MailOpen}
            color={isUnread ? COLORS.primary : COLORS.textMuted}
            size={44}
          />
          <View style={{ flex: 1 }}>
            <View style={styles.topLine}>
              <AppText
                variant="caption"
                weight="700"
                color={isUnread ? COLORS.primary : COLORS.textSecondary}
                numberOfLines={1}
                style={{ flex: 1 }}
              >
                {senderLabel(item.expediteur)}
              </AppText>
              <AppText variant="caption">{formatRelative(item.created_at)}</AppText>
            </View>
            <AppText
              variant="subtitle"
              weight={isUnread ? "700" : "600"}
              numberOfLines={1}
              style={{ marginTop: 2 }}
            >
              {item.sujet}
            </AppText>
            {!!item.apercu && (
              <AppText variant="caption" numberOfLines={2} style={{ marginTop: 4 }}>
                {item.apercu}
              </AppText>
            )}
          </View>
          {isUnread && <View style={styles.dot} />}
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader
        title="Messages"
        subtitle={
          unread > 0
            ? `${unread} message(s) non lu(s)`
            : "Messages de l'administration"
        }
        onBack={() => navigation.goBack()}
      >
        <Chips<Filter>
          onDark
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Tous", count: data?.length ?? 0 },
            { value: "unread", label: "Non lus", count: unread },
          ]}
        />
      </AppHeader>

      {isError ? (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <FlatList
          data={list}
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
            <AppText variant="caption" style={styles.info}>
              Ces messages sont envoyés par l&apos;administration. Vous pouvez
              les lire mais pas y répondre.
            </AppText>
          }
          ListEmptyComponent={
            isLoading ? (
              <LoadingState label="Chargement des messages..." />
            ) : (
              <EmptyState
                icon={Mail}
                title={filter === "unread" ? "Tout est lu" : "Aucun message"}
                message={
                  filter === "unread"
                    ? "Vous avez lu tous vos messages."
                    : "Les messages de l'administration apparaîtront ici."
                }
              />
            )
          }
        />
      )}
    </View>
  );
};

export default MessagesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceMD },
  info: { marginBottom: SIZES.spaceXS, lineHeight: 18 },
  card: { padding: SIZES.spaceMD },
  row: { flexDirection: "row", gap: SIZES.spaceMD, alignItems: "flex-start" },
  topLine: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceSM },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginTop: 4,
  },
});
