import { StyleSheet, Text, type TextProps } from "react-native";

import { COLORS } from "@/constants/theme";

type Variant = "heading" | "title" | "subtitle" | "body" | "label" | "caption";

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  weight?: "400" | "500" | "600" | "700" | "800";
  center?: boolean;
};

export function AppText({
  variant = "body",
  color,
  weight,
  center,
  style,
  ...rest
}: Props) {
  return (
    <Text
      style={[
        styles[variant],
        color ? { color } : null,
        weight ? { fontWeight: weight } : null,
        center ? { textAlign: "center" } : null,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 26, fontWeight: "800", color: COLORS.text },
  title: { fontSize: 18, fontWeight: "700", color: COLORS.text },
  subtitle: { fontSize: 16, fontWeight: "600", color: COLORS.text },
  body: { fontSize: 15, color: COLORS.text, lineHeight: 21 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.textSecondary },
  caption: { fontSize: 12, color: COLORS.textSecondary },
});
