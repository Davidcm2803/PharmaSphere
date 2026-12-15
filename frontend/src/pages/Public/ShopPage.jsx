import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useCategories, useProducts } from "../../hooks/useProducts";
import { usePublicBranches } from "../../hooks/useBranches";
import ProductList from "../../components/layout/ProductList";
import PageHeader from "../../components/public/PageHeader";
import ShopSortSelect from "../../components/public/ShopSortSelect";
import { cn } from "../../lib/utils";

const PAGE_SIZE = 12;

const field =
  "h-10 w-full min-w-0 rounded-lg border border-brand-border bg-brand-card px-3 text-base text-brand-foreground placeholder:text-brand-muted-foreground focus:border-brand-primary focus:outline-none sm:text-sm";

const priceField = cn(
  field,
  "max-lg:h-11 max-lg:px-2 max-lg:appearance-[textfield] max-lg:[&::-webkit-inner-spin-button]:appearance-none max-lg:[&::-webkit-outer-spin-button]:appearance-none",
);

const chip = (active) =>
  cn(
    "rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-brand-ring",
    "max-lg:flex max-lg:min-h-11 max-lg:items-center max-lg:justify-between max-lg:gap-1 max-lg:rounded-xl max-lg:border max-lg:px-2 sm:max-lg:px-3 max-[359px]:text-xs",
    active
      ? "bg-brand-accent font-semibold text-brand-accent-foreground max-lg:border-brand-primary/50"
      : "text-brand-muted-foreground hover:bg-brand-muted hover:text-brand-foreground max-lg:border-brand-border max-lg:bg-brand-background max-lg:font-medium max-lg:text-brand-foreground",
  );

// Todos los filtros viven en la URL (?q=&categoria=&orden=&page=...),
export default function ShopPage() {
  const [sp, setSp] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const q = sp.get("q") ?? "";
  const categoria = sp.get("categoria") ?? "";
  const sucursal = sp.get("id_sucursal") ?? "";
  const precioMin = sp.get("precio_min") ?? "";
  const precioMax = sp.get("precio_max") ?? "";
  const orden = sp.get("orden") ?? "recientes";
  const page = Number(sp.get("page")) || 1;

  const { data, loading, error, retry } = useProducts({
    q,
    categoria,
    id_sucursal: sucursal,
    precio_min: precioMin,
    precio_max: precioMax,
    orden,
    page,
    page_size: PAGE_SIZE,
  });
  const { data: categories } = useCategories();
  const { data: branches } = usePublicBranches();

  const update = (changes) => {
    const next = new URLSearchParams(sp);
    Object.entries({ page: "", ...changes }).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key),
    );
    setSp(next);
  };

  const applyPrice = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    update({ precio_min: form.get("min"), precio_max: form.get("max") });
    setFiltersOpen(false);
  };

  const total = data?.total ?? 0;
  const pages = data?.pages ?? 0;
  const activeFilters =
    Number(Boolean(categoria)) +
    Number(Boolean(sucursal)) +
    Number(Boolean(precioMin || precioMax));
  const changeSort = (value) => update({ orden: value });

  return (
    <>
      <PageHeader title="Tienda">
        {q ? `Resultados para “${q}”` : "Explora el catálogo y encuentra lo que necesitas para tu cuidado diario."}
      </PageHeader>

      <div className="mx-auto grid max-w-[1536px] gap-4 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-10 2xl:grid-cols-[280px_minmax(0,1fr)] 2xl:gap-12">
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-brand-border bg-brand-card p-1.5 lg:hidden">
          <button
            type="button"
            aria-controls="shop-filtros"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
            className={cn(
              "flex h-11 items-center gap-1.5 rounded-xl bg-brand-accent px-2.5 text-sm font-semibold text-brand-accent-foreground transition-colors focus-visible:outline-2 focus-visible:outline-brand-ring sm:gap-2 sm:px-3",
              filtersOpen || activeFilters
                ? "ring-1 ring-inset ring-brand-primary/50"
                : "hover:bg-brand-primary/10",
            )}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />
            Filtros
            {activeFilters > 0 && (
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-primary-dark text-xs text-brand-primary-foreground">
                {activeFilters}
              </span>
            )}
            <ChevronDown aria-hidden="true" className={cn("ml-auto size-4 shrink-0 transition-transform", filtersOpen && "rotate-180")} />
          </button>
          <ShopSortSelect value={orden} onValueChange={changeSort} compact />
        </div>

        <aside
          id="shop-filtros"
          aria-label="Filtros"
          className={cn(
            "space-y-5 rounded-2xl border border-brand-border bg-brand-card p-4 lg:block lg:space-y-6 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0",
            !filtersOpen && "hidden",
          )}
        >
          {branches?.length > 0 && (
            <div>
              <h2 id="shop-filtros-sucursal" className="mb-2 text-sm font-bold text-brand-foreground">Sucursal</h2>
              <div role="group" aria-labelledby="shop-filtros-sucursal" className="grid grid-cols-2 gap-2 lg:flex lg:flex-col lg:gap-1">
                {[{ id_sucursal: "", nombre: "Todas las sedes" }, ...branches].map((b) => {
                  const val = String(b.id_sucursal);
                  const selected = sucursal === val;
                  return (
                    <button
                      key={val || "all"}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => update({ id_sucursal: val })}
                      className={chip(selected)}
                    >
                      <span className="min-w-0 wrap-break-word">{b.nombre}</span>
                      {selected && <Check aria-hidden="true" className="size-3 shrink-0 sm:size-4 lg:hidden" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <h2 id="shop-filtros-categoria" className="mb-2 text-sm font-bold text-brand-foreground">Categoría</h2>
            <div role="group" aria-labelledby="shop-filtros-categoria" className="grid grid-cols-2 gap-2 lg:flex lg:flex-col lg:gap-1">
              {["", ...(categories ?? [])].map((name) => {
                const selected = categoria === name;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update({ categoria: name })}
                    className={chip(selected)}
                  >
                    <span className="min-w-0 wrap-break-word">{name || "Todas"}</span>
                    {selected && <Check aria-hidden="true" className="size-3 shrink-0 sm:size-4 lg:hidden" />}
                  </button>
                );
              })}
            </div>
          </div>

          <form key={`${precioMin}-${precioMax}`} onSubmit={applyPrice}>
            <h2 className="mb-2 text-sm font-bold text-brand-foreground">Precio</h2>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 lg:grid-cols-2">
              <input name="min" type="number" inputMode="numeric" min="0" defaultValue={precioMin} placeholder="Mín." aria-label="Precio mínimo" className={priceField} />
              <input name="max" type="number" inputMode="numeric" min="0" defaultValue={precioMax} placeholder="Máx." aria-label="Precio máximo" className={priceField} />
              <button type="submit" className="h-11 rounded-lg border border-brand-border bg-brand-card px-3 text-sm font-semibold text-brand-foreground transition-colors hover:border-brand-primary hover:text-brand-primary lg:col-span-2 lg:h-10">
                Aplicar
              </button>
            </div>
          </form>

          <button
            type="button"
            onClick={() => {
              setSp({});
              setFiltersOpen(false);
            }}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-muted px-4 text-sm font-semibold text-brand-foreground transition-colors hover:border-brand-primary/40 hover:bg-brand-accent hover:text-brand-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring active:bg-brand-accent lg:min-h-10 lg:w-auto"
          >
            <RotateCcw aria-hidden="true" className="size-4 text-brand-accent-foreground" />
            Limpiar filtros
          </button>
        </aside>

        {/* Resultados */}
        <section>
          <div className="mb-4 flex items-center justify-between gap-3 lg:mb-6">
            <p className="text-sm text-brand-muted-foreground">
              {loading ? "Buscando productos..." : `${total} producto${total === 1 ? "" : "s"}`}
            </p>
            <ShopSortSelect value={orden} onValueChange={changeSort} className="hidden lg:flex lg:w-56" />
          </div>

          <ProductList
            items={data?.items}
            loading={loading}
            error={error}
            onRetry={retry}
            onReset={() => setSp({})}
            skeletons={3}
            className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3 2xl:grid-cols-4"
          />

          {!error && pages > 1 && (
            <nav aria-label="Paginación" className="mt-10 flex items-center justify-center gap-4">
              <button
                disabled={loading || page <= 1}
                onClick={() => update({ page: String(page - 1) })}
                aria-label="Página anterior"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand-border bg-brand-card text-brand-foreground transition-colors hover:border-brand-primary disabled:opacity-40 disabled:hover:border-brand-border"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-sm text-brand-muted-foreground">Página {page} de {pages}</span>
              <button
                disabled={loading || page >= pages}
                onClick={() => update({ page: String(page + 1) })}
                aria-label="Página siguiente"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand-border bg-brand-card text-brand-foreground transition-colors hover:border-brand-primary disabled:opacity-40 disabled:hover:border-brand-border"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
