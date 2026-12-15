import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import PageHeader from "../../components/public/PageHeader";
import CartSummary from "../../components/layout/CartSummary";
import CheckoutForm, {
  CHECKOUT_FORM_ID,
} from "../../components/layout/CheckoutForm";
import CheckoutItems from "../../components/layout/CheckoutItems";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useBranchOptions } from "../../hooks/useBranches";
import { useCreateSale } from "../../hooks/useSales";
import { useMyRxRecipes } from "../../hooks/useRecipes";
import { cubre, itemsDe } from "../../lib/recipes";
import { stockEnSucursal } from "../../lib/cartItems";
import { getProductById } from "../../services/productService";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, count, total, setQuantity, removeItem, syncStock, clear } = useCart();
  const navigate = useNavigate();
  const {
    data: branches,
    loading,
    error: branchesError,
    refetch,
  } = useBranchOptions();
  const { submit, submitting, error } = useCreateSale();
  const [selectedBranchId, setSelectedBranchId] = useState("");

  // Sincroniza stock en vivo por sucursal para todos los productos del carrito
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

  const selectedBranch = branches?.find(
    (b) => String(b.id_sucursal) === String(selectedBranchId),
  );
  const sinStockSucursal = selectedBranch
    ? items
        .map((i) => ({
          ...i,
          disponibleSucursal: stockEnSucursal(i, selectedBranch.id_sucursal),
        }))
        .filter((i) => i.cantidad > i.disponibleSucursal)
    : [];

  const hayRx = items.some((i) => i.requiere_receta);
  const { data: recetasData, loading: recetasLoading } = useMyRxRecipes(
    hayRx && user?.rol === "cliente",
  );
  const sinReceta = recetasData
    ? items.filter(
        (i) =>
          i.requiere_receta &&
          !cubre(itemsDe(recetasData), i.id_producto, i.cantidad),
      )
    : [];
  // Al terminar la compra el carrito queda vacío: así no se redirige de vuelta a /cart
  const [done, setDone] = useState(false);

  if (items.length === 0 && !done) return <Navigate to="/cart" replace />;

  const ajustarAlStockDeSucursal = () => {
    sinStockSucursal.forEach((i) => {
      setQuantity(i.id_producto, i.disponibleSucursal);
    });
  };

  const handleSubmit = async (values) => {
    if (sinReceta.length > 0 || sinStockSucursal.length > 0) return;
    const venta = await submit({
      id_sucursal: Number(values.id_sucursal),
      items: items.map(({ id_producto, cantidad }) => ({
        id_producto,
        cantidad,
      })),
      telefono: values.telefono.trim() || null,
      cedula: values.cedula.trim() || null,
    });
    if (!venta) return;
    setDone(true);
    clear();
    navigate("/checkout/exito", { replace: true, state: { venta } });
  };

  const ready = !loading && !branchesError && branches?.length > 0;

  return (
    <>
      <PageHeader title="Finalizar compra">
        Elige dónde retirar y confirma tu pedido.
      </PageHeader>

      <div className="mx-auto min-h-[60vh] max-w-[1536px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
          <div className="min-w-0 space-y-4 sm:space-y-6">
            {error && (
              <Alert type="error">
                <p className="font-semibold">No pudimos completar tu compra</p>
                <ul className="mt-1 list-disc pl-5">
                  {error.split("; ").map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
                <Link
                  to="/cart"
                  className="mt-2 inline-block font-semibold underline"
                >
                  Revisar mi carrito
                </Link>
              </Alert>
            )}

            {sinReceta.length > 0 && (
              <Alert type="warning">
                <p className="font-semibold">
                  Falta una receta vigente para:
                </p>
                <ul className="mt-1 list-disc pl-5">
                  {sinReceta.map((i) => (
                    <li key={i.id_producto}>
                      {i.nombre} ({i.cantidad} u.)
                    </li>
                  ))}
                </ul>
                <Link
                  to="/recipes"
                  className="mt-2 inline-block font-semibold underline"
                >
                  Ver mis recetas
                </Link>
              </Alert>
            )}

            {loading && (
              <div
                className="h-80 animate-pulse rounded-3xl bg-brand-muted"
                aria-busy="true"
              />
            )}

            {branchesError && (
              <Alert type="error">
                <p>No pudimos cargar las sucursales: {branchesError}</p>
                <button
                  type="button"
                  onClick={refetch}
                  className="mt-2 font-semibold underline"
                >
                  Reintentar
                </button>
              </Alert>
            )}

            {!loading && !branchesError && !branches?.length && (
              <Alert type="warning">
                No hay sucursales disponibles para retirar en este momento.
              </Alert>
            )}

            {sinStockSucursal.length > 0 && selectedBranch && (
              <Alert type="warning">
                <p className="font-semibold">
                  Stock insuficiente en {selectedBranch.nombre}:
                </p>
                <ul className="mt-1 list-disc pl-5">
                  {sinStockSucursal.map((i) => (
                    <li key={i.id_producto}>
                      {i.nombre}: pediste {i.cantidad} u., pero hay{" "}
                      {i.disponibleSucursal} u. disponibles en esta sede
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={ajustarAlStockDeSucursal}
                    className="font-semibold underline"
                  >
                    Ajustar cantidades al stock de {selectedBranch.nombre}
                  </button>
                  <Link to="/cart" className="font-semibold underline">
                    Editar carrito
                  </Link>
                </div>
              </Alert>
            )}

            {ready && (
              <CheckoutForm
                user={user}
                branches={branches}
                onSubmit={handleSubmit}
                onBranchChange={setSelectedBranchId}
              />
            )}

            <CheckoutItems
              items={items}
              selectedBranchId={selectedBranch?.id_sucursal}
              selectedBranchName={selectedBranch?.nombre}
              onQuantityChange={setQuantity}
              onRemove={removeItem}
            />
          </div>

          <CartSummary count={count} total={total} compactOnMobile>
            <p className="text-sm text-brand-muted-foreground">
              Pagas al retirar en la sucursal.
            </p>
            <Button
              type="submit"
              form={CHECKOUT_FORM_ID}
              className="min-h-11 w-full"
              loading={submitting}
              disabled={
                !ready ||
                recetasLoading ||
                sinReceta.length > 0 ||
                sinStockSucursal.length > 0
              }
            >
              Confirmar compra
            </Button>
            <Link
              to="/cart"
              className="block py-1 text-center text-sm font-semibold text-brand-primary hover:underline"
            >
              Volver al carrito
            </Link>
          </CartSummary>
        </div>
      </div>
    </>
  );
}
