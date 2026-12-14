import * as Select from "@radix-ui/react-select";
import { ArrowDownWideNarrow, Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

const SORTS = [
  { value: "recientes", label: "Más recientes" },
  { value: "nombre", label: "Nombre A–Z" },
  { value: "precio_asc", label: "Precio: menor a mayor", shortLabel: "Menor precio" },
  { value: "precio_desc", label: "Precio: mayor a menor", shortLabel: "Mayor precio" },
];

export default function ShopSortSelect({ value, onValueChange, compact = false, className }) {
  const getLabel = ({ label, shortLabel }) => (compact && shortLabel) || label;
  const selected = SORTS.find((option) => option.value === value) ?? SORTS[0];

  return (
    <Select.Root value={selected.value} onValueChange={onValueChange}>
      <Select.Trigger
        aria-label="Ordenar productos"
        className={cn(
          "group flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-left text-brand-foreground transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-ring focus-visible:outline-none",
          compact
            ? "h-11 text-sm font-semibold hover:bg-brand-muted data-[state=open]:bg-brand-accent max-[359px]:gap-1 max-[359px]:px-2"
            : "h-10 border border-brand-border bg-brand-card text-sm hover:border-brand-primary data-[state=open]:border-brand-primary",
          className,
        )}
      >
        <ArrowDownWideNarrow aria-hidden="true" className="hidden size-4 shrink-0 text-brand-muted-foreground min-[400px]:block" />
        <span className="min-w-0 flex-1 truncate">
          <Select.Value>{getLabel(selected)}</Select.Value>
        </span>
        <Select.Icon asChild>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-brand-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          side="bottom"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-[60] max-h-[var(--radix-select-content-available-height)] w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-content-available-width)] min-w-[min(12rem,var(--radix-select-content-available-width))] overflow-hidden rounded-xl border border-brand-border bg-brand-card p-1 shadow-lg"
        >
          <Select.Viewport>
            {SORTS.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-brand-foreground outline-none data-[highlighted]:bg-brand-muted data-[state=checked]:bg-brand-accent data-[state=checked]:font-semibold data-[state=checked]:text-brand-accent-foreground data-[state=checked]:data-[highlighted]:ring-1 data-[state=checked]:data-[highlighted]:ring-inset data-[state=checked]:data-[highlighted]:ring-brand-primary/40"
              >
                <Select.ItemText>{getLabel(option)}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check aria-hidden="true" className="size-4 shrink-0" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
