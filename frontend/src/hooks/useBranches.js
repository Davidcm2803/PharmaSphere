import useFetch from "./useFetch";
import { ENDPOINTS } from "../config/api";

// Sucursales activas para que el cliente elija dónde retirar. Devuelve { data, loading, error, refetch }
export const useBranchOptions = () => useFetch(ENDPOINTS.BRANCH_OPTIONS);

// Sucursales activas públicas para filtrar disponibilidad en la tienda
export const usePublicBranches = () => useFetch(ENDPOINTS.BRANCHES_PUBLIC);
