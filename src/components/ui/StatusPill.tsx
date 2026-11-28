import { StyleSheet, View } from "react-native";

import { COLORS } from "@/constants/theme";
import { AppText } from "./AppText";

type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "primary";

const TONES: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: COLORS.successLight, fg: COLORS.success },
  warning: { bg: COLORS.warningLight, fg: COLORS.warning },
  danger: { bg: COLORS.dangerLight, fg: COLORS.danger },
  info: { bg: COLORS.infoLight, fg: COLORS.info },
  primary: { bg: COLORS.primaryLight, fg: COLORS.primary },
  neutral: { bg: COLORS.surfaceMuted, fg: COLORS.textSecondary },
};

export function StatusPill({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  const colors = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: colors.bg }]}>
      <View style={[styles.dot, { backgroundColor: colors.fg }]} />
      <AppText style={[styles.text, { color: colors.fg }]}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 12, fontWeight: "700" },
});
