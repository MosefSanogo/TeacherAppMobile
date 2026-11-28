import { useNavigation, useRoute } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Clock, Lock } from "lucide-react-native";
import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import { AppHeader, AppText, Card, IconBox, LoadingState } from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { SUMMARY_KEY } from "@/hooks/use-notifications-summary";
import messageService from "@/services/message.service";
import { formatLong } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";
import { senderLabel } from "./MessagesScreen";

const MessageDetailScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { id } = useRoute().params as { id: number };

  // Le serveur marque le message comme lu à l'ouverture
  const { data, isLoading, isError, error, refetch, isSuccess } = useQuery({
    queryKey: ["message", id],
    queryFn: () => messageService.getMessage(id),
  });

  // Mettre à jour la liste et les badges une fois le message lu
  useEffect(() => {
    if (!isSuccess) return;
    queryClient.invalidateQueries({ queryKey: ["messages"] });
    queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
  }, [isSuccess, queryClient]);

  return (
    <View style={styles.container}>
      <AppHeader title="Message" onBack={() => navigation.goBack()} />

      {isLoading ? (
        <LoadingState />
      ) : isError || !data ? (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + SIZES.space2XL },
          ]}
        >
          <AppText variant="heading" style={styles.subject}>
            {data.sujet}
          </AppText>

          <View style={styles.meta}>
            <IconBox icon={Building2} color={COLORS.primary} size={44} />
            <View style={{ flex: 1 }}>
              <AppText variant="subtitle">{senderLabel(data.expediteur)}</AppText>
              <View style={styles.dateRow}>
                <Clock size={13} color={COLORS.textSecondary} />
                <AppText variant="caption">{formatLong(data.created_at)}</AppText>
              </View>
            </View>
          </View>

          <Card style={styles.body}>
            <AppText style={styles.bodyText} selectable>
              {data.corps}
            </AppText>
          </Card>

          <View style={styles.readonly}>
            <Lock size={14} color={COLORS.textMuted} />
            <AppText variant="caption" color={COLORS.textMuted}>
              Message en lecture seule — la réponse n&apos;est pas possible.
            </AppText>
          </View>
        </ScrollView>
      )}
    </View>
  );
};

export default MessageDetailScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG },
  subject: { fontSize: 22, lineHeight: 29 },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    marginVertical: SIZES.spaceLG,
  },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  body: { padding: SIZES.spaceLG },
  bodyText: { fontSize: 16, lineHeight: 25 },
  readonly: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: SIZES.spaceLG,
  },
});
