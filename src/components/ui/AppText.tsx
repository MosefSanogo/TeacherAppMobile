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
  heading: { fontSize: 28, fontWeight: "800", color: COLORS.text, letterSpacing: -0.6 },
  title: { fontSize: 18, fontWeight: "700", color: COLORS.text, letterSpacing: -0.2 },
  subtitle: { fontSize: 16, fontWeight: "600", color: COLORS.text, letterSpacing: -0.1 },
  body: { fontSize: 15, color: COLORS.text, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.textSecondary, letterSpacing: 0.1 },
  caption: { fontSize: 12.5, color: COLORS.textSecondary, lineHeight: 17 },
});
