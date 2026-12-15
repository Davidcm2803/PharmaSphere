// Tope comprable en un solo pedido: el mayor stock disponible en una sola sucursal
export function maxStockPorSucursal(item) {
  const sucursales = item?.stock_por_sucursal;
  if (Array.isArray(sucursales) && sucursales.length > 0) {
    return Math.max(...sucursales.map((s) => Number(s.cantidad) || 0));
  }
  return Math.max(0, Number(item?.stock_total) || 0);
}

// Stock de un item en una sucursal puntual (0 si no hay registro en esa sucursal)
export function stockEnSucursal(item, idSucursal) {
  if (!idSucursal) return maxStockPorSucursal(item);
  const sucursales = item?.stock_por_sucursal;
  if (!Array.isArray(sucursales)) return 0;
  const found = sucursales.find((s) => Number(s.id_sucursal) === Number(idSucursal));
  return found ? Math.max(0, Number(found.cantidad) || 0) : 0;
}

// Combina los carritos sin repetir productos ni superar el stock comprable por sucursal.
export function mergeCartItems(accountItems, guestItems) {
  const items = new Map(accountItems.map((item) => [item.id_producto, item]));

  for (const guestItem of guestItems) {
    const id = guestItem.id_producto;
    const accountItem = items.get(id);
    const merged = {
      ...accountItem,
      ...guestItem,
      stock_por_sucursal:
        guestItem.stock_por_sucursal ?? accountItem?.stock_por_sucursal ?? [],
      stock_total: guestItem.stock_total ?? accountItem?.stock_total ?? 0,
    };
    const max = maxStockPorSucursal(merged);
    const quantity = Math.min((accountItem?.cantidad ?? 0) + guestItem.cantidad, max);

    if (quantity > 0) {
      items.set(id, { ...merged, cantidad: quantity });
    } else {
      items.delete(id);
    }
  }

  return [...items.values()];
}
