import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";

// Année scolaire saisie à la connexion (ex : "2025-2026").
// Vaut "" tant qu'elle n'est pas chargée : utiliser `enabled: !!annee`
// dans les requêtes pour ne pas appeler l'API avec une année vide.
export const useAnneeScolaire = () => {
  const [annee, setAnnee] = useState("");

  useFocusEffect(
    useCallback(() => {
      let active = true;
      AsyncStorage.getItem("anneeScolaire")
        .then((value) => {
          if (active) setAnnee(value ?? "");
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  return annee;
};
