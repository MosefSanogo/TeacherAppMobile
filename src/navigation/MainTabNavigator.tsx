import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  CalendarDays,
  FileText,
  GraduationCap,
  House,
  LucideIcon,
  UserRound,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS } from "@/constants/theme";
import DemandesScreen from "@/screens/demandes/DemandesScreen";
import HomeScreen from "@/screens/home/HomeScreen";
import PlanningScreen from "@/screens/planning/PlanningScreen";
import ProfilScreen from "@/screens/profil/ProfilScreen";
import ScolariteScreen from "@/screens/scolarite/ScolariteScreen";

const Tab = createBottomTabNavigator();

const TABS: {
  name: string;
  label: string;
  icon: LucideIcon;
  component: React.ComponentType<any>;
}[] = [
  { name: "Home", label: "Accueil", icon: House, component: HomeScreen },
  { name: "Planning", label: "Planning", icon: CalendarDays, component: PlanningScreen },
  { name: "Scolarite", label: "Scolarité", icon: GraduationCap, component: ScolariteScreen },
  { name: "Demandes", label: "Demandes", icon: FileText, component: DemandesScreen },
  { name: "Profile", label: "Profil", icon: UserRound, component: ProfilScreen },
];

const MainTabNavigator = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      id="MainTabs"
      screenOptions={{
        headerShown: false,
        lazy: true,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700", marginTop: 2 },
      }}
    >
      {TABS.map(({ name, label, icon: Icon, component }) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            tabBarLabel: label,
            tabBarAccessibilityLabel: label,
            tabBarIcon: ({ focused, color }) => (
              <View style={[styles.icon, focused && styles.iconActive]}>
                <Icon size={22} color={color} strokeWidth={focused ? 2.4 : 2} />
              </View>
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
};

export default MainTabNavigator;

const styles = StyleSheet.create({
  icon: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  iconActive: { backgroundColor: COLORS.primaryLight },
});
