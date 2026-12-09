import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { CalendarClock, Clock, Pin, Trophy, UserRound } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/ErrorState";
import {
  AppHeader,
  AppText,
  Avatar,
  Card,
  IconBox,
  LoadingState,
} from "@/components/ui";
import { couleurRang, genreActualite } from "@/constants/actualite";
import { COLORS, SIZES } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/stacks/ScolariteStack";
import actualiteService, {
  ClasseHonneur,
  EleveHonneur,
} from "@/services/actualite.service";
import { formatJour, formatLong } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

const PHOTO = 52;

// Photo de l'élève (protégée : chargée avec le token et le code école).
// Sans photo ou en cas d'échec : initiales.
function PhotoEleve({
  eleve,
  headers,
}: {
  eleve: EleveHonneur;
  headers: Record<string, string> | null;
}) {
  const [echec, setEchec] = useState(false);

  if (!eleve.photo || !headers || echec) {
    return <Avatar name={eleve.nom} size={PHOTO} />;
  }
  return (
    <Image
      source={{ uri: actualiteService.photoUrl(eleve.photo), headers }}
      style={styles.photo}
      contentFit="cover"
      cachePolicy="memory-disk"
      transition={150}
      onError={() => setEchec(true)}
      accessibilityLabel={`Photo de ${eleve.nom}`}
    />
  );
}

function TableauHonneur({
  classes,
  headers,
}: {
  classes: ClasseHonneur[];
  headers: Record<string, string> | null;
}) {
  return (
    <View style={{ gap: SIZES.spaceMD }}>
      <View style={styles.sectionTitle}>
        <Trophy size={18} color={COLORS.warning} />
        <AppText variant="subtitle" weight="700">
          Tableau d&apos;honneur
        </AppText>
      </View>

      {classes.map((c) => (
        <Card key={c.classe} style={styles.classe}>
          <AppText variant="label" style={styles.classeNom}>
            {c.classe}
          </AppText>
          {c.eleves.map((e, i) => (
            <View
              key={e.id}
              style={[styles.eleve, i > 0 && styles.eleveSepare]}
              accessible
              accessibilityLabel={`${e.rang}${e.rang === 1 ? "er" : "e"} : ${e.nom}${
                e.moyenne !== null ? `, moyenne ${e.moyenne}` : ""
              }`}
            >
              <View style={[styles.rang, { borderColor: couleurRang(e.rang) }]}>
                <AppText weight="800" color={couleurRang(e.rang)}>
                  {e.rang}
                </AppText>
              </View>
              <PhotoEleve eleve={e} headers={headers} />
              <AppText weight="700" numberOfLines={2} style={{ flex: 1 }}>
                {e.nom}
              </AppText>
              {e.moyenne !== null && (
                <View style={styles.moyenne}>
                  <AppText weight="800" color={COLORS.primary}>
                    {e.moyenne.toFixed(2).replace(".", ",")}
                  </AppText>
                </View>
              )}
            </View>
          ))}
        </Card>
      ))}
    </View>
  );
}

const ActualiteDetailScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, "ActualiteDetail">>();
  const insets = useSafeAreaInsets();
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["actualites", "detail", params.id],
    queryFn: () => actualiteService.getActualite(params.id),
  });

  // En-têtes des photos (token + code école), lus une fois
  useEffect(() => {
    actualiteService.photoHeaders().then(setHeaders).catch(() => setHeaders({}));
  }, []);

  const genre = genreActualite(data?.genre);

  return (
    <View style={styles.container}>
      <AppHeader title="Actualité" onBack={() => navigation.goBack()} />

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
          <View style={styles.genre}>
            <IconBox icon={genre.icon} color={genre.color} size={32} />
            <AppText variant="caption" weight="700" color={genre.color}>
              {genre.label}
            </AppText>
            {data.epingle && (
              <View style={styles.epingle}>
                <Pin size={12} color={COLORS.secondary} />
                <AppText variant="caption" color={COLORS.secondary} weight="700">
                  Épinglée
                </AppText>
              </View>
            )}
          </View>

          <AppText variant="heading" style={styles.titre}>
            {data.titre}
          </AppText>

          <View style={styles.meta}>
            {!!data.auteur && (
              <View style={styles.metaLigne}>
                <UserRound size={13} color={COLORS.textSecondary} />
                <AppText variant="caption">{data.auteur}</AppText>
              </View>
            )}
            <View style={styles.metaLigne}>
              <Clock size={13} color={COLORS.textSecondary} />
              <AppText variant="caption">{formatLong(data.publieLe)}</AppText>
            </View>
            {!!data.expireLe && (
              <View style={styles.metaLigne}>
                <CalendarClock size={13} color={COLORS.textSecondary} />
                <AppText variant="caption">
                  Visible jusqu&apos;au {formatJour(data.expireLe)}
                </AppText>
              </View>
            )}
          </View>

          {!!data.contenu && (
            <Card style={styles.corps}>
              <AppText style={styles.corpsTexte} selectable>
                {data.contenu}
              </AppText>
            </Card>
          )}

          {data.classes.length > 0 && (
            <View style={{ marginTop: SIZES.spaceLG }}>
              <TableauHonneur classes={data.classes} headers={headers} />
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default ActualiteDetailScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG },
  genre: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceSM },
  epingle: { flexDirection: "row", alignItems: "center", gap: 4, marginLeft: "auto" },
  titre: { fontSize: 22, lineHeight: 29, marginTop: SIZES.spaceMD },
  meta: { gap: 4, marginTop: SIZES.spaceSM, marginBottom: SIZES.spaceLG },
  metaLigne: { flexDirection: "row", alignItems: "center", gap: 5 },
  corps: { padding: SIZES.spaceLG },
  corpsTexte: { fontSize: 16, lineHeight: 25 },
  sectionTitle: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceSM },
  classe: { padding: SIZES.spaceMD },
  classeNom: { marginBottom: SIZES.spaceSM },
  eleve: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingVertical: SIZES.spaceSM,
  },
  eleveSepare: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.border },
  rang: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO * 0.34 }, // comme Avatar
  moyenne: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
  },
});
