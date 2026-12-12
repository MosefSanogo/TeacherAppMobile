import { api, withIdempotency } from "./api";

const create = async (data: any, key?: string) => {
  const response = await api.post(`/notes/create`, data, withIdempotency(key));
  return response.data;
};

const createComp = async (data: any, key?: string) => {
  const response = await api.post(
    `/notes/createCompo`,
    data,
    withIdempotency(key),
  );
  return response.data;
};

const getStudentNotes = async (idEleve: number, annee: string, idC: number) => {
  const response = await api.get(
    `/notes/findAllNotes/${idEleve}/${annee}/${idC}`,
  );
  return response.data;
};
const getStudentCompo = async (idEleve: number, annee: string, idC: number) => {
  const response = await api.get(
    `/notes/findAllComp/${idEleve}/${annee}/${idC}`,
  );
  return response.data;
};

const updateNote = async (id: number, note: number, key?: string) => {
  const response = await api.post(
    "/notes/updateNote",
    { id, note },
    withIdempotency(key),
  );
  return response.data;
};

const updateCompo = async (id: number, note: number, key?: string) => {
  const response = await api.post(
    "/notes/updateCompo",
    { id, note },
    withIdempotency(key),
  );
  return response.data;
};

export default {
  create,
  createComp,
  getStudentNotes,
  getStudentCompo,
  updateCompo,
  updateNote,
};
