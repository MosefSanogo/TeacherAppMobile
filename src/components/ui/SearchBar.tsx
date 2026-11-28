import { Search, X } from "lucide-react-native";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { COLORS, SIZES } from "@/constants/theme";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
};

// Barre de recherche, prévue pour être posée sur l'en-tête bleu
export function SearchBar({
  value,
  onChangeText,
  placeholder = "Rechercher...",
}: Props) {
  return (
    <View style={styles.container}>
      <Search size={20} color={COLORS.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel={placeholder}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText("")}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Effacer la recherche"
        >
          <X size={18} color={COLORS.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceSM,
    paddingHorizontal: SIZES.spaceLG,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.surface,
  },
  input: { flex: 1, fontSize: 15, color: COLORS.text, paddingVertical: 0 },
});
