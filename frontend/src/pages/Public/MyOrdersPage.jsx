import { Link } from "react-router-dom";
import { Package, RefreshCw, ShoppingBag } from "lucide-react";
import PageHeader from "../../components/public/PageHeader";
import { useMySales } from "../../hooks/useSales";
import { formatPrice } from "../../lib/format";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("es-CR", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Fecha no disponible";

const statusLabels = {
  pendiente: "Pendiente",
  pagada: "Pagada",
  retirada: "Retirada",
  cancelada: "Cancelada",
};

export default function MyOrdersPage() {
  const { orders, loading, error, refetch } = useMySales();

  return (
    <>
      <PageHeader title="Mis pedidos">
        Consulta el historial y detalle de tus compras.
      </PageHeader>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
          <h1 className="text-xl font-bold text-brand-foreground">
            Historial de compras
          </h1>

          <button
            type="button"
            onClick={refetch}
            disabled={loading}
            className="flex items-center gap-2 text-sm font-semibold text-brand-primary disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            Actualizar
          </button>
        </div>

        {loading && (
          <p role="status" className="text-brand-muted-foreground">
            Cargando tus pedidos...
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 p-5 text-red-600"
          >
            <p>No pudimos cargar tus pedidos: {error}</p>
            <button
              type="button"
              onClick={refetch}
              className="mt-3 font-semibold underline"
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <section className="rounded-3xl border border-brand-border bg-brand-card p-10 text-center">
            <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-brand-primary" />
            <h2 className="text-xl font-bold text-brand-foreground">
              Todavía no tienes pedidos
            </h2>
            <p className="mt-2 text-brand-muted-foreground">
              Cuando realices una compra, aparecerá aquí.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex rounded-xl bg-brand-primary px-6 py-3 font-semibold text-brand-primary-foreground"
            >
              Explorar productos
            </Link>
          </section>
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="space-y-5">
            {orders.map((order) => (
              <article
                key={order.id_venta}
                className="overflow-hidden rounded-2xl border border-brand-border bg-brand-card sm:rounded-3xl"
              >
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:p-6">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Package className="h-5 w-5 shrink-0 text-brand-primary" />
                      <h2 className="font-bold text-brand-foreground">
                        Pedido #{order.id_venta}
                      </h2>
                    </div>
                    <p className="mt-1.5 text-sm text-brand-muted-foreground">
                      {formatDate(order.fecha)}
                    </p>
                    <p className="mt-1 wrap-break-word text-sm text-brand-muted-foreground">
                      Retiro: {order.sucursal_nombre}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-brand-border pt-3 sm:block sm:border-0 sm:pt-0 sm:text-right">
                    <p className="text-lg font-bold tabular-nums text-brand-primary sm:text-xl">
                      {formatPrice(order.total)}
                    </p>
                    <span className="inline-block rounded-full bg-brand-muted px-3 py-1 text-xs font-semibold text-brand-foreground sm:mt-2">
                      {statusLabels[order.estado] ?? order.estado}
                    </span>
                  </div>
                </div>

                <details className="border-t border-brand-border">
                  <summary className="cursor-pointer px-4 py-3.5 text-sm font-semibold text-brand-primary sm:px-6 sm:py-4 sm:text-base">
                    Ver detalle del pedido
                  </summary>

                  <div className="border-t border-brand-border px-4 pb-4 sm:px-6 sm:pb-6">
                    <ul className="divide-y divide-brand-border">
                      {order.items.map((item) => (
                        <li
                          key={item.id_producto}
                          className="flex items-start justify-between gap-3 py-3 text-sm sm:gap-4 sm:py-4"
                        >
                          <div className="min-w-0">
                            <p className="wrap-break-word font-semibold text-brand-foreground">
                              {item.nombre}
                            </p>
                            <p className="tabular-nums text-brand-muted-foreground">
                              {item.cantidad} ×{" "}
                              {formatPrice(item.precio_unitario)}
                            </p>
                          </div>
                          <span className="shrink-0 font-semibold tabular-nums text-brand-foreground">
                            {formatPrice(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex justify-between border-t border-brand-border pt-4 font-bold text-brand-foreground">
                      <span>Total</span>
                      <span>{formatPrice(order.total)}</span>
                    </div>

                    <p className="mt-4 text-sm text-brand-muted-foreground">
                      Método de pago:{" "}
                      {order.metodo_pago === "pago_en_sucursal"
                        ? "Pago en sucursal"
                        : order.metodo_pago || "No especificado"}
                    </p>
                  </div>
                </details>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
