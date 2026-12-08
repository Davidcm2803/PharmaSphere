// Combina los carritos sin repetir productos ni superar el stock conocido.
export function mergeCartItems(accountItems, guestItems) {
  const items = new Map(accountItems.map((item) => [item.id_producto, item]));

  for (const guestItem of guestItems) {
    const id = guestItem.id_producto;
    const accountItem = items.get(id);
    const stock = guestItem.stock_total ?? accountItem?.stock_total;
    const quantity = Math.min((accountItem?.cantidad ?? 0) + guestItem.cantidad, stock ?? Infinity);

    if (quantity > 0) {
      items.set(id, { ...guestItem, cantidad: quantity, stock_total: stock });
    } else {
      items.delete(id);
    }
  }

  return [...items.values()];
}
