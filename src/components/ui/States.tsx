import { LucideIcon, Inbox } from "lucide-react-native";
import { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { COLORS, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";
import { IconBox } from "./IconBox";

// Liste vide
export function EmptyState({
  icon = Inbox,
  title,
  message,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.container}>
      <IconBox icon={icon} color={COLORS.textMuted} size={64} />
      <AppText variant="subtitle" center style={{ marginTop: SIZES.spaceMD }}>
        {title}
      </AppText>
      {message && (
        <AppText variant="caption" center style={styles.message}>
          {message}
        </AppText>
      )}
      {action && <View style={{ marginTop: SIZES.spaceLG }}>{action}</View>}
    </View>
  );
}

// Chargement
export function LoadingState({ label = "Chargement..." }: { label?: string }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <AppText variant="caption" style={{ marginTop: SIZES.spaceMD }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: SIZES.spaceXL,
  },
  message: { marginTop: 6, maxWidth: 280, lineHeight: 18 },
});
