import { LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { COLORS } from "@/constants/theme";

type Props = {
  icon: LucideIcon;
  color?: string;
  size?: number; // taille du carré
  solid?: boolean; // fond plein au lieu d'un fond pâle
};

// Icône dans un carré arrondi de couleur
export function IconBox({
  icon: Icon,
  color = COLORS.primary,
  size = 44,
  solid,
}: Props) {
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: solid ? color : `${color}1A`,
        },
      ]}
    >
      <Icon size={size * 0.48} color={solid ? COLORS.white : color} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
});
