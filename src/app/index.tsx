import RootStackNavigator from "@/navigation/RootNavigator";
import Ionicons from "@expo/vector-icons/Ionicons";
import { NavigationContainer } from "@react-navigation/native";
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import CustomSplashScreen from "@/components/CustomSplashScreen";
import { NotificationsBridge } from "@/components/NotificationsBridge";
import { OfflineBanner } from "@/components/OfflineBanner";
import { OfflineSyncBridge } from "@/components/OfflineSyncBridge";
import { RealtimeBridge } from "@/components/RealtimeBridge";
import { COLORS } from "@/constants/theme";
import { AuthProvider } from "@/context/AuthContext";
import { EcoleProvider } from "@/context/EcoleContext";
import { navigationRef } from "@/navigation/navigationRef";
import { queryPersister } from "@/offline/query-cache";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 60 * 24,
      retry: 2,
      refetchOnWindowFocus: true,
      // chaque requête réussie est gardée dans SQLite (mode hors ligne)
      persister: queryPersister.persisterFn,
    },
  },
});

// React Native n'a pas de "focus de fenêtre" : on rafraîchit les
// données quand l'app revient au premier plan.
const useAppFocusRefetch = () => {
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });
    return () => sub.remove();
  }, []);
};

const navigationTheme = {
  dark: false,
  colors: {
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.text,
    border: COLORS.border,
    notification: COLORS.danger,
  },
  fonts: {
    regular: { fontFamily: "System", fontWeight: "400" as const },
    medium: { fontFamily: "System", fontWeight: "500" as const },
    bold: { fontFamily: "System", fontWeight: "700" as const },
    heavy: { fontFamily: "System", fontWeight: "800" as const },
  },
};

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
  });

  const [showCustomSplash, setShowCustomSplash] = useState(true);
  useAppFocusRefetch();

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded || fontError) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  const hideSplash = useCallback(() => setShowCustomSplash(false), []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        {/* L'école (adresse de l'API) est connue avant la session */}
        <EcoleProvider>
          <AuthProvider>
            <View
              style={{ flex: 1, backgroundColor: COLORS.background }}
              onLayout={onLayoutRootView}
            >
              <OfflineBanner />

              <NavigationContainer ref={navigationRef} theme={navigationTheme}>
                <RootStackNavigator />
                <NotificationsBridge />
                <RealtimeBridge />
                <OfflineSyncBridge />
              </NavigationContainer>

              {showCustomSplash && <CustomSplashScreen onFinish={hideSplash} />}
            </View>
          </AuthProvider>
        </EcoleProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
