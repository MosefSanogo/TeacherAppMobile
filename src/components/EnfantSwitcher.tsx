import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppText, Avatar } from "@/components/ui";
import { COLORS, SIZES } from "@/constants/theme";
import { useEnfants } from "@/context/EnfantContext";

// Choix de l'enfant affiché, posé sur l'en-tête bleu.
// Masqué quand le parent n'a qu'un enfant.
export function EnfantSwitcher() {
  const { enfants, enfant, selectEnfant } = useEnfants();

  if (enfants.length < 2) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {enfants.map((e) => {
        const selected = e.id === enfant?.id;
        return (
          <Pressable
            key={e.id}
            onPress={() => selectEnfant(e.id)}
            style={[styles.chip, selected && styles.selected]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${e.prenom} ${e.nom}`}
          >
            <Avatar name={`${e.prenom} ${e.nom}`} image={e.img} size={28} />
            <View>
              <AppText
                weight="700"
                color={selected ? COLORS.primaryDark : COLORS.white}
                numberOfLines={1}
              >
                {e.prenom}
              </AppText>
            </View>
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
    gap: SIZES.spaceSM,
    paddingLeft: 4,
    paddingRight: SIZES.spaceMD,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  selected: { backgroundColor: COLORS.white, borderColor: COLORS.white },
});
