import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Newspaper, Pin, Trophy } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Card,
  Chips,
  EmptyState,
  HeaderActions,
  IconBox,
  LoadingState,
} from "@/components/ui";
import { genreActualite } from "@/constants/actualite";
import { COLORS, SIZES } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import actualiteService, { Actualite } from "@/services/actualite.service";
import { formatRelative } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

type Filtre = "toutes" | "urgent" | "evenement" | "honneur";

export const ACTUALITES_KEY = ["actualites"];

// Onglet « Actu » : commun aux espaces enseignant, parent et élève.
// Le serveur ne renvoie que les actualités destinées à l'utilisateur.
const ActualitesScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [filtre, setFiltre] = useState<Filtre>("toutes");

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ACTUALITES_KEY,
    queryFn: () => actualiteService.getActualites(50, 0),
  });

  const compte = (g: Filtre) =>
    (data ?? []).filter((a) => g === "toutes" || a.genre === g).length;

  const liste = useMemo(
    () => (data ?? []).filter((a) => filtre === "toutes" || a.genre === filtre),
    [data, filtre],
  );

  const renderItem = ({ item }: { item: Actualite }) => {
    const genre = genreActualite(item.genre);
    const urgent = item.genre === "urgent";
    return (
      <Card
        onPress={() => navigation.navigate("ActualiteDetail", { id: item.id })}
        highlighted={urgent}
        accessibilityLabel={`${genre.label}${item.epingle ? ", épinglée" : ""}. ${item.titre}`}
        style={styles.card}
      >
        <View style={styles.row}>
          <IconBox icon={genre.icon} color={genre.color} size={44} />
          <View style={{ flex: 1 }}>
            <View style={styles.topLine}>
              <AppText
                variant="caption"
                weight="700"
                color={genre.color}
                numberOfLines={1}
                style={{ flex: 1 }}
              >
                {genre.label}
              </AppText>
              {item.epingle && <Pin size={13} color={COLORS.secondary} />}
              <AppText variant="caption">{formatRelative(item.publieLe)}</AppText>
            </View>
            <AppText
              variant="subtitle"
              weight="700"
              numberOfLines={2}
              style={{ marginTop: 2 }}
            >
              {item.titre}
            </AppText>
            {!!item.contenu && (
              <AppText variant="caption" numberOfLines={3} style={{ marginTop: 4 }}>
                {item.contenu}
              </AppText>
            )}
            {item.genre === "honneur" && (item.nbRangs ?? 0) > 0 && (
              <View style={styles.honneur}>
                <Trophy size={13} color={COLORS.warning} />
                <AppText variant="caption" weight="700" color={COLORS.warning}>
                  {item.nbRangs} élève{(item.nbRangs ?? 0) > 1 ? "s" : ""} à l&apos;honneur
                </AppText>
              </View>
            )}
          </View>
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader
        title="Actualités"
        subtitle="Les nouvelles de votre école"
        right={<HeaderActions />}
      >
        <Chips<Filtre>
          onDark
          value={filtre}
          onChange={setFiltre}
          options={[
            { value: "toutes", label: "Toutes", count: compte("toutes") },
            { value: "urgent", label: "Importantes", count: compte("urgent") },
            { value: "evenement", label: "Événements", count: compte("evenement") },
            { value: "honneur", label: "Honneur", count: compte("honneur") },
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
          data={liste}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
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
              <LoadingState label="Chargement des actualités..." />
            ) : (
              <EmptyState
                icon={Newspaper}
                title="Aucune actualité"
                message={
                  filtre === "toutes"
                    ? "Les actualités de votre école apparaîtront ici."
                    : "Aucune actualité de ce type pour le moment."
                }
              />
            )
          }
        />
      )}
    </View>
  );
};

export default ActualitesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceMD, paddingBottom: SIZES.space2XL },
  card: { padding: SIZES.spaceMD },
  row: { flexDirection: "row", gap: SIZES.spaceMD, alignItems: "flex-start" },
  topLine: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceSM },
  honneur: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 8 },
});
