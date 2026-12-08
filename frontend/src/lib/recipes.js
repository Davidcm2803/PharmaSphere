// Helpers para decidir en la tienda si un cliente puede comprar un medicamento con receta.

// La lista paginada del backend llega como { items, ... }; acepta también un arreglo plano
export const itemsDe = (data) => data?.items ?? (Array.isArray(data) ? data : []);

// Unidades que todavía se pueden comprar con una receta (autorizadas - ya compradas)
export const disponible = (r) =>
  r.cantidad_disponible ?? Math.max(0, r.cantidad - (r.cantidad_usada ?? 0));

// Estado de receta de UN producto, a partir de las recetas del cliente.
// El backend ya devuelve el estado efectivo (una vigente con fecha pasada llega como "vencida")
export function estadoReceta(recetas = [], idProducto) {
  const mias = recetas.filter((r) => r.id_producto === idProducto);
  const vigentes = mias
    .filter((r) => r.estado === "vigente")
    .map((r) => ({ ...r, disponible: disponible(r) }))
    .filter((r) => r.disponible > 0)
    .sort((a, b) => b.disponible - a.disponible);
  return {
    vigente: vigentes[0] ?? null,
    pendiente: mias.find((r) => r.estado === "pendiente") ?? null,
    rechazada: mias.find((r) => r.estado === "rechazada") ?? null,
  };
}

// ¿Alguna receta vigente tiene unidades para esta cantidad? (misma regla del backend)
export const cubre = (recetas, idProducto, cantidad) =>
  recetas.some(
    (r) =>
      r.id_producto === idProducto &&
      r.estado === "vigente" &&
      disponible(r) >= cantidad,
  );
