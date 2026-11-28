import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { COLORS, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";

export type ChipOption<T extends string | number> = {
  value: T;
  label: string;
  count?: number;
};

type Props<T extends string | number> = {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  onDark?: boolean; // posé sur l'en-tête bleu
};

// Filtres horizontaux (jours, statuts…)
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
  onDark,
}: Props<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[
              styles.chip,
              onDark ? styles.chipDark : styles.chipLight,
              selected && (onDark ? styles.selectedDark : styles.selectedLight),
            ]}
          >
            <AppText
              style={styles.text}
              color={
                selected
                  ? onDark
                    ? COLORS.primary
                    : COLORS.white
                  : onDark
                    ? COLORS.white
                    : COLORS.text
              }
            >
              {option.label}
            </AppText>
            {option.count !== undefined && (
              <View
                style={[
                  styles.count,
                  {
                    backgroundColor: selected
                      ? onDark
                        ? COLORS.primaryLight
                        : "rgba(255,255,255,0.25)"
                      : onDark
                        ? "rgba(255,255,255,0.2)"
                        : COLORS.surfaceMuted,
                  },
                ]}
              >
                <AppText
                  style={styles.countText}
                  color={
                    selected
                      ? onDark
                        ? COLORS.primary
                        : COLORS.white
                      : onDark
                        ? COLORS.white
                        : COLORS.textSecondary
                  }
                >
                  {option.count}
                </AppText>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: SIZES.spaceSM, paddingVertical: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipLight: { backgroundColor: COLORS.surface, borderColor: COLORS.border },
  chipDark: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderColor: "rgba(255,255,255,0.22)",
  },
  selectedLight: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  selectedDark: { backgroundColor: COLORS.white, borderColor: COLORS.white },
  text: { fontSize: 14, fontWeight: "600" },
  count: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: { fontSize: 11, fontWeight: "700" },
});
