import { api, withIdempotency } from "./api";

const register = async (data: any, key?: string) => {
  const response = await api.post(
    `/evaluations/create`,
    data,
    withIdempotency(key),
  );
  return response.data;
};
const deleteEval = async (id: number) => {
  const response = await api.delete(`/evaluations/delete/${id}`);
  return response.data;
};
export default {
  register,
  deleteEval,
};
