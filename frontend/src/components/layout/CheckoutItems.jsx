import { formatPrice } from "../../lib/format";
import { stockEnSucursal } from "../../lib/cartItems";

// Lista compacta de lo que se va a comprar con stock en la sucursal seleccionada
export default function CheckoutItems({ items, selectedBranchId, selectedBranchName }) {
  return (
    <section className="rounded-3xl border border-brand-border bg-brand-card p-6">
      <h2 className="text-lg font-bold text-brand-foreground">Tu pedido</h2>
      <ul className="mt-4 divide-y divide-brand-border">
        {items.map((item) => {
          const { id_producto, nombre, cantidad, precio } = item;
          const disp = selectedBranchId ? stockEnSucursal(item, selectedBranchId) : null;
          const insuficiente = disp !== null && cantidad > disp;

          return (
            <li
              key={id_producto}
              className="flex items-start justify-between gap-4 py-3 text-sm"
            >
              <div className="min-w-0">
                <p className="text-brand-foreground">
                  {nombre}{" "}
                  <span className="text-brand-muted-foreground">× {cantidad}</span>
                </p>
                {disp !== null && (
                  <p
                    className={`mt-0.5 text-xs font-medium ${
                      insuficiente ? "text-brand-danger" : "text-brand-success"
                    }`}
                  >
                    {disp === 0
                      ? `Sin existencias en ${selectedBranchName}`
                      : insuficiente
                        ? `Solo hay ${disp} u. en ${selectedBranchName}`
                        : `Disponible en ${selectedBranchName}: ${disp} u.`}
                  </p>
                )}
              </div>
              <span className="shrink-0 font-semibold text-brand-foreground">
                {formatPrice(precio * cantidad)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
