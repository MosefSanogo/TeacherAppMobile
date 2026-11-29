import { Clock, LucideIcon, MapPin } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { COLORS, SIZES } from "@/constants/theme";
import { colorFor } from "@/utils/color";
import { AppText } from "./ui/AppText";
import { Card } from "./ui/Card";
import { StatusPill } from "./ui/StatusPill";

type Props = {
  matiere: string;
  classe: string;
  heureDebut: string; // "08:00" ou "08:00:00"
  heureFin: string;
  salle?: string;
  isToday?: boolean; // affiche "En cours" / "À venir" / "Terminé"
  metaIcon?: LucideIcon; // icône devant "classe" (ex : enseignant pour un élève)
};

const short = (h?: string) => (h ?? "").slice(0, 5);

const toMinutes = (h?: string) => {
  const [hh, mm] = short(h).split(":").map(Number);
  return Number.isFinite(hh) ? hh * 60 + (mm || 0) : NaN;
};

const statusOf = (debut: string, fin: string) => {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const start = toMinutes(debut);
  const end = toMinutes(fin);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  if (minutes >= start && minutes < end) return { label: "En cours", tone: "success" as const };
  if (minutes < start) return { label: "À venir", tone: "primary" as const };
  return { label: "Terminé", tone: "neutral" as const };
};

export default function CourseCard({
  matiere,
  classe,
  heureDebut,
  heureFin,
  salle,
  isToday,
  metaIcon: MetaIcon = MapPin,
}: Props) {
  const color = colorFor(matiere);
  const status = isToday ? statusOf(heureDebut, heureFin) : null;

  return (
    <Card style={styles.card}>
      <View style={[styles.stripe, { backgroundColor: color }]} />
      <View style={styles.time}>
        <AppText weight="800">{short(heureDebut)}</AppText>
        <View style={styles.timeLine} />
        <AppText variant="caption">{short(heureFin)}</AppText>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="subtitle" numberOfLines={1}>
          {matiere}
        </AppText>
        <View style={styles.meta}>
          <MetaIcon size={13} color={COLORS.textSecondary} />
          <AppText variant="caption" numberOfLines={1}>
            {classe}
            {salle ? ` · Salle ${salle}` : ""}
          </AppText>
        </View>
        {status && (
          <View style={{ marginTop: 4 }}>
            <StatusPill label={status.label} tone={status.tone} />
          </View>
        )}
      </View>
      {!status && <Clock size={18} color={COLORS.textMuted} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceLG,
    paddingLeft: SIZES.spaceLG + 4,
    overflow: "hidden",
  },
  stripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 5 },
  time: { alignItems: "center", width: 52 },
  timeLine: {
    width: 2,
    height: 12,
    borderRadius: 1,
    backgroundColor: COLORS.border,
    marginVertical: 3,
  },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
});
