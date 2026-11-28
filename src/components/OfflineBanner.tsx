import { useNetInfo } from "@react-native-community/netinfo";
import { WifiOff } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS } from "@/constants/theme";
import { AppText } from "./ui/AppText";

// Pastille flottante affichée tant qu'il n'y a pas de connexion
export const OfflineBanner = () => {
  const netInfo = useNetInfo();
  const insets = useSafeAreaInsets();

  if (netInfo.isConnected !== false) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.wrapper, { top: insets.top + 6 }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.banner}>
        <WifiOff size={16} color={COLORS.white} />
        <AppText style={styles.text}>Pas de connexion Internet</AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 100,
    elevation: 100,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.text,
  },
  text: { color: COLORS.white, fontSize: 13, fontWeight: "700" },
});
