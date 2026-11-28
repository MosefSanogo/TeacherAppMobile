import { LucideIcon } from "lucide-react-native";
import { ReactNode, useState } from "react";
import { StyleSheet, TextInput, TextInputProps, View } from "react-native";

import { COLORS, SIZES } from "@/constants/theme";
import { AppText } from "./AppText";

type Props = TextInputProps & {
  label?: string;
  icon?: LucideIcon;
  error?: string;
  hint?: string;
  right?: ReactNode;
};

export function TextField({
  label,
  icon: Icon,
  error,
  hint,
  right,
  style,
  multiline,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      {label && (
        <AppText variant="label" style={styles.label}>
          {label}
        </AppText>
      )}
      <View
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.focused,
          !!error && styles.error,
        ]}
      >
        {Icon && (
          <Icon
            size={20}
            color={focused ? COLORS.primary : COLORS.textSecondary}
          />
        )}
        <TextInput
          placeholderTextColor={COLORS.textMuted}
          style={[styles.text, multiline && styles.textMultiline, style]}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          {...rest}
        />
        {right}
      </View>
      {error ? (
        <AppText variant="caption" color={COLORS.danger} style={styles.help}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" style={styles.help}>
          {hint}
        </AppText>
      ) : null}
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
  multiline: { alignItems: "flex-start", paddingVertical: SIZES.spaceMD },
  focused: { borderColor: COLORS.primary, backgroundColor: COLORS.white },
  error: { borderColor: COLORS.danger },
  text: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
    paddingVertical: SIZES.spaceSM,
  },
  textMultiline: { minHeight: 110, paddingVertical: 0 },
  help: { marginTop: 6 },
});
