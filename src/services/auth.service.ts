import { api } from "./api";
// Enseignants (table user)
const login = async (data: object) => {
  const response = await api.post(`/auth/login`, data);
  return response.data;
};

// Élèves et parents (comptes créés par l'administration, table acces)
const loginPortail = async (data: {
  username: string;
  password: string;
  ecole: string;
  profil: "eleve" | "parent";
}) => {
  const response = await api.post(`/auth/portail/login`, data);
  return response.data;
};

// Changement de mot de passe (obligatoire à la 1re connexion).
// Renvoie un nouveau token et le profil mis à jour.
const changePassword = async (ancien: string, nouveau: string) => {
  const response = await api.post(`/auth/portail/password`, {
    ancien,
    nouveau,
  });
  return response.data;
};

export default {
  login,
  loginPortail,
  changePassword,
};
