import { useEffect, useState } from "react";
import { Check, CircleSlash, Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { maxStockPorSucursal } from "../../lib/cartItems";
import { cn } from "../../lib/utils";

const stepperBtn =
  "group/stepper flex h-full w-10 shrink-0 items-center justify-center text-brand-muted-foreground transition-colors hover:bg-brand-muted hover:text-brand-foreground disabled:cursor-not-allowed disabled:opacity-40 sm:w-9 @max-[19rem]/cart-actions:w-6 @max-[19rem]/cart-actions:hover:bg-transparent @max-[19rem]/cart-actions:disabled:opacity-100 @max-[9.75rem]/cart-actions:w-5";

const stepperIcon =
  "flex items-center justify-center @max-[19rem]/cart-actions:size-5 @max-[19rem]/cart-actions:rounded-full @max-[19rem]/cart-actions:bg-brand-accent @max-[19rem]/cart-actions:text-brand-accent-foreground @max-[19rem]/cart-actions:group-disabled/stepper:bg-brand-muted @max-[19rem]/cart-actions:group-disabled/stepper:text-brand-muted-foreground @max-[9.75rem]/cart-actions:size-4";

const stepperGlyph = "size-4 @max-[19rem]/cart-actions:size-3.5 @max-[9.75rem]/cart-actions:size-3";

export default function AddToCartButton({
  product,
  className = "",
  showQuantity = true,
  maxCantidad, // tope extra (ej. cantidad autorizada por la receta)
  disabled = false,
  disabledLabel = "Requiere receta",
}) {
  const { items, addItem } = useCart();
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const enCarrito =
    items.find((i) => i.id_producto === product.id_producto)?.cantidad ?? 0;
  const stockComprable = maxStockPorSucursal(product);
  const agotado = stockComprable <= 0;
  const tope = Math.min(stockComprable, maxCantidad ?? Infinity);
  const disponible = Math.max(0, tope - enCarrito);
  const maximo = !agotado && disponible === 0;
  const cantidad = Math.min(Math.max(Number(quantity) || 1, 1), Math.max(disponible, 1));

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1500);
    return () => clearTimeout(timer);
  }, [added]);

  const handleClick = () => {
    addItem(product, cantidad);
    setAdded(true);
    setQuantity(1);
  };

  const handleType = (e) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (digits === "") {
      setQuantity("");
      return;
    }
    setQuantity(Math.min(Number(digits), Math.max(disponible, 1)));
  };

  const blocked = agotado || maximo || disabled;
  const label = disabled
    ? disabledLabel
    : agotado
    ? "Agotado"
    : maximo
      ? "Máximo en tu carrito"
      : added
        ? "Agregado"
        : showQuantity && cantidad > 1
          ? `Agregar ${cantidad}`
          : "Agregar al carrito";
  const compactLabel = disabled ? "Receta" : agotado ? "Agotado" : maximo ? "Máximo" : added ? "Agregado" : "Agregar";
  const Icon = blocked ? CircleSlash : added ? Check : ShoppingCart;

  const button = (
    <button
      type="button"
      onClick={handleClick}
      disabled={blocked}
      aria-label={label}
      className={cn(
        "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border px-2.5 py-2 text-center text-sm leading-tight font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:gap-2 sm:px-4",
        showQuantity ? "flex-[1_1_11.5rem]" : "w-full",
        "@max-[19rem]/cart-actions:gap-1 @max-[19rem]/cart-actions:px-1 @max-[19rem]/cart-actions:text-[11px]",
        blocked
          ? "cursor-not-allowed border-brand-border bg-brand-muted text-brand-muted-foreground"
          : added
            ? "border-brand-success bg-brand-success text-white"
            : "border-brand-primary bg-brand-primary text-brand-primary-foreground hover:opacity-90",
      )}
    >
      <Icon aria-hidden="true" className={cn(
        "size-4 shrink-0 @max-[19rem]/cart-actions:size-3.5",
        blocked && "hidden @max-[19rem]/cart-actions:block",
      )} />
      <span aria-hidden="true" className="min-w-0 wrap-break-word @max-[19rem]/cart-actions:hidden">
        {label}
      </span>
      <span aria-hidden="true" className="hidden whitespace-nowrap @max-[19rem]/cart-actions:block @max-[9.75rem]/cart-actions:hidden">
        {compactLabel}
      </span>
    </button>
  );

  if (!showQuantity) {
    return <div className={className}>{button}</div>;
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2 @max-[19rem]/cart-actions:grid @max-[19rem]/cart-actions:grid-cols-2 @max-[19rem]/cart-actions:gap-1", className)}>
      <div
        className={cn(
          "mx-auto flex h-11 max-w-full shrink-0 items-center overflow-hidden rounded-full border border-brand-border bg-brand-card transition-colors focus-within:border-brand-primary",
          "@max-[19rem]/cart-actions:mx-0 @max-[19rem]/cart-actions:min-w-0 @max-[19rem]/cart-actions:px-1 @max-[9.75rem]/cart-actions:px-0",
          blocked && "opacity-50",
        )}
      >
        <button
          type="button"
          onClick={() => setQuantity(Math.max(1, cantidad - 1))}
          disabled={blocked || cantidad <= 1}
          aria-label="Disminuir cantidad"
          className={stepperBtn}
        >
          <span className={stepperIcon}>
            <Minus aria-hidden="true" className={stepperGlyph} />
          </span>
        </button>
        <input
          type="text"
          inputMode="numeric"
          value={quantity === "" ? "" : cantidad}
          onChange={handleType}
          onBlur={() => setQuantity(cantidad)}
          onFocus={(e) => e.target.select()}
          disabled={blocked}
          aria-label="Cantidad"
          className="h-full w-9 min-w-0 bg-transparent text-center text-base font-semibold tabular-nums text-brand-foreground focus:outline-none sm:text-sm @max-[19rem]/cart-actions:flex-1"
        />
        <button
          type="button"
          onClick={() => setQuantity(Math.min(disponible, cantidad + 1))}
          disabled={blocked || cantidad >= disponible}
          aria-label="Aumentar cantidad"
          className={stepperBtn}
        >
          <span className={stepperIcon}>
            <Plus aria-hidden="true" className={stepperGlyph} />
          </span>
        </button>
      </div>
      {button}
    </div>
  );
}
