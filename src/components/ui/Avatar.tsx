import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { colorFor } from "@/utils/color";
import { AppText } from "./AppText";

type Props = {
  name: string; // "Prénom Nom"
  image?: string | null; // photo en base64
  size?: number;
};

export function Avatar({ name, image, size = 44 }: Props) {
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";

  const radius = size * 0.34;

  if (image) {
    return (
      <Image
        source={{ uri: `data:image/jpeg;base64,${image}` }}
        style={{ width: size, height: size, borderRadius: radius }}
        contentFit="cover"
      />
    );
  }

  const color = colorFor(name);
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: `${color}1F`,
        },
      ]}
    >
      <AppText style={{ fontSize: size * 0.36, fontWeight: "800" }} color={color}>
        {initials}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
});

