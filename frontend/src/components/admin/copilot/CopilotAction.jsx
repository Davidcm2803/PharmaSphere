import {
  ArrowLeftRight,
  Package,
  Pencil,
  PlusCircle,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import Button from "../../ui/Button";

const ACTION_META = {
  ingreso_stock: { icon: Package, label: "Ingreso de inventario", danger: false },
  ajuste_stock: { icon: SlidersHorizontal, label: "Ajuste de inventario", danger: false },
  transferencia_stock: { icon: ArrowLeftRight, label: "Transferencia entre sucursales", danger: false },
  crear_producto: { icon: PlusCircle, label: "Nuevo producto", danger: false },
  editar_producto: { icon: Pencil, label: "Edición de producto", danger: false },
  eliminar_producto: { icon: Trash2, label: "Deshabilitar producto", danger: true },
};

// Tarjeta de confirmacion: nada se guarda hasta que el usuario aprueba
export default function CopilotAction({ accion, confirming, onConfirm, onCancel }) {
  const meta = ACTION_META[accion.tipo] ?? ACTION_META.ingreso_stock;
  const Icon = meta.icon;

  return (
    <div
      role="group"
      aria-label="Confirmar acción"
      className={`mx-4 mb-3 rounded-2xl border p-3 ${
        meta.danger
          ? "border-red-400 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
          : "border-brand-primary bg-brand-accent text-brand-accent-foreground"
      }`}
    >
      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide opacity-80">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>{meta.label}</span>
      </div>
      <p className="text-sm font-medium leading-snug">{accion.resumen}</p>
      <div className="mt-3 flex gap-2">
        <Button
          onClick={onConfirm}
          loading={confirming}
          variant={meta.danger ? "danger" : "primary"}
          className="flex-1"
        >
          Confirmar
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={confirming} className="flex-1">
          Cancelar
        </Button>
      </div>
      <p className="mt-2 text-xs opacity-80">También puedes decir «sí» o «cancela».</p>
    </div>
  );
}
