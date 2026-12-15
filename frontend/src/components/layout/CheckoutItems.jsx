import { Link } from "react-router-dom";
import { MapPin, Minus, Plus, Trash2 } from "lucide-react";
import { ProductImage } from "./ProductCard";
import { formatPrice } from "../../lib/format";
import { maxStockPorSucursal, stockEnSucursal } from "../../lib/cartItems";

const stepperBtn =
  "group flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-brand-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-ring disabled:cursor-not-allowed disabled:text-brand-muted-foreground";
const stepperIcon =
  "flex size-6 items-center justify-center rounded-full bg-brand-accent transition-colors group-hover:bg-brand-primary/15 group-disabled:bg-brand-muted";

// Lista del pedido en checkout con cantidades sincronizadas del carrito y ajuste en línea
export default function CheckoutItems({
  items,
  selectedBranchId,
  selectedBranchName,
  onQuantityChange,
  onRemove,
}) {
  const totalUnidades = items.reduce((sum, item) => sum + item.cantidad, 0);

  return (
    <section className="rounded-3xl border border-brand-border bg-brand-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-brand-foreground">Tu pedido</h2>
        <span className="rounded-full bg-brand-accent px-3 py-1 text-xs font-semibold text-brand-accent-foreground tabular-nums">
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
                  className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-brand-muted focus-visible:outline-2 focus-visible:outline-brand-ring"
                >
                  <ProductImage src={imagen_url} alt={nombre} className="p-1.5" />
                </Link>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/shop/${id_producto}`}
                      className="font-semibold text-brand-foreground transition-colors hover:text-brand-primary"
                    >
                      {nombre}
                    </Link>
                    {requiere_receta && (
                      <span className="inline-flex rounded-full bg-brand-warning-soft px-2 py-0.5 text-[11px] font-semibold text-brand-warning">
                        Requiere receta
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 text-xs text-brand-muted-foreground tabular-nums">
                    {formatPrice(precio)} c/u · Cantidad: <strong className="text-brand-foreground">{cantidad}</strong>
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
                    <p className="mt-1 flex items-center gap-1 text-xs text-brand-muted-foreground">
                      <MapPin className="size-3 shrink-0 text-brand-primary" aria-hidden="true" />
                      <span>
                        {stock_por_sucursal
                          .map((s) => `${s.sucursal_nombre.replace(/^Farmacia\s+/i, "")}: ${s.cantidad}`)
                          .join(" · ")}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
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
                        className="inline-flex size-8 items-center justify-center rounded-lg text-brand-muted-foreground transition-colors hover:bg-brand-danger-soft hover:text-brand-danger focus-visible:outline-2 focus-visible:outline-brand-ring"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    )}
                  </div>
                )}

                <span className="min-w-20 shrink-0 text-right font-bold tabular-nums text-brand-foreground">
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
