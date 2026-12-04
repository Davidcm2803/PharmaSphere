import { Link } from "react-router-dom";
import { Baby, Droplets, HeartPulse, Leaf, Pill, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";
import { useCategories } from "../../hooks/useProducts";
import { cn } from "../../lib/utils";

// Las categorias vienen del backend
const ICONS = [Sparkles, HeartPulse, Leaf, Stethoscope, Baby, ShieldCheck, Droplets, Pill];

export default function CategoryGrid({ limit, compactOnMobile = false }) {
  const { data, loading, error } = useCategories();
  const grid = cn(
    "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
    compactOnMobile ? "grid-cols-2 max-sm:gap-3" : "grid-cols-1",
  );

  if (loading) {
    return (
      <div className={grid} aria-busy="true">
        {Array.from({ length: limit ?? 8 }, (_, i) => (
          <div key={i} className={cn(
            "h-28 animate-pulse rounded-2xl bg-brand-muted",
            compactOnMobile && "max-sm:h-16",
          )} />
        ))}
      </div>
    );
  }
  if (error) return <p className="text-sm text-brand-muted-foreground">No pudimos cargar las categorías.</p>;
  if (!data?.length) return <p className="text-sm text-brand-muted-foreground">Todavía no hay categorías disponibles.</p>;

  return (
    <div className={grid}>
      {data.slice(0, limit).map((name, i) => {
        const Icon = ICONS[i % ICONS.length];
        return (
          <Link
            key={name}
            to={`/shop?categoria=${encodeURIComponent(name)}`}
            title={compactOnMobile ? name : undefined}
            className={cn(
              "group flex items-center gap-4 rounded-2xl border border-brand-border bg-brand-card p-5 transition hover:border-brand-primary/50 hover:shadow-lg",
              compactOnMobile && "max-sm:min-h-16 max-sm:gap-1.5 max-sm:p-2",
            )}
          >
            <span className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-accent text-brand-accent-foreground transition-colors group-hover:bg-brand-primary group-hover:text-brand-primary-foreground",
              compactOnMobile && "max-sm:size-[clamp(1.5rem,7vw,2.25rem)] max-sm:rounded-lg",
            )}>
              <Icon aria-hidden="true" className={cn("size-6", compactOnMobile && "max-sm:size-[clamp(1rem,4vw,1.25rem)]")} />
            </span>
            <span className={cn(
              "font-semibold text-brand-foreground",
              compactOnMobile && "max-sm:min-w-0 max-sm:truncate max-sm:text-[clamp(0.75rem,3.5vw,0.875rem)]",
            )}>
              {name}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
