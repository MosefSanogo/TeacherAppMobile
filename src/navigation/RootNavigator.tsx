import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { LoadingState } from "@/components/ui";
import { COLORS } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useEcole } from "@/context/EcoleContext";
import { EnfantProvider } from "@/context/EnfantContext";
import ActualiteDetailScreen from "@/screens/actualites/ActualiteDetailScreen";
import EcoleScreen from "@/screens/auth/EcoleScreen";
import LoginScreen from "@/screens/auth/LoginScreen";
import ChangePasswordScreen from "@/screens/auth/ChangePasswordScreen";
import WelcomeScreen from "@/screens/auth/WelcomeScreen";
import NouvelleDemandeScreen from "@/screens/demandes/NouvelleDemandeScreen";
import MessageDetailScreen from "@/screens/messages/MessageDetailScreen";
import MessagesScreen from "@/screens/messages/MessagesScreen";
import NotificationsScreen from "@/screens/messages/NotificationsScreen";
import EleveEnseignantsScreen from "@/screens/eleve/EleveEnseignantsScreen";
import EnfantDossierScreen from "@/screens/parent/EnfantDossierScreen";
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
import MainTabNavigator, {
  EleveTabNavigator,
  ParentTabNavigator,
} from "./MainTabNavigator";
import { RootStackParamList } from "./stacks/ScolariteStack";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const { userToken, isLoading, isParent, isEleve, profil, mustChange } =
    useAuth();
  // null seulement en mode plusieurs écoles, tant qu'aucune n'est choisie
  const { ecole } = useEcole();

  // Le temps de vérifier la session enregistrée
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <LoadingState />
      </View>
    );
  }

  return (
    <EnfantProvider>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          // transition fluide (style iOS, aussi sur Android)
          animation: "ios_from_right",
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        {ecole === null ? (
          // avant tout : à quelle école (quel serveur) l'app se relie
          <Stack.Screen name="Ecole" component={EcoleScreen} />
        ) : userToken === null ? (
          profil === null ? (
            // première ouverture : choix de l'espace (gardé sur le téléphone)
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
          ) : (
            <Stack.Screen name="login" component={LoginScreen} />
          )
        ) : mustChange ? (
          // mot de passe donné par l'école : à changer avant tout le reste
          <Stack.Screen
            name="ChangePassword"
            component={ChangePasswordScreen}
          />
        ) : isEleve ? (
          <Stack.Group>
            <Stack.Screen name="MainTabs" component={EleveTabNavigator} />
            <Stack.Screen
              name="EnfantDossier"
              component={EnfantDossierScreen}
            />
            <Stack.Screen
              name="EleveEnseignants"
              component={EleveEnseignantsScreen}
            />
            <Stack.Screen name="Messages" component={MessagesScreen} />
            <Stack.Screen
              name="MessageDetail"
              component={MessageDetailScreen}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
            />
            <Stack.Screen
              name="ActualiteDetail"
              component={ActualiteDetailScreen}
            />
          </Stack.Group>
        ) : isParent ? (
          <Stack.Group>
            <Stack.Screen name="MainTabs" component={ParentTabNavigator} />
            <Stack.Screen
              name="EnfantDossier"
              component={EnfantDossierScreen}
            />
            <Stack.Screen name="Messages" component={MessagesScreen} />
            <Stack.Screen
              name="MessageDetail"
              component={MessageDetailScreen}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
            />
            <Stack.Screen
              name="ActualiteDetail"
              component={ActualiteDetailScreen}
            />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="MainTabs" component={MainTabNavigator} />
            <Stack.Screen
              name="NouvelleDemande"
              component={NouvelleDemandeScreen}
            />
            <Stack.Screen name="Evaluations" component={EvaluationsScreen} />
            <Stack.Screen name="Compositions" component={CompositionsScreen} />
            <Stack.Screen name="Presences" component={PresencesScreen} />
            <Stack.Screen name="Resultats" component={ResultatScreen} />
            <Stack.Screen name="SaisieNote" component={SaisieNotesScreen} />
            <Stack.Screen name="Classes" component={ClassesScreen} />
            <Stack.Screen
              name="HistoriquePaie"
              component={HistoriquePaieScreen}
            />
            <Stack.Screen
              name="StudentProfil"
              component={StudentProfilScreen}
            />
            <Stack.Screen
              name="ResultatEleve"
              component={ResultatEleveScreen}
            />
            <Stack.Screen name="Messages" component={MessagesScreen} />
            <Stack.Screen
              name="MessageDetail"
              component={MessageDetailScreen}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
            />
            <Stack.Screen
              name="ActualiteDetail"
              component={ActualiteDetailScreen}
            />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </EnfantProvider>
  );
}
