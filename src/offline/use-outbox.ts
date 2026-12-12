import { useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { useEcole } from "@/context/EcoleContext";

import { listOutbox, OutboxItem, subscribeOutbox } from "./outbox";
import { ownerOf } from "./sync";

// Saisies hors ligne de l'enseignant connecté (null pour les autres espaces)
export const useOfflineOwner = () => {
  const { userToken, userInfo, isParent, isEleve } = useAuth();
  const { ecole } = useEcole();
  if (!userToken || isParent || isEleve || !ecole) return null;
  return ownerOf(userInfo?.id, ecole.code);
};

export const useOutbox = () => {
  const owner = useOfflineOwner();
  // liste rattachée au compte qui l'a chargée (évite d'afficher celle
  // d'un autre compte après un changement de session)
  const [state, setState] = useState<{
    owner: string | null;
    items: OutboxItem[];
  }>({ owner: null, items: [] });

  useEffect(() => {
    if (!owner) return;
    const load = () => {
      listOutbox(owner)
        .then((items) => setState({ owner, items }))
        .catch(() => setState({ owner, items: [] }));
    };
    load();
    return subscribeOutbox(load);
  }, [owner]);

  const items = owner && state.owner === owner ? state.items : [];

  return {
    owner,
    items,
    pending: items.filter((i) => i.status === "pending"),
    failed: items.filter((i) => i.status === "failed"),
  };
};
