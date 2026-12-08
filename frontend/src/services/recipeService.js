import { apiFetch, apiOpenFile, ENDPOINTS } from "../config/api";
import { buildQuery } from "../lib/query";

// Lista paginada (id_cliente, cedula, id_producto, estado, page, page_size)
export const listRecipes = (params = {}) =>
  apiFetch(`${ENDPOINTS.RECIPES}${buildQuery(params)}`);

export const getRecipe = (id) => apiFetch(`${ENDPOINTS.RECIPES}/${id}`);

export const createRecipe = (body) =>
  apiFetch(ENDPOINTS.RECIPES, { method: "POST", body });

export const updateRecipe = ({ id, body }) =>
  apiFetch(`${ENDPOINTS.RECIPES}/${id}`, { method: "PUT", body });

// Cliente: sube foto/PDF de su receta. Queda "pendiente" hasta que el personal la revise
export const uploadMyRecipe = ({ id_producto, cantidad, archivo }) => {
  const body = new FormData();
  body.append("id_producto", id_producto);
  body.append("cantidad", cantidad);
  body.append("archivo", archivo);
  return apiFetch(ENDPOINTS.RECIPES_ME, { method: "POST", body });
};

// Abre el archivo de una receta propia (el backend responde 404 si es de otro cliente)
export const openMyRecipeFile = (id) =>
  apiOpenFile(`${ENDPOINTS.RECIPES_ME}/${id}/archivo`);

// Personal: revisión de una receta subida por el cliente
export const approveRecipe = ({ id, body }) =>
  apiFetch(`${ENDPOINTS.RECIPES}/${id}/aprobar`, { method: "POST", body: body ?? {} });

export const rejectRecipe = ({ id, motivo }) =>
  apiFetch(`${ENDPOINTS.RECIPES}/${id}/rechazar`, { method: "POST", body: { motivo } });

export const openRecipeFile = (id) => apiOpenFile(`${ENDPOINTS.RECIPES}/${id}/archivo`);
