import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { LoadingState } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import LoginScreen from "@/screens/auth/LoginScreen";
import NouvelleDemandeScreen from "@/screens/demandes/NouvelleDemandeScreen";
import MessageDetailScreen from "@/screens/messages/MessageDetailScreen";
import MessagesScreen from "@/screens/messages/MessagesScreen";
import NotificationsScreen from "@/screens/messages/NotificationsScreen";
import HistoriquePaieScreen from "@/screens/profil/HistoriquePaieScreen";
import ClassesScreen from "@/screens/scolarite/ClassesScreen";
import CompositionsScreen from "@/screens/scolarite/CompositionsScreen";
import EvaluationsScreen from "@/screens/scolarite/EvaluationsScreen";
import PresencesScreen from "@/screens/scolarite/PresencesScreen";
import ResultatEleveScreen from "@/screens/scolarite/ResultatEleveScreen";
import ResultatScreen from "@/screens/scolarite/ResultatScreen";
import SaisieNotesScreen from "@/screens/scolarite/SaisieNotesScreen";
import StudentProfilScreen from "@/screens/scolarite/StudentProfilScreen";
import { View } from "react-native";
import MainTabNavigator from "./MainTabNavigator";
import { RootStackParamList } from "./stacks/ScolariteStack";

const Stack = createNativeStackNavigator<RootStackParamList & { login: undefined }>();

export default function RootStackNavigator() {
  const { userToken, isLoading } = useAuth();

  // Le temps de vérifier la session enregistrée
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <LoadingState />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: "slide_from_right" }}
    >
      {userToken === null ? (
        <Stack.Screen name="login" component={LoginScreen} />
      ) : (
        <Stack.Group>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          <Stack.Screen name="NouvelleDemande" component={NouvelleDemandeScreen} />
          <Stack.Screen name="Evaluations" component={EvaluationsScreen} />
          <Stack.Screen name="Compositions" component={CompositionsScreen} />
          <Stack.Screen name="Presences" component={PresencesScreen} />
          <Stack.Screen name="Resultats" component={ResultatScreen} />
          <Stack.Screen name="SaisieNote" component={SaisieNotesScreen} />
          <Stack.Screen name="Classes" component={ClassesScreen} />
          <Stack.Screen name="HistoriquePaie" component={HistoriquePaieScreen} />
          <Stack.Screen name="StudentProfil" component={StudentProfilScreen} />
          <Stack.Screen name="ResultatEleve" component={ResultatEleveScreen} />
          <Stack.Screen name="Messages" component={MessagesScreen} />
          <Stack.Screen name="MessageDetail" component={MessageDetailScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}
