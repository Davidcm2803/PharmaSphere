import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { maxStockPorSucursal, mergeCartItems } from "../lib/cartItems";

// Clave vieja (un solo carrito para todos). Se borra: mezclaba los carritos de distintas cuentas
const LEGACY_CART_KEY = "pharmasphere_cart";
try {
  localStorage.removeItem(LEGACY_CART_KEY);
} catch {
  // localStorage no disponible: no hay nada que limpiar
}

// Cada cuenta tiene su propio carrito: "pharmasphere_cart:u12" (usuario 12) o "pharmasphere_cart:guest"
const cartKey = (owner) => `pharmasphere_cart:${owner}`;

// Lee el carrito de ese dueño. Si localStorage no está disponible o el JSON está dañado, empieza vacío
const loadCart = (owner) => {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey(owner)));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, loading } = useAuth();

  // Dueño actual del carrito. "pending" = todavía no sabemos quién es (se está validando el token)
  const owner = loading ? "pending" : user ? `u${user.id_usuario}` : "guest";

  // Solo el inicio de sesión de un cliente transfiere el carrito de invitado.
  const [cart, setCart] = useState(() => ({ owner, items: loadCart(owner) }));
  const completedTransfer = useRef(null);
  if (cart.owner !== owner) {
    const accountItems = loadCart(owner);
    if (cart.owner === "guest" && user?.rol === "cliente" && !loading && cart.items.length > 0) {
      setCart({
        owner,
        items: mergeCartItems(accountItems, cart.items),
        guestTransfer: { snapshot: JSON.stringify(cart.items) },
      });
    } else {
      setCart({ owner, items: accountItems });
    }
  }
  const items = useMemo(
    () => (cart.owner === owner ? cart.items : []),
    [cart, owner],
  );

  // Cada cambio del carrito se guarda en la clave de su dueño, así sobrevive a recargar la página
  useEffect(() => {
    if (cart.owner === "pending") return;
    try {
      localStorage.setItem(cartKey(cart.owner), JSON.stringify(cart.items));
      if (cart.guestTransfer && completedTransfer.current !== cart.guestTransfer) {
        // Borra el carrito de invitado después de guardar la cuenta y solo si nadie lo cambió.
        if (localStorage.getItem(cartKey("guest")) === cart.guestTransfer.snapshot) {
          localStorage.removeItem(cartKey("guest"));
        }
        completedTransfer.current = cart.guestTransfer;
      }
    } catch {
      // localStorage no disponible: el carrito solo vive en esta sesión
    }
  }, [cart]);

  // Cambia solo los items del dueño actual
  const updateItems = useCallback(
    (fn) =>
      setCart((current) =>
        current.owner === "pending"
          ? current
          : { ...current, items: fn(current.items) },
      ),
    [],
  );

  // Guarda lo necesario para pintar el carrito y limita al máximo comprable en una sucursal
  const addItem = useCallback(
    (product, cantidad = 1) => {
      updateItems((current) => {
        const stockSucursales = Array.isArray(product.stock_por_sucursal)
          ? product.stock_por_sucursal
          : [];
        const max = maxStockPorSucursal(product);
        if (max < 1) return current;

        const existing = current.find(
          (i) => i.id_producto === product.id_producto,
        );

        if (existing) {
          return current.map((i) =>
            i.id_producto === product.id_producto
              ? {
                  ...i,
                  precio: Number(product.precio ?? i.precio),
                  stock_total: Number(product.stock_total ?? i.stock_total ?? max),
                  stock_por_sucursal: stockSucursales.length
                    ? stockSucursales
                    : (i.stock_por_sucursal ?? []),
                  cantidad: Math.min(i.cantidad + cantidad, max),
                }
              : i,
          );
        }

        return [
          ...current,
          {
            id_producto: product.id_producto,
            nombre: product.nombre,
            precio: Number(product.precio),
            imagen_url: product.imagen_url ?? null,
            requiere_receta: Boolean(product.requiere_receta),
            stock_total: Number(product.stock_total ?? max),
            stock_por_sucursal: stockSucursales,
            cantidad: Math.min(cantidad, max),
          },
        ];
      });
    },
    [updateItems],
  );

  // Sincroniza stock/precio real desde el backend y ajusta cantidades que excedan el máximo
  const syncStock = useCallback(
    (productsById) => {
      updateItems((current) =>
        current.map((i) => {
          const fresh = productsById[i.id_producto];
          if (!fresh) return i;
          const updated = {
            ...i,
            precio: Number(fresh.precio ?? i.precio),
            stock_total: Number(fresh.stock_total ?? 0),
            stock_por_sucursal: Array.isArray(fresh.stock_por_sucursal)
              ? fresh.stock_por_sucursal
              : [],
          };
          const max = maxStockPorSucursal(updated);
          return {
            ...updated,
            cantidad: max > 0 ? Math.min(i.cantidad, max) : i.cantidad,
          };
        }),
      );
    },
    [updateItems],
  );

  const removeItem = useCallback(
    (id_producto) => {
      updateItems((current) =>
        current.filter((i) => i.id_producto !== id_producto),
      );
    },
    [updateItems],
  );

  // Si la cantidad llega a 0 o menos, el producto se quita
  const setQuantity = useCallback(
    (id_producto, cantidad) => {
      updateItems((current) =>
        current
          .map((i) => {
            if (i.id_producto !== id_producto) return i;
            const max = maxStockPorSucursal(i);
            const clamped = max > 0 ? Math.min(cantidad, max) : 0;
            return { ...i, cantidad: clamped };
          })
          .filter((i) => i.cantidad > 0),
      );
    },
    [updateItems],
  );

  const clear = useCallback(() => updateItems(() => []), [updateItems]);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.cantidad, 0),
      total: items.reduce((sum, i) => sum + i.precio * i.cantidad, 0),
      addItem,
      removeItem,
      setQuantity,
      syncStock,
      clear,
    }),
    [items, addItem, removeItem, setQuantity, syncStock, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);
