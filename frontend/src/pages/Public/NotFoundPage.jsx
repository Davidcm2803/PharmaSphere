import { ArrowRight, Home, SearchX, ShoppingBag } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";

export default function NotFoundPage({ product = false }) {
  const reduceMotion = useReducedMotion();
  const reveal = (delay) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : delay, ease: "easeOut" },
  });

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-14">
      <section
        aria-labelledby="not-found-title"
        className="grid overflow-hidden rounded-3xl border border-brand-border bg-brand-card lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
      >
        <div
          aria-hidden="true"
          className="relative isolate grid min-h-36 place-items-center overflow-hidden border-b border-brand-border bg-linear-to-br from-brand-accent via-brand-muted to-brand-card px-6 py-7 sm:min-h-48 lg:min-h-80 lg:border-r lg:border-b-0"
        >
          <div className="pointer-events-none absolute -z-10 size-36 rounded-full border border-brand-primary/20 sm:size-48 lg:size-64" />
          <div className="pointer-events-none absolute -z-10 size-52 rounded-full border border-brand-primary/15 sm:size-64 lg:size-80" />
          <motion.div {...reveal(0)} className="relative pb-2">
            <span className="block text-[clamp(4.25rem,13vw,7.5rem)] leading-none font-black tracking-tight tabular-nums text-brand-accent-foreground">
              404
            </span>
            <motion.span
              animate={reduceMotion ? undefined : { x: [0, -8, 5, 0], y: [0, -6, -2, 0], rotate: [0, -10, 7, 0] }}
              transition={{ delay: 0.35, duration: 1.15, ease: "easeInOut" }}
              className="absolute -right-2 -bottom-1 grid size-11 place-items-center rounded-2xl border border-brand-border bg-brand-card text-brand-accent-foreground shadow-md sm:-right-4 sm:size-14"
            >
              <SearchX className="size-5 sm:size-7" />
            </motion.span>
          </motion.div>
        </div>

        <div className="min-w-0 self-center px-5 py-7 text-center sm:p-9 lg:text-left">
          <motion.div {...reveal(0.1)}>
            <h1 id="not-found-title" className="text-balance text-3xl font-extrabold tracking-tight text-brand-foreground sm:text-4xl">
              <span className="sr-only">Error 404. </span>
              {product ? "Producto no encontrado" : "Página no encontrada"}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-brand-muted-foreground lg:mx-0">
              {product
                ? "Este producto ya no figura en el catálogo."
                : "Es posible que este enlace haya cambiado o ya no esté disponible."}
            </p>
          </motion.div>

          <motion.div {...reveal(0.18)} className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
            <Link
              to="/shop"
              className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-accent-deep px-4 py-2.5 text-sm font-semibold text-brand-primary-foreground transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring"
            >
              <ShoppingBag aria-hidden="true" className="size-4" />
              {product ? "Ver otros productos" : "Ir a la tienda"}
              <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-card px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring"
            >
              <Home aria-hidden="true" className="size-4" />
              Volver al inicio
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
