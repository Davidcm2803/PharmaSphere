import { Link } from "react-router-dom";
import { MapPin, Minus, Plus, Trash2 } from "lucide-react";
import { ProductImage } from "./ProductCard";
import { formatPrice } from "../../lib/format";
import { maxStockPorSucursal, stockEnSucursal } from "../../lib/cartItems";

const stepperBtn =
  "group flex h-10 w-9 shrink-0 items-center justify-center rounded-full text-brand-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-ring disabled:cursor-not-allowed disabled:text-brand-muted-foreground sm:h-8 sm:w-8";
const stepperIcon =
  "flex size-7 items-center justify-center rounded-full bg-brand-accent transition-colors group-hover:bg-brand-primary/15 group-disabled:bg-brand-muted sm:size-6";

// Lista del pedido en checkout con cantidades precargadas del carrito y ajuste en línea
export default function CheckoutItems({
  items,
  selectedBranchId,
  selectedBranchName,
  onQuantityChange,
  onRemove,
}) {
  const totalUnidades = items.reduce((sum, item) => sum + item.cantidad, 0);

  return (
    <section className="min-w-0 rounded-2xl border border-brand-border bg-brand-card p-4 sm:rounded-3xl sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-brand-foreground">Tu pedido</h2>
        <span className="rounded-full bg-brand-accent px-3 py-1 text-xs font-semibold tabular-nums text-brand-accent-foreground">
          {totalUnidades} {totalUnidades === 1 ? "unidad" : "unidades"} en tu carrito
        </span>
      </div>

      <ul className="mt-4 divide-y divide-brand-border">
        {items.map((item) => {
          const {
            id_producto,
            nombre,
            cantidad,
            precio,
            imagen_url,
            requiere_receta,
            stock_por_sucursal = [],
          } = item;
          const disp = selectedBranchId ? stockEnSucursal(item, selectedBranchId) : null;
          const maxStock = disp !== null ? disp : maxStockPorSucursal(item);
          const insuficiente = disp !== null && cantidad > disp;
          const sinMasStock = cantidad >= maxStock;

          return (
            <li
              key={id_producto}
              className="flex flex-col gap-3 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <Link
                  to={`/shop/${id_producto}`}
                  aria-label={nombre}
                  className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-brand-muted focus-visible:outline-2 focus-visible:outline-brand-ring sm:size-14"
                >
                  <ProductImage src={imagen_url} alt={nombre} className="p-1.5" />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Link
                      to={`/shop/${id_producto}`}
                      className="wrap-break-word font-semibold text-brand-foreground transition-colors hover:text-brand-primary"
                    >
                      {nombre}
                    </Link>
                    {requiere_receta && (
                      <span className="inline-flex rounded-full bg-brand-warning-soft px-2 py-0.5 text-[11px] font-semibold text-brand-warning">
                        Requiere receta
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 text-xs tabular-nums text-brand-muted-foreground">
                    {formatPrice(precio)} c/u · Cantidad:{" "}
                    <strong className="text-brand-foreground">{cantidad}</strong>
                  </p>

                  {disp !== null ? (
                    <p
                      className={`mt-1 text-xs font-medium ${
                        insuficiente ? "text-brand-danger" : "text-brand-success"
                      }`}
                    >
                      {disp === 0
                        ? `Sin existencias en ${selectedBranchName}`
                        : insuficiente
                          ? `Solo hay ${disp} u. en ${selectedBranchName}`
                          : `Disponible en ${selectedBranchName}: ${disp} u.`}
                    </p>
                  ) : stock_por_sucursal.length > 0 ? (
                    <p className="mt-1 flex items-start gap-1 text-xs text-brand-muted-foreground">
                      <MapPin className="mt-0.5 size-3 shrink-0 text-brand-primary" aria-hidden="true" />
                      <span className="wrap-break-word">
                        {stock_por_sucursal
                          .map((s) => `${s.sucursal_nombre.replace(/^Farmacia\s+/i, "")}: ${s.cantidad}`)
                          .join(" · ")}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-brand-border pt-3 sm:justify-end sm:border-0 sm:pt-0">
                {onQuantityChange && (
                  <div className="flex items-center gap-1.5">
                    <div className="flex shrink-0 items-center rounded-full border border-brand-border bg-brand-background">
                      <button
                        type="button"
                        onClick={() => onQuantityChange(id_producto, cantidad - 1)}
                        disabled={cantidad <= 1}
                        aria-label={`Disminuir cantidad de ${nombre}`}
                        className={stepperBtn}
                      >
                        <span className={stepperIcon}>
                          <Minus aria-hidden="true" className="size-3.5" />
                        </span>
                      </button>
                      <span
                        className="min-w-7 px-1 text-center text-sm font-semibold tabular-nums text-brand-foreground"
                        aria-live="polite"
                      >
                        {cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuantityChange(id_producto, cantidad + 1)}
                        disabled={sinMasStock}
                        aria-label={`Aumentar cantidad de ${nombre}`}
                        className={stepperBtn}
                      >
                        <span className={stepperIcon}>
                          <Plus aria-hidden="true" className="size-3.5" />
                        </span>
                      </button>
                    </div>

                    {onRemove && (
                      <button
                        type="button"
                        onClick={() => onRemove(id_producto)}
                        aria-label={`Quitar ${nombre} del pedido`}
                        className="inline-flex size-10 items-center justify-center rounded-xl text-brand-muted-foreground transition-colors hover:bg-brand-danger-soft hover:text-brand-danger focus-visible:outline-2 focus-visible:outline-brand-ring sm:size-8 sm:rounded-lg"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    )}
                  </div>
                )}

                <span className="min-w-0 shrink-0 text-right font-bold tabular-nums text-brand-foreground">
                  {formatPrice(precio * cantidad)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
