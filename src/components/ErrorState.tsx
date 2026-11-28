import { AlertCircle, RefreshCw, WifiOff } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { COLORS, SIZES } from "@/constants/theme";
import { AppText } from "./ui/AppText";
import { Button } from "./ui/Button";
import { IconBox } from "./ui/IconBox";

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  isNetworkError?: boolean;
}

// À placer sous l'en-tête de l'écran (le bouton retour reste accessible)
export function ErrorState({
  message,
  onRetry,
  isNetworkError = false,
}: ErrorStateProps) {
  const defaultMessage = isNetworkError
    ? "Impossible de se connecter. Vérifiez votre réseau et réessayez."
    : "Une erreur est survenue lors du chargement des données.";

  return (
    <View style={styles.container}>
      <IconBox
        icon={isNetworkError ? WifiOff : AlertCircle}
        color={COLORS.danger}
        size={72}
      />
      <AppText variant="title" center style={{ marginTop: SIZES.spaceLG }}>
        {isNetworkError ? "Hors ligne" : "Oups, un problème"}
      </AppText>
      <AppText variant="caption" center style={styles.message}>
        {message || defaultMessage}
      </AppText>
      {onRetry && (
        <Button
          title="Réessayer"
          icon={RefreshCw}
          onPress={onRetry}
          style={{ marginTop: SIZES.spaceXL, minWidth: 180 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SIZES.spaceXL,
  },
  message: { marginTop: SIZES.spaceSM, maxWidth: 300, lineHeight: 19 },
});
