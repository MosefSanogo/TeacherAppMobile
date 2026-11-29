import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  FileText,
  LucideIcon,
  Trophy,
  Users,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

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
import { colorFor } from "@/utils/color";
import { formatJour } from "@/utils/date";
import { getErrorMessage, isNetworkError } from "@/utils/handleApiError";

// =====================================================
// Notes d'un élève (écran commun parent / élève)
//   - filtre par période (en-tête)
//   - Évaluations et Compositions affichées séparément
// =====================================================

type Onglet = "evaluations" | "compositions";

// Couleur d'une note selon sa proportion du barème
const noteColor = (note: number, bareme: number) => {
  const ratio = bareme > 0 ? note / bareme : 0;
  if (ratio >= 0.6) return COLORS.success;
  if (ratio >= 0.5) return COLORS.warning;
  return COLORS.danger;
};

const fmt = (n: number) =>
  Number.isInteger(n)
    ? String(n)
    : n
        .toFixed(2)
        .replace(/\.?0+$/, "")
        .replace(".", ",");

// Moyenne ramenée sur 20
const moyenneSur20 = (lignes: { note: number; bareme: number }[]) =>
  lignes.length === 0
    ? 0
    : lignes.reduce(
        (s, l) => s + (l.bareme ? (l.note / l.bareme) * 20 : 0),
        0,
      ) / lignes.length;

type Ligne = {
  key: string;
  titre: string;
  sousTitre?: string;
  note: number;
  bareme: number;
};

type Groupe = { nom: string; lignes: Ligne[]; moyenne: number };

const grouper = (
  items: { groupe: string; ligne: Ligne }[],
  sort = true,
): Groupe[] => {
  const map = new Map<string, Ligne[]>();
  for (const { groupe, ligne } of items) {
    const key = groupe?.trim() || "Autre";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(ligne);
  }
  const groupes = Array.from(map.entries()).map(([nom, lignes]) => ({
    nom,
    lignes,
    moyenne: moyenneSur20(lignes),
  }));
  return sort ? groupes.sort((a, b) => a.nom.localeCompare(b.nom)) : groupes;
};

// Badge "12,5/20"
const NoteBadge = ({ value }: { value: number }) => (
  <View style={[styles.badge, { backgroundColor: noteColor(value, 20) }]}>
    <AppText weight="800" color={COLORS.white} style={{ fontSize: 13 }}>
      {fmt(Math.round(value * 100) / 100)}/20
    </AppText>
  </View>
);

// Carte : titre + moyenne, puis une ligne par note
const GroupeCard = ({
  groupe,
  icon,
  color,
}: {
  groupe: Groupe;
  icon: LucideIcon;
  color: string;
}) => (
  <Card>
    <View style={styles.groupeTop}>
      <IconBox icon={icon} color={color} size={36} />
      <AppText variant="subtitle" style={{ flex: 1 }} numberOfLines={1}>
        {groupe.nom}
      </AppText>
      <NoteBadge value={groupe.moyenne} />
    </View>

    {groupe.lignes.map((l, i) => (
      <View key={l.key} style={[styles.ligne, i > 0 && styles.ligneBorder]}>
        <View style={{ flex: 1 }}>
          <AppText weight="600" numberOfLines={1}>
            {l.titre}
          </AppText>
          {!!l.sousTitre && <AppText variant="caption">{l.sousTitre}</AppText>}
        </View>
        <AppText weight="800" color={noteColor(l.note, l.bareme)}>
          {fmt(l.note)}
          <AppText variant="caption"> / {l.bareme}</AppText>
        </AppText>
      </View>
    ))}
  </Card>
);

const ParentNotesScreen = () => {
  const { enfant, annee, query: enfantsQuery, api, scope } = useEnfants();
  const [periode, setPeriode] = useState<string | null>(null);
  const [onglet, setOnglet] = useState<Onglet>("evaluations");

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: [scope, "notes", enfant?.id, annee],
    queryFn: () => api.getNotes(enfant!.id, annee),
    enabled: !!enfant && !!annee,
  });

  const periodes = useMemo(() => {
    const all = [
      ...(data?.evaluations ?? []).map((e) => e.periode),
      ...(data?.compositions ?? []).map((c) => c.periode),
      ...(data?.moyennes ?? []).map((m) => m.periode),
    ].filter(Boolean);
    return Array.from(new Set(all)).sort();
  }, [data]);

  // période affichée : celle choisie, sinon la plus récente
  const current =
    periode && periodes.includes(periode)
      ? periode
      : (periodes[periodes.length - 1] ?? null);

  // Évaluations de la période, regroupées par matière
  const evaluations = useMemo(
    () =>
      grouper(
        (data?.evaluations ?? [])
          .filter((e) => e.periode === current)
          .map((e) => ({
            groupe: e.matiere,
            ligne: {
              key: `e${e.id}`,
              titre: e.lib,
              sousTitre: formatJour(e.date),
              note: Number(e.note),
              bareme: Number(e.bareme) || 20,
            },
          })),
      ),
    [data, current],
  );

  // Compositions de la période, regroupées par composition (une note par matière)
  const compositions = useMemo(
    () =>
      grouper(
        (data?.compositions ?? [])
          .filter((c) => c.periode === current)
          .map((c) => ({
            groupe: c.lib || "Composition",
            ligne: {
              key: `c${c.id}`,
              titre: c.matiere,
              note: Number(c.note),
              bareme: 20,
            },
          })),
        false,
      ),
    [data, current],
  );

  const nbEvaluations = evaluations.reduce((s, g) => s + g.lignes.length, 0);
  const nbCompositions = compositions.reduce((s, g) => s + g.lignes.length, 0);

  const moyenne = data?.moyennes.find((m) => m.periode === current);

  // l'élève voit sa classe, le parent le nom de l'enfant
  const subtitle = enfant
    ? scope === "eleve"
      ? enfant.classe
        ? `Classe de ${enfant.classe}`
        : undefined
      : `${enfant.prenom} ${enfant.nom}${enfant.classe ? ` · ${enfant.classe}` : ""}`
    : undefined;

  const ongletBtn = (
    value: Onglet,
    label: string,
    count: number,
    Icon: LucideIcon,
  ) => {
    const selected = onglet === value;
    return (
      <Pressable
        onPress={() => setOnglet(value)}
        style={[styles.segmentItem, selected && styles.segmentSelected]}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        accessibilityLabel={`${label}, ${count} note(s)`}
      >
        <Icon
          size={16}
          color={selected ? COLORS.white : COLORS.textSecondary}
        />
        <AppText
          weight="700"
          style={{ fontSize: 14 }}
          color={selected ? COLORS.white : COLORS.textSecondary}
        >
          {label}
        </AppText>
        <View
          style={[styles.segmentCount, selected && styles.segmentCountSelected]}
        >
          <AppText
            weight="800"
            style={{ fontSize: 11 }}
            color={selected ? COLORS.primary : COLORS.textSecondary}
          >
            {count}
          </AppText>
        </View>
      </Pressable>
    );
  };

  const body = () => {
    if (enfantsQuery.isLoading || (!!enfant && isLoading)) {
      return <LoadingState label="Chargement des notes..." />;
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
    if (periodes.length === 0) {
      return (
        <EmptyState
          icon={BarChart3}
          title="Pas encore de notes"
          message={`Les notes publiées pour ${annee} apparaîtront ici.`}
        />
      );
    }

    const groupes = onglet === "evaluations" ? evaluations : compositions;

    return (
      <>
        <Card style={styles.moyenne}>
          <IconBox icon={Trophy} color={COLORS.warning} size={48} />
          <View style={{ flex: 1 }}>
            <AppText variant="caption">Moyenne générale · {current}</AppText>
            {moyenne ? (
              <AppText
                style={styles.moyenneValue}
                color={noteColor(Number(moyenne.moyenne), 20)}
              >
                {fmt(Number(moyenne.moyenne))}
                <AppText variant="subtitle" color={COLORS.textSecondary}>
                  {" "}
                  / 20
                </AppText>
              </AppText>
            ) : (
              <AppText weight="600" color={COLORS.textSecondary}>
                Pas encore calculée
              </AppText>
            )}
          </View>
        </Card>

        <View style={styles.segment} accessibilityRole="tablist">
          {ongletBtn(
            "evaluations",
            "Évaluations",
            nbEvaluations,
            ClipboardList,
          )}
          {ongletBtn("compositions", "Compositions", nbCompositions, FileText)}
        </View>

        <SectionHeader
          title={
            onglet === "evaluations"
              ? "Notes d'évaluation"
              : "Notes de composition"
          }
          subtitle={
            onglet === "evaluations"
              ? `${evaluations.length} matière(s) · ${current}`
              : `${compositions.length} composition(s) · ${current}`
          }
        />

        {groupes.length === 0 ? (
          <Card>
            <EmptyState
              icon={BookOpen}
              title={
                onglet === "evaluations"
                  ? "Aucune évaluation pour cette période"
                  : "Aucune composition pour cette période"
              }
              message="Choisissez une autre période en haut de l'écran."
            />
          </Card>
        ) : (
          <View style={{ gap: SIZES.spaceMD }}>
            {groupes.map((g) => (
              <GroupeCard
                key={g.nom}
                groupe={g}
                icon={onglet === "evaluations" ? ClipboardList : FileText}
                color={
                  onglet === "evaluations" ? colorFor(g.nom) : COLORS.purple
                }
              />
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
          title={scope === "eleve" ? "Mes notes" : "Notes"}
          subtitle={subtitle}
          right={<HeaderActions />}
        >
          <EnfantSwitcher />
          {periodes.length > 0 && (
            <View style={styles.periodes}>
              <AppText
                variant="caption"
                weight="700"
                color="rgba(255,255,255,0.85)"
                style={{ marginBottom: 6 }}
              >
                Période
              </AppText>
              <Chips
                onDark
                value={current}
                onChange={setPeriode}
                options={periodes.map((p) => ({ value: p, label: p }))}
              />
            </View>
          )}
        </AppHeader>
        <View style={styles.body}>{body()}</View>
      </ScrollView>
    </View>
  );
};

export default ParentNotesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { paddingHorizontal: SIZES.spaceLG },
  periodes: { marginTop: SIZES.spaceMD },
  moyenne: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    marginTop: SIZES.spaceLG,
  },
  moyenneValue: { fontSize: 28, fontWeight: "800" },
  segment: {
    flexDirection: "row",
    gap: 6,
    padding: 4,
    marginTop: SIZES.spaceLG,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentItem: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: SIZES.radiusSM,
  },
  segmentSelected: { backgroundColor: COLORS.primary },
  segmentCount: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentCountSelected: { backgroundColor: COLORS.white },
  groupeTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceSM,
    marginBottom: SIZES.spaceSM,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ligne: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingVertical: SIZES.spaceSM,
  },
  ligneBorder: { borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted },
});
