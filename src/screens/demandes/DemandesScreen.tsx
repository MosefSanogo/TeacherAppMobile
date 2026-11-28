import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { FilePlus2, FileText, Plus, Search } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Button,
  Card,
  Chips,
  EmptyState,
  IconBox,
  LoadingState,
  SearchBar,
  StatusPill,
} from "@/components/ui";
import { demandeStatus, demandeType } from "@/constants/demandes";
import { COLORS, SHADOWS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import demandeService from "@/services/demande.service";
import { DemandeType } from "@/types/demande";
import { formatRelative } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

type Filter = "all" | "pending" | "approved" | "rejected";

const DemandesScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { userInfo } = useAuth();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ["demandes", Number(userInfo?.id)],
    queryFn: async (): Promise<DemandeType[]> =>
      demandeService.getProfDemandes(Number(userInfo?.id)),
    enabled: !!userInfo?.id,
  });

  const counts = useMemo(() => {
    const c = { all: 0, pending: 0, approved: 0, rejected: 0 };
    (data ?? []).forEach((d) => {
      c.all += 1;
      const s = (d.status ?? "pending").toLowerCase() as Filter;
      if (s in c) c[s] += 1;
    });
    return c;
  }, [data]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((d) => {
      const okStatus = filter === "all" || d.status?.toLowerCase() === filter;
      const okSearch =
        !q ||
        demandeType(d.type).label.toLowerCase().includes(q) ||
        (d.description ?? "").toLowerCase().includes(q);
      return okStatus && okSearch;
    });
  }, [data, filter, search]);

  const nouvelle = () => navigation.navigate("NouvelleDemande");

  const renderItem = ({ item }: { item: DemandeType & { created_at?: string } }) => {
    const type = demandeType(item.type);
    const status = demandeStatus(item.status);
    return (
      <Card style={styles.card}>
        <View style={styles.cardTop}>
          <IconBox icon={type.icon} color={type.color} size={44} />
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle">Demande · {type.label}</AppText>
            <AppText variant="caption">
              Pour le {item.date}
              {item.created_at ? ` · envoyée ${formatRelative(item.created_at).toLowerCase()}` : ""}
            </AppText>
          </View>
        </View>
        {!!item.description && (
          <AppText numberOfLines={3} style={styles.description}>
            {item.description}
          </AppText>
        )}
        <StatusPill label={status.label} tone={status.tone} />
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader
        title="Demandes"
        subtitle="Absences, documents et démarches"
        right={
          <Pressable
            onPress={nouvelle}
            style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
            accessibilityLabel="Nouvelle demande"
          >
            <Plus size={22} color={COLORS.primary} />
          </Pressable>
        }
      >
        <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher une demande" />
        <View style={{ marginTop: SIZES.spaceMD }}>
          <Chips<Filter>
            onDark
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Toutes", count: counts.all },
              { value: "pending", label: "En attente", count: counts.pending },
              { value: "approved", label: "Acceptées", count: counts.approved },
              { value: "rejected", label: "Refusées", count: counts.rejected },
            ]}
          />
        </View>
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
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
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
          ListEmptyComponent={
            isLoading ? (
              <LoadingState label="Chargement des demandes..." />
            ) : search ? (
              <EmptyState icon={Search} title="Aucune demande trouvée" />
            ) : (
              <EmptyState
                icon={FileText}
                title={filter === "all" ? "Aucune demande" : "Rien dans cette catégorie"}
                message={
                  filter === "all"
                    ? "Vos demandes à l'administration apparaîtront ici."
                    : undefined
                }
                action={
                  filter === "all" ? (
                    <Button title="Faire une demande" icon={FilePlus2} onPress={nouvelle} />
                  ) : undefined
                }
              />
            )
          }
        />
      )}
    </View>
  );
};

export default DemandesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOWS.small,
  },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceMD, paddingBottom: 40 },
  card: { gap: SIZES.spaceMD },
  cardTop: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceMD },
  description: { color: COLORS.textSecondary },
});
