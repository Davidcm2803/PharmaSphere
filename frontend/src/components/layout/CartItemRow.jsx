import { Link } from "react-router-dom";
import { MapPin, Minus, Plus, Trash2 } from "lucide-react";
import { ProductImage } from "./ProductCard";
import { formatPrice } from "../../lib/format";
import { maxStockPorSucursal } from "../../lib/cartItems";

const stepperBtn =
  "group flex h-11 w-10 shrink-0 items-center justify-center rounded-full text-brand-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-ring disabled:cursor-not-allowed disabled:text-brand-muted-foreground sm:h-9 sm:w-9";
const stepperIcon =
  "flex size-7 items-center justify-center rounded-full bg-brand-accent transition-colors group-hover:bg-brand-primary/15 group-disabled:bg-brand-muted";

// Una fila del carrito. Recibe el item guardado en CartContext y avisa los cambios por props
export default function CartItemRow({ item, onQuantityChange, onRemove }) {
  const {
    id_producto,
    nombre,
    precio,
    imagen_url,
    requiere_receta,
    cantidad,
    stock_por_sucursal = [],
  } = item;
  const maxStock = maxStockPorSucursal(item);
  const sinMasStock = cantidad >= maxStock;

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3 rounded-2xl border border-brand-border bg-brand-card p-3 sm:gap-x-4 sm:p-4">
      <Link
        to={`/shop/${id_producto}`}
        aria-label={nombre}
        className="relative col-start-1 row-start-1 size-16 overflow-hidden rounded-xl bg-brand-muted focus-visible:outline-2 focus-visible:outline-brand-ring sm:row-span-2 sm:size-28"
      >
        <ProductImage src={imagen_url} alt={nombre} className="p-2" />
      </Link>

      <div className="col-start-2 row-start-1 min-w-0 self-center sm:self-start">
        <Link
          to={`/shop/${id_producto}`}
          className="block wrap-break-word text-sm font-semibold text-brand-foreground transition-colors hover:text-brand-primary sm:text-base"
        >
          {nombre}
        </Link>
        <p className="mt-1 text-sm text-brand-muted-foreground">
          {formatPrice(precio)} c/u
        </p>
        {stock_por_sucursal.length > 0 ? (
          <p className="mt-1 flex items-center gap-1 text-xs text-brand-muted-foreground">
            <MapPin className="size-3 shrink-0 text-brand-primary" aria-hidden="true" />
            <span>
              {stock_por_sucursal
                .map((s) => `${s.sucursal_nombre.replace(/^Farmacia\s+/i, "")}: ${s.cantidad}`)
                .join(" · ")}
            </span>
          </p>
        ) : (
          <p className="mt-1 text-xs text-brand-muted-foreground">
            {maxStock > 0 ? `Máx. disponible: ${maxStock} u.` : "Sin existencias"}
          </p>
        )}
        {requiere_receta && (
          <span className="mt-1 inline-flex rounded-full bg-brand-warning-soft px-2.5 py-0.5 text-xs font-semibold text-brand-warning">
            Requiere receta
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onRemove(id_producto)}
        aria-label={`Quitar ${nombre} del carrito`}
        className="col-start-3 row-start-1 inline-flex size-11 items-center justify-center rounded-xl bg-brand-muted text-brand-muted-foreground transition-colors hover:bg-brand-danger-soft hover:text-brand-danger focus-visible:outline-2 focus-visible:outline-brand-ring sm:size-9 sm:bg-transparent"
      >
        <Trash2 aria-hidden="true" className="size-4 sm:size-5" />
      </button>

      <div className="col-span-full row-start-2 flex items-center justify-between gap-3 border-t border-brand-border pt-3 sm:col-span-2 sm:col-start-2 sm:border-0 sm:pt-0">
        <div className="flex shrink-0 items-center rounded-full border border-brand-border">
          <button
            type="button"
            onClick={() => onQuantityChange(id_producto, cantidad - 1)}
            disabled={cantidad <= 1}
            aria-label="Disminuir cantidad"
            className={stepperBtn}
          >
            <span className={stepperIcon}>
              <Minus aria-hidden="true" className="size-4" />
            </span>
          </button>
          <span className="min-w-6 px-1 text-center text-sm font-semibold tabular-nums text-brand-foreground" aria-live="polite">
            {cantidad}
          </span>
          <button
            type="button"
            onClick={() => onQuantityChange(id_producto, cantidad + 1)}
            disabled={sinMasStock}
            aria-label="Aumentar cantidad"
            className={stepperBtn}
          >
            <span className={stepperIcon}>
              <Plus aria-hidden="true" className="size-4" />
            </span>
          </button>
        </div>
        <p className="min-w-0 text-right font-bold wrap-break-word tabular-nums text-brand-foreground sm:text-lg">
          <span className="sr-only">Subtotal: </span>
          {formatPrice(precio * cantidad)}
        </p>
      </div>
    </div>
  );
}
