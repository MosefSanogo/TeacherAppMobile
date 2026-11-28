import { createNavigationContainerRef } from "@react-navigation/native";

import { RootStackParamList } from "./stacks/ScolariteStack";

// Permet de naviguer hors d'un écran (ex : quand on touche une notification)
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
