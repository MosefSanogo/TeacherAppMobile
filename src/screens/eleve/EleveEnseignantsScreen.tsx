import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { Mail, Users } from "lucide-react-native";
import {
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Avatar,
  Card,
  EmptyState,
  LoadingState,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useMoi } from "@/context/EnfantContext";
import eleveService from "@/services/eleve.service";
import { colorFor } from "@/utils/color";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

// Enseignants de la classe de l'élève pour l'année
export default function EleveEnseignantsScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { moi, annee } = useMoi();

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["eleve", "enseignants", annee],
    queryFn: () => eleveService.getEnseignants(annee),
    enabled: !!annee,
  });

  return (
    <View style={styles.container}>
      <AppHeader
        title="Mes enseignants"
        subtitle={moi?.classe ? `Classe de ${moi.classe} · ${annee}` : annee}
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
          renderItem={({ item, index }) => (
            <Card index={index} style={styles.card}>
              <Avatar
                name={`${item.prenom} ${item.nom}`}
                image={item.img}
                size={52}
              />
              <View style={{ flex: 1, gap: 6 }}>
                <AppText variant="subtitle" numberOfLines={1}>
                  {item.sexe?.toLowerCase().startsWith("f") ? "Mme" : "M."}{" "}
                  {item.prenom} {item.nom}
                </AppText>
                <View style={styles.tags}>
                  {item.matieres.map((m) => (
                    <View
                      key={m}
                      style={[
                        styles.tag,
                        { backgroundColor: `${colorFor(m)}22` },
                      ]}
                    >
                      <AppText
                        variant="caption"
                        weight="700"
                        color={colorFor(m)}
                      >
                        {m}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>
              {!!item.email && (
                <Pressable
                  onPress={() => Linking.openURL(`mailto:${item.email}`)}
                  style={({ pressed }) => [
                    styles.mail,
                    pressed && { opacity: 0.7 },
                  ]}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Écrire à ${item.prenom} ${item.nom}`}
                >
                  <Mail size={18} color={COLORS.primary} />
                </Pressable>
              )}
            </Card>
          )}
          ListEmptyComponent={
            isLoading || !annee ? (
              <LoadingState label="Chargement des enseignants..." />
            ) : (
              <EmptyState
                icon={Users}
                title="Aucun enseignant"
                message="Les enseignants de ta classe apparaîtront ici."
              />
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceMD },
  card: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceMD },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  mail: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
