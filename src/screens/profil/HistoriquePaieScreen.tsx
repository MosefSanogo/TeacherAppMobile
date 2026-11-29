import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Clock, Wallet } from "lucide-react-native";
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
import { useAuth } from "@/context/AuthContext";
import paiementService from "@/services/other.service";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

type Paiement = {
  id: number;
  montant: number;
  mois: string;
  date: string;
  anneeScolaire: string;
  heure: string;
};

const MOIS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

const formatMontant = (montant: number) =>
  `${new Intl.NumberFormat("fr-FR").format(montant)} FCFA`;

const formatDate = (date: string) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return date;
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
};

// "heure" : nombre d'heures payées ("40") ou heure du paiement ("14:30:00")
const formatHeure = (heure: string) => {
  if (!heure) return "-";
  if (/^\d+([.,]\d+)?$/.test(heure)) return `${heure} h`;
  if (heure.includes("T")) {
    const d = new Date(heure);
    if (!isNaN(d.getTime()))
      return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }
  return heure.slice(0, 5);
};

const formatMois = (mois: string | number) => {
  const n = Number(mois);
  if (!isNaN(n) && n >= 1 && n <= 12) return MOIS[n - 1];
  return String(mois);
};

const HistoriquePaieScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { userInfo } = useAuth();
  const id = Number(userInfo?.id);
  const [annee, setAnnee] = useState<string>("all");

  const { data, isLoading, isRefetching, refetch, isError, error } = useQuery<any[]>({
    queryKey: ["paiements", id],
    queryFn: () => paiementService.getPaiements(id),
    enabled: !!userInfo?.id,
  });

  const paiements: Paiement[] = useMemo(
    () =>
      (data ?? [])
        .map((item) => ({
          id: item.id,
          montant: Number(item.montant),
          mois: item.mois,
          date: item.date,
          anneeScolaire: item.anneeScolaire,
          heure: item.heure,
        }))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [data],
  );

  const annees = useMemo(
    () => Array.from(new Set(paiements.map((p) => p.anneeScolaire))).filter(Boolean),
    [paiements],
  );

  const list = annee === "all" ? paiements : paiements.filter((p) => p.anneeScolaire === annee);
  const total = list.reduce((s, p) => s + (p.montant || 0), 0);

  return (
    <View style={styles.container}>
      <AppHeader title="Historique de paie" onBack={() => navigation.goBack()}>
        <View style={styles.totalCard}>
          <AppText variant="caption" color="rgba(255,255,255,0.85)">
            Total {annee === "all" ? "perçu" : annee}
          </AppText>
          <AppText style={styles.total} color={COLORS.white}>
            {formatMontant(total)}
          </AppText>
          <AppText variant="caption" color="rgba(255,255,255,0.85)">
            {list.length} paiement(s)
          </AppText>
        </View>
        {annees.length > 1 && (
          <View style={{ marginTop: SIZES.spaceMD }}>
            <Chips
              onDark
              value={annee}
              onChange={setAnnee}
              options={[
                { value: "all", label: "Tout" },
                ...annees.map((a) => ({ value: a, label: a })),
              ]}
            />
          </View>
        )}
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
              <IconBox icon={Wallet} color={COLORS.success} size={46} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.cardTop}>
                  <AppText variant="subtitle">{formatMois(item.mois)}</AppText>
                  <AppText weight="800" color={COLORS.success}>
                    {formatMontant(item.montant)}
                  </AppText>
                </View>
                <View style={styles.meta}>
                  <Calendar size={13} color={COLORS.textSecondary} />
                  <AppText variant="caption">{formatDate(item.date)}</AppText>
                  <Clock size={13} color={COLORS.textSecondary} style={{ marginLeft: 8 }} />
                  <AppText variant="caption">{formatHeure(item.heure)}</AppText>
                </View>
                <AppText variant="caption">Année {item.anneeScolaire}</AppText>
              </View>
            </Card>
          )}
          ListEmptyComponent={
            isLoading ? (
              <LoadingState label="Chargement des paiements..." />
            ) : (
              <EmptyState
                icon={Wallet}
                title="Aucun paiement"
                message="Vos paiements apparaîtront ici dès qu'ils seront enregistrés."
              />
            )
          }
        />
      )}
    </View>
  );
};

export default HistoriquePaieScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  totalCard: {
    padding: SIZES.spaceLG,
    borderRadius: SIZES.radiusLG,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  total: { fontSize: 28, fontWeight: "800", marginVertical: 2 },
  list: { padding: SIZES.spaceLG, gap: SIZES.spaceMD },
  card: { flexDirection: "row", gap: SIZES.spaceMD },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: SIZES.spaceSM,
  },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
});
