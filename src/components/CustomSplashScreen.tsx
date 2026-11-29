import { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { AppText } from "@/components/ui/AppText";
import { COLORS } from "@/constants/theme";

type Props = {
  onFinish: () => void;
};

// Écran d'ouverture : logo qui apparaît en douceur, puis fondu vers l'app
export default function CustomSplashScreen({ onFinish }: Props) {
  const scale = useSharedValue(0.85);
  const opacity = useSharedValue(1);

  useEffect(() => {
    scale.set(withSpring(1, { damping: 12, stiffness: 120 }));
    opacity.set(
      withDelay(
        1300,
        withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) }, (done) => {
          if (done) scheduleOnRN(onFinish);
        }),
      ),
    );
  }, [onFinish, opacity, scale]);

  const containerStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      <View style={[styles.glow, styles.glowGreen]} />
      <View style={[styles.glow, styles.glowOrange]} />

      <View style={styles.content}>
        <Animated.View style={[styles.logoBox, logoStyle]}>
          <Image
            source={require("../../assets/images/icone.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(450)}>
          <AppText style={styles.title}>EduQ</AppText>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(280).duration(450)}>
          <AppText style={styles.slogan}>L&apos;éducation connectée, simplement.</AppText>
        </Animated.View>
      </View>

      <Animated.View entering={FadeIn.delay(450).duration(500)} style={styles.footer}>
        <AppText style={styles.footerText}>Apprendre · Enseigner · Réussir</AppText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 999,
    elevation: 999,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  glow: { position: "absolute", width: 360, height: 360, borderRadius: 180 },
  glowGreen: { top: -120, right: -140, backgroundColor: "rgba(16,185,129,0.14)" },
  glowOrange: { bottom: -140, left: -150, backgroundColor: "rgba(251,146,60,0.14)" },
  content: { alignItems: "center" },
  logoBox: {
    width: 150,
    height: 150,
    borderRadius: 44,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
    shadowColor: COLORS.ink,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.1,
    shadowRadius: 30,
    elevation: 8,
  },
  logo: { width: 110, height: 110 },
  title: {
    fontSize: 36,
    fontWeight: "800",
    color: COLORS.ink,
    letterSpacing: -0.5,
    textAlign: "center",
  },
  slogan: {
    marginTop: 8,
    paddingHorizontal: 25,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  footer: { position: "absolute", bottom: 45 },
  footerText: { fontSize: 12, color: COLORS.textMuted, letterSpacing: 0.5 },
});
