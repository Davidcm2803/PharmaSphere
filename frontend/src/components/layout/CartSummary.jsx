import { formatPrice } from "../../lib/format";
import { cn } from "../../lib/utils";

// Resumen del carrito: cantidad de productos y total. Las acciones llegan como children
export default function CartSummary({ count, total, children, compactOnMobile = false }) {
  return (
    <aside
      aria-label="Resumen del pedido"
      className={cn(
        "rounded-3xl border border-brand-border bg-brand-card p-6 lg:sticky lg:top-28",
        compactOnMobile && "max-lg:rounded-2xl max-lg:p-4",
      )}
    >
      <h2 className="text-lg font-bold text-brand-foreground">Resumen</h2>

      <dl className={cn("mt-4 space-y-2 text-sm", compactOnMobile && "max-lg:mt-2")}>
        <div className="flex justify-between">
          <dt className="text-brand-muted-foreground">
            Productos
            <span className={cn(compactOnMobile && "max-lg:hidden")}> ({count})</span>
          </dt>
          <dd className="font-semibold text-brand-foreground">
            <span className={cn(compactOnMobile && "max-lg:hidden")}>{formatPrice(total)}</span>
            {compactOnMobile && <span className="lg:hidden">{count}</span>}
          </dd>
        </div>
      </dl>

      <div className={cn(
        "mt-4 flex items-center justify-between gap-2 border-t border-brand-border pt-4",
        compactOnMobile && "max-lg:mt-3 max-lg:rounded-xl max-lg:border-0 max-lg:bg-brand-accent max-lg:px-3 max-lg:py-2.5",
      )}>
        <span className="font-semibold text-brand-foreground">Total</span>
        <span className="min-w-0 text-right text-2xl font-extrabold wrap-break-word tabular-nums text-brand-foreground">
          {formatPrice(total)}
        </span>
      </div>

      <div className={cn("mt-6 space-y-3", compactOnMobile && "max-lg:mt-4")}>{children}</div>
    </aside>
  );
}
