import { useQuery } from "@tanstack/react-query";
import { Calendar, Clock, Info, Users, Wallet } from "lucide-react-native";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { EnfantSwitcher } from "@/components/EnfantSwitcher";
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
  SectionHeader,
} from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useEnfants } from "@/context/EnfantContext";
import { formatJour, formatMontant } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

const ParentPaiementsScreen = () => {
  const {
    enfants,
    enfant,
    annee: anneeCourante,
    query: enfantsQuery,
    api,
    scope,
  } = useEnfants();
  const [annee, setAnnee] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: [scope, "paiements", enfant?.id, anneeCourante],
    queryFn: () => api.getPaiements(enfant!.id, anneeCourante),
    enabled: !!enfant && !!anneeCourante,
  });

  const paiements = useMemo(() => data?.paiements ?? [], [data]);

  const annees = useMemo(
    () =>
      Array.from(new Set(paiements.map((p) => p.annee).filter(Boolean)))
        .sort()
        .reverse(),
    [paiements],
  );

  // par défaut : l'année de connexion si elle a des paiements, sinon la plus récente
  const selected =
    annee && annees.includes(annee)
      ? annee
      : annees.includes(anneeCourante)
        ? anneeCourante
        : (annees[0] ?? anneeCourante);

  const list = paiements.filter((p) => p.annee === selected);
  const total = list.reduce((s, p) => s + (Number(p.montant) || 0), 0);

  const subtitle = enfant
    ? scope === "eleve"
      ? enfant.classe
        ? `Classe de ${enfant.classe}`
        : undefined
      : `${enfant.prenom} ${enfant.nom}${enfant.classe ? ` · ${enfant.classe}` : ""}`
    : undefined;

  const body = () => {
    if (enfantsQuery.isLoading || (!!enfant && isLoading)) {
      return <LoadingState label="Chargement des paiements..." />;
    }
    if (!enfant) {
      return (
        <EmptyState
          icon={Users}
          title="Aucun enfant rattaché"
          message="Contactez l'administration pour rattacher vos enfants à votre compte."
        />
      );
    }
    if (isError) {
      return (
        <ErrorState
          isNetworkError={isNetworkError(error)}
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      );
    }

    return (
      <>
        {!!data?.classe && (
          <View style={styles.info}>
            <Info size={18} color={COLORS.info} />
            <AppText variant="caption" color={COLORS.info} style={{ flex: 1 }}>
              Frais de scolarité de la classe {data.classe.nom} :{" "}
              <AppText variant="caption" weight="800" color={COLORS.info}>
                {formatMontant(data.classe.frais)}
              </AppText>
            </AppText>
          </View>
        )}

        {annees.length > 1 && (
          <View style={{ marginTop: SIZES.spaceLG }}>
            <Chips
              value={selected}
              onChange={setAnnee}
              options={annees.map((a) => ({ value: a, label: a }))}
            />
          </View>
        )}

        <SectionHeader title="Historique" subtitle={`Année ${selected}`} />

        {list.length === 0 ? (
          <Card>
            <EmptyState
              icon={Wallet}
              title="Aucun paiement"
              message="Les paiements enregistrés par l'école apparaîtront ici."
            />
          </Card>
        ) : (
          <View style={{ gap: SIZES.spaceMD }}>
            {list.map((p, cardIndex) => (
              <Card index={cardIndex} key={p.id} style={styles.card}>
                <IconBox icon={Wallet} color={COLORS.success} size={46} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.cardTop}>
                    <AppText
                      variant="subtitle"
                      style={{ flex: 1 }}
                      numberOfLines={1}
                    >
                      {p.mois}
                    </AppText>
                    <AppText weight="800" color={COLORS.success}>
                      {formatMontant(p.montant)}
                    </AppText>
                  </View>
                  <AppText variant="caption" numberOfLines={1}>
                    {p.type}
                    {p.classe ? ` · ${p.classe}` : ""}
                  </AppText>
                  <View style={styles.meta}>
                    <Calendar size={13} color={COLORS.textSecondary} />
                    <AppText variant="caption">{formatJour(p.date)}</AppText>
                    {!!p.heure && (
                      <>
                        <Clock
                          size={13}
                          color={COLORS.textSecondary}
                          style={{ marginLeft: 8 }}
                        />
                        <AppText variant="caption">
                          {String(p.heure).slice(0, 5)}
                        </AppText>
                      </>
                    )}
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}
      </>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: SIZES.space2XL }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            colors={[COLORS.primary]}
            tintColor={COLORS.white}
          />
        }
      >
        <AppHeader
          title={scope === "eleve" ? "Mes paiements" : "Paiements"}
          subtitle={subtitle}
          right={<HeaderActions />}
        >
          <EnfantSwitcher />
          <View
            style={[
              styles.totalCard,
              enfants.length > 1 && { marginTop: SIZES.spaceMD },
            ]}
          >
            <AppText variant="caption" color="rgba(255,255,255,0.85)">
              Total payé · {selected}
            </AppText>
            <AppText style={styles.total} color={COLORS.white}>
              {formatMontant(total)}
            </AppText>
            <AppText variant="caption" color="rgba(255,255,255,0.85)">
              {list.length} paiement(s)
            </AppText>
          </View>
        </AppHeader>
        <View style={styles.body}>{body()}</View>
      </ScrollView>
    </View>
  );
};

export default ParentPaiementsScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { paddingHorizontal: SIZES.spaceLG },
  totalCard: {
    padding: SIZES.spaceLG,
    borderRadius: SIZES.radiusLG,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  total: { fontSize: 28, fontWeight: "800", marginVertical: 2 },
  info: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceSM,
    marginTop: SIZES.spaceLG,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.infoLight,
  },
  card: { flexDirection: "row", gap: SIZES.spaceMD },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: SIZES.spaceSM,
  },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
});
