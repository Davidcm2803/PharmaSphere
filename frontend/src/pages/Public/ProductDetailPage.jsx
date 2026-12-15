import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import { useProduct } from "../../hooks/useProducts";
import { ProductImage } from "../../components/layout/ProductCard";
import { StatePanel } from "../../components/layout/ProductList";
import { formatPrice } from "../../lib/format";
import { maxStockPorSucursal } from "../../lib/cartItems";
import AddToCartButton from "../../components/layout/AddToCartButton";
import NotFoundPage from "./NotFoundPage";
import { useAuth } from "../../context/AuthContext";
import { useMyRxRecipes } from "../../hooks/useRecipes";
import { estadoReceta, itemsDe } from "../../lib/recipes";

export default function ProductDetailPage() {
  const { id } = useParams();
  const { data: p, loading, error, errorStatus, retry } = useProduct(id);
  const { user } = useAuth();
  const { data: recetasData } = useMyRxRecipes(
    user?.rol === "cliente" && Boolean(p?.requiere_receta),
  );
  // Estado de la receta del cliente para ESTE medicamento (null si no la pide)
  const rx = p?.requiere_receta
    ? estadoReceta(itemsDe(recetasData), p.id_producto)
    : null;
  const bloqueado = Boolean(p?.requiere_receta) && !rx?.vigente;

  if (errorStatus === 404) return <NotFoundPage product />;

  const back = (
    <Link
      to="/shop"
      className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-brand-muted-foreground transition-colors hover:text-brand-primary"
    >
      <ArrowLeft className="h-4 w-4" /> Volver a la tienda
    </Link>
  );

  return (
    <div className="mx-auto max-w-[1536px] px-4 py-10 sm:px-6 lg:px-8">
      {back}

      {loading && (
        <div className="grid gap-10 md:grid-cols-2" aria-busy="true">
          <div className="aspect-square animate-pulse rounded-3xl bg-brand-muted" />
          <div className="space-y-4">
            <div className="h-6 w-1/3 animate-pulse rounded bg-brand-muted" />
            <div className="h-12 w-3/4 animate-pulse rounded bg-brand-muted" />
            <div className="h-32 animate-pulse rounded bg-brand-muted" />
          </div>
        </div>
      )}

      {error && (
        <StatePanel
          icon={AlertTriangle}
          title="No pudimos mostrar este producto"
          text={error}
          action="Intentar de nuevo"
          onClick={retry}
        />
      )}

      {p && (
        <div className="grid items-start gap-10 md:grid-cols-2 lg:gap-16">
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-brand-muted">
            <ProductImage src={p.imagen_url} alt={p.nombre} className="p-10" />
          </div>

          <div>
            {p.categoria && (
              <p className="text-sm font-semibold text-brand-primary">
                {p.categoria}
              </p>
            )}
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-foreground sm:text-4xl lg:text-5xl">
              {p.nombre}
            </h1>
            <p className="mt-4 text-3xl font-bold text-brand-foreground">
              {formatPrice(p.precio)}
            </p>

            <span
              className={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${p.stock_total > 0 ? "bg-brand-success-soft text-brand-success" : "bg-brand-danger-soft text-brand-danger"}`}
            >
              {p.stock_total > 0
                ? `Disponible · ${p.stock_total} unidades en total`
                : "Agotado"}
            </span>

            {p.stock_por_sucursal?.length > 0 && (
              <div className="mt-4 rounded-2xl border border-brand-border bg-brand-card p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-muted-foreground">
                  <MapPin className="size-3.5 text-brand-primary" aria-hidden="true" />
                  Disponibilidad por sucursal
                </p>
                <ul className="mt-2.5 divide-y divide-brand-border">
                  {p.stock_por_sucursal.map((s) => (
                    <li
                      key={s.id_sucursal}
                      className="flex items-center justify-between gap-4 py-2 text-sm"
                    >
                      <span className="font-medium text-brand-foreground">
                        {s.sucursal_nombre}
                      </span>
                      <span className="font-semibold tabular-nums text-brand-success">
                        {s.cantidad} {s.cantidad === 1 ? "unidad" : "unidades"}
                      </span>
                    </li>
                  ))}
                </ul>
                {p.stock_por_sucursal.length > 1 && (
                  <p className="mt-2 text-xs text-brand-muted-foreground">
                    Cada pedido se retira en una sola sucursal (máximo {maxStockPorSucursal(p)} u. por pedido).
                  </p>
                )}
              </div>
            )}

            {p.descripcion && (
              <p className="mt-6 max-w-xl leading-relaxed text-brand-muted-foreground">
                {p.descripcion}
              </p>
            )}

            {p.requiere_receta && rx?.vigente && (
              <div
                role="note"
                className="mt-6 flex gap-3 rounded-2xl border border-brand-success/30 bg-brand-success-soft p-4 text-brand-success"
              >
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Tienes una receta aprobada para este medicamento
                  </p>
                  <p className="mt-1 text-sm">
                    Te quedan {rx.vigente.disponible} de {rx.vigente.cantidad} unidad(es) autorizadas
                    {rx.vigente.vigencia_hasta
                      ? ` · vigente hasta ${rx.vigente.vigencia_hasta}`
                      : ""}
                    .
                  </p>
                </div>
              </div>
            )}

            {p.requiere_receta && !rx?.vigente && rx?.pendiente && (
              <div
                role="note"
                className="mt-6 flex gap-3 rounded-2xl border border-brand-border bg-brand-muted p-4 text-brand-foreground"
              >
                <Clock className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-semibold">Tu receta está en revisión</p>
                  <p className="mt-1 text-sm">
                    Cuando un farmacéutico la apruebe podrás comprarlo aquí.
                  </p>
                </div>
              </div>
            )}

            {p.requiere_receta && !rx?.vigente && !rx?.pendiente && (
              <div
                role="note"
                className="mt-6 flex gap-3 rounded-2xl border border-brand-warning/30 bg-brand-warning-soft p-4 text-brand-warning"
              >
                <TriangleAlert className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Este medicamento requiere receta médica
                  </p>
                  {rx?.rechazada && (
                    <p className="mt-1 text-sm font-semibold">
                      Tu última receta fue rechazada: {rx.rechazada.motivo_rechazo}
                    </p>
                  )}
                  <p className="mt-1 text-sm">
                    Sube una foto o PDF de tu receta. Cuando un farmacéutico la
                    apruebe, podrás comprarlo en línea.
                  </p>
                  <Link to="/recipes" className="mt-3 inline-flex text-sm font-semibold underline">
                    Subir mi receta
                  </Link>
                </div>
              </div>
            )}

            <AddToCartButton
              product={p}
              showQuantity
              maxCantidad={p.requiere_receta ? rx?.vigente?.disponible : undefined}
              disabled={bloqueado}
              className="mt-8 w-full sm:w-auto sm:min-w-[380px]"
            />

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-brand-border pt-6">
              <div>
                <dt className="text-xs text-brand-muted-foreground">
                  Condición de venta
                </dt>
                <dd className="text-sm font-semibold text-brand-foreground">
                  {p.requiere_receta ? "Con receta" : "Venta libre"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-brand-muted-foreground">
                  Disponibilidad
                </dt>
                <dd className="text-sm font-semibold text-brand-foreground">
                  {p.stock_total > 0 ? "En existencia" : "Sin existencias"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
