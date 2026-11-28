import { Check, ChevronDown, LucideIcon } from "lucide-react-native";
import { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";

export type SelectOption = { value: string; label: string; hint?: string };

type Props = {
  label: string;
  placeholder: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  icon?: LucideIcon;
  disabled?: boolean;
  emptyMessage?: string;
};

// Champ de sélection : ouvre une feuille en bas de l'écran
export function SelectField({
  label,
  placeholder,
  value,
  options,
  onChange,
  icon: Icon,
  disabled,
  emptyMessage = "Aucun choix disponible",
}: Props) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.field}>
      <AppText variant="label" style={styles.label}>
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${selected?.label ?? placeholder}`}
        style={({ pressed }) => [
          styles.input,
          pressed && { borderColor: COLORS.primary },
          disabled && { opacity: 0.5 },
        ]}
      >
        {Icon && <Icon size={20} color={COLORS.primary} />}
        <AppText
          style={{ flex: 1 }}
          color={selected ? COLORS.text : COLORS.textMuted}
          numberOfLines={1}
        >
          {selected?.label ?? placeholder}
        </AppText>
        <ChevronDown size={20} color={COLORS.textSecondary} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.sheet, { paddingBottom: insets.bottom + SIZES.spaceLG }]}
            onPress={() => {}}
          >
            <View style={styles.handle} />
            <AppText variant="title" style={{ marginBottom: SIZES.spaceMD }}>
              {label}
            </AppText>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              style={{ maxHeight: 420 }}
              ListEmptyComponent={
                <AppText variant="caption" style={{ paddingVertical: 20 }}>
                  {emptyMessage}
                </AppText>
              }
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      isSelected && styles.optionSelected,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <AppText
                        weight={isSelected ? "700" : "500"}
                        color={isSelected ? COLORS.primary : COLORS.text}
                      >
                        {item.label}
                      </AppText>
                      {item.hint && (
                        <AppText variant="caption">{item.hint}</AppText>
                      )}
                    </View>
                    {isSelected && <Check size={20} color={COLORS.primary} />}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: SIZES.spaceLG },
  label: { marginBottom: SIZES.spaceSM },
  input: {
    minHeight: SIZES.inputHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingHorizontal: SIZES.spaceLG,
    borderRadius: SIZES.radiusMD,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SIZES.spaceLG,
    paddingTop: SIZES.spaceMD,
  },
  handle: {
    alignSelf: "center",
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    marginBottom: SIZES.spaceLG,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
    paddingHorizontal: SIZES.spaceMD,
    borderRadius: SIZES.radiusMD,
    marginBottom: 4,
  },
  optionSelected: { backgroundColor: COLORS.primarySoft },
});
