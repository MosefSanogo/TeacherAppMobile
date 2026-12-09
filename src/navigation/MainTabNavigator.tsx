import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  BarChart3,
  CalendarDays,
  FileText,
  GraduationCap,
  House,
  LucideIcon,
  Newspaper,
  UserRound,
  Wallet,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS } from "@/constants/theme";
import ActualitesScreen from "@/screens/actualites/ActualitesScreen";
import DemandesScreen from "@/screens/demandes/DemandesScreen";
import HomeScreen from "@/screens/home/HomeScreen";
import EleveHomeScreen from "@/screens/eleve/EleveHomeScreen";
import ElevePlanningScreen from "@/screens/eleve/ElevePlanningScreen";
import EleveProfilScreen from "@/screens/eleve/EleveProfilScreen";
import ParentHomeScreen from "@/screens/parent/ParentHomeScreen";
import ParentNotesScreen from "@/screens/parent/ParentNotesScreen";
import ParentPaiementsScreen from "@/screens/parent/ParentPaiementsScreen";
import ParentProfilScreen from "@/screens/parent/ParentProfilScreen";
import PlanningScreen from "@/screens/planning/PlanningScreen";
import ProfilScreen from "@/screens/profil/ProfilScreen";
import ScolariteScreen from "@/screens/scolarite/ScolariteScreen";

const Tab = createBottomTabNavigator();

type TabConfig = {
  name: string;
  label: string;
  icon: LucideIcon;
  component: React.ComponentType<any>;
}[];

// Espace enseignant
const TEACHER_TABS: TabConfig = [
  { name: "Home", label: "Accueil", icon: House, component: HomeScreen },
  {
    name: "Actualites",
    label: "Actu",
    icon: Newspaper,
    component: ActualitesScreen,
  },
  {
    name: "Planning",
    label: "Planning",
    icon: CalendarDays,
    component: PlanningScreen,
  },
  {
    name: "Scolarite",
    label: "Scolarité",
    icon: GraduationCap,
    component: ScolariteScreen,
  },
  {
    name: "Demandes",
    label: "Demandes",
    icon: FileText,
    component: DemandesScreen,
  },
  {
    name: "Profile",
    label: "Profil",
    icon: UserRound,
    component: ProfilScreen,
  },
];

// Espace parent (mêmes noms "Home", "Actualites" et "Profile" pour les liens des notifications)
const PARENT_TABS: TabConfig = [
  { name: "Home", label: "Accueil", icon: House, component: ParentHomeScreen },
  {
    name: "Actualites",
    label: "Actu",
    icon: Newspaper,
    component: ActualitesScreen,
  },
  {
    name: "Notes",
    label: "Notes",
    icon: BarChart3,
    component: ParentNotesScreen,
  },
  {
    name: "Paiements",
    label: "Paiements",
    icon: Wallet,
    component: ParentPaiementsScreen,
  },
  {
    name: "Profile",
    label: "Profil",
    icon: UserRound,
    component: ParentProfilScreen,
  },
];

// Espace élève (écrans Notes et Paiements partagés avec le parent)
const ELEVE_TABS: TabConfig = [
  { name: "Home", label: "Accueil", icon: House, component: EleveHomeScreen },
  {
    name: "Actualites",
    label: "Actu",
    icon: Newspaper,
    component: ActualitesScreen,
  },
  {
    name: "Notes",
    label: "Notes",
    icon: BarChart3,
    component: ParentNotesScreen,
  },
  {
    name: "Planning",
    label: "Cours",
    icon: CalendarDays,
    component: ElevePlanningScreen,
  },
  {
    name: "Paiements",
    label: "Paiements",
    icon: Wallet,
    component: ParentPaiementsScreen,
  },
  {
    name: "Profile",
    label: "Profil",
    icon: UserRound,
    component: EleveProfilScreen,
  },
];

const TabsNavigator = ({ tabs }: { tabs: TabConfig }) => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      id="MainTabs"
      screenOptions={{
        headerShown: false,
        lazy: true,
        tabBarHideOnKeyboard: true,
        // glissement léger entre onglets
        animation: "shift",
        tabBarActiveTintColor: COLORS.ink,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopWidth: 0,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          height: 68 + insets.bottom,
          paddingTop: 10,
          paddingBottom: insets.bottom + 8,
          position: "absolute",
          shadowColor: COLORS.ink,
          shadowOffset: { width: 0, height: -6 },
          shadowOpacity: 0.06,
          shadowRadius: 18,
          elevation: 16,
        },
        // la barre est posée sur l'écran : on garde le fond derrière ses coins arrondis
        sceneStyle: { backgroundColor: COLORS.background, paddingBottom: 60 + insets.bottom },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700", marginTop: 3 },
      }}
    >
      {tabs.map(({ name, label, icon: Icon, component }) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            tabBarLabel: label,
            tabBarAccessibilityLabel: label,
            tabBarIcon: ({ focused, color }) => (
              <View style={[styles.icon, focused && styles.iconActive]}>
                <Icon
                  size={21}
                  color={focused ? COLORS.white : color}
                  strokeWidth={focused ? 2.3 : 2}
                />
              </View>
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
};

const MainTabNavigator = () => <TabsNavigator tabs={TEACHER_TABS} />;
export const ParentTabNavigator = () => <TabsNavigator tabs={PARENT_TABS} />;
export const EleveTabNavigator = () => <TabsNavigator tabs={ELEVE_TABS} />;

export default MainTabNavigator;

const styles = StyleSheet.create({
  icon: {
    width: 54,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  iconActive: { backgroundColor: COLORS.ink },
});
