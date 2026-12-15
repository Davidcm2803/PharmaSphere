import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ShoppingCart } from "lucide-react";
import PageHeader from "../../components/public/PageHeader";
import { StatePanel } from "../../components/layout/ProductList";
import CartItemRow from "../../components/layout/CartItemRow";
import CartSummary from "../../components/layout/CartSummary";
import { AuthModal } from "../../components/layout/AuthModal";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { getProductById } from "../../services/productService";

export default function CartPage() {
  const { items, count, total, setQuantity, removeItem, syncStock, clear } = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);

  // Actualiza stock por sucursal al abrir el carrito para evitar datos viejos en localStorage
  const itemIdsKey = items.map((i) => i.id_producto).sort((a, b) => a - b).join(",");
  useEffect(() => {
    if (!itemIdsKey) return;
    let cancelled = false;
    const ids = itemIdsKey.split(",").map(Number);
    Promise.all(ids.map((id) => getProductById(id).catch(() => null))).then((results) => {
      if (cancelled) return;
      const byId = {};
      results.forEach((p) => {
        if (p?.id_producto) byId[p.id_producto] = p;
      });
      if (Object.keys(byId).length > 0) syncStock(byId);
    });
    return () => {
      cancelled = true;
    };
  }, [itemIdsKey, syncStock]);

  // Admin y empleado usan el panel; solo los clientes compran
  const esStaff = Boolean(user) && user.rol !== "cliente";

  const handleCheckout = () => {
    if (!user) return setShowModal(true);
    navigate("/checkout");
  };

  const handleAuthSuccess = (loggedUser) => {
    if (loggedUser?.rol === "cliente") navigate("/checkout");
  };

  return (
    <>
      <PageHeader
        title="Carrito"
        className="max-lg:bg-linear-to-b max-lg:from-brand-accent max-lg:to-brand-background"
      >
        Revisa tus productos antes de comprar.
      </PageHeader>

      <div className="mx-auto min-h-[50vh] max-w-[1536px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {items.length === 0 ? (
          <StatePanel
            icon={ShoppingCart}
            title="Tu carrito está vacío"
            text="Explora la tienda y agrega lo que necesites."
            action="Ir a la tienda"
            onClick={() => navigate("/shop")}
            className="max-sm:bg-brand-card max-sm:px-4 max-sm:py-10"
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
            <section aria-label="Productos del carrito">
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id_producto}>
                    <CartItemRow
                      item={item}
                      onQuantityChange={setQuantity}
                      onRemove={removeItem}
                    />
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={clear}
                className="mt-2 inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-brand-danger transition-colors hover:bg-brand-danger-soft focus-visible:outline-2 focus-visible:outline-brand-danger lg:mt-4 lg:min-h-0"
              >
                Vaciar carrito
              </button>
            </section>

            <CartSummary count={count} total={total} compactOnMobile>
              {esStaff ? (
                <Alert type="info">
                  Estás con una cuenta del panel. Inicia sesión como cliente
                  para comprar.
                </Alert>
              ) : (
                <Button
                  className="min-h-11 w-full max-lg:bg-brand-accent-deep"
                  onClick={handleCheckout}
                  disabled={loading}
                >
                  {user
                    ? "Continuar con la compra"
                    : "Inicia sesión para comprar"}
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </Button>
              )}
            </CartSummary>
          </div>
        )}
      </div>

      {showModal && (
        <AuthModal
          onClose={() => setShowModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </>
  );
}
