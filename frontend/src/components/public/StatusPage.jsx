import { useId } from "react";
import { ArrowRight, Home } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";

const primaryClass = "group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-accent-deep px-4 py-2.5 text-sm font-semibold text-brand-primary-foreground transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring";

export default function StatusPage({ title, description, code, icon: Icon, action, centerActions = false }) {
  const titleId = useId();
  const reduceMotion = useReducedMotion();
  const reveal = (delay) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : delay, ease: "easeOut" },
  });
  const ActionIcon = action.icon;
  const actionIconClass = centerActions ? "size-4 shrink-0 max-[359px]:hidden" : "size-4";
  const compactAction = centerActions ? "max-sm:gap-1 max-sm:px-2" : "";
  const actionContent = (
    <>
      <ActionIcon aria-hidden="true" className={actionIconClass} />
      {action.label}
      <ArrowRight aria-hidden="true" className={`size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 ${centerActions ? "max-sm:hidden" : ""}`} />
    </>
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-14">
      <section
        aria-labelledby={titleId}
        className="grid overflow-hidden rounded-3xl border border-brand-border bg-brand-card lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
      >
        <div
          aria-hidden="true"
          className="relative isolate grid min-h-36 place-items-center overflow-hidden border-b border-brand-border bg-linear-to-br from-brand-accent via-brand-muted to-brand-card px-6 py-7 sm:min-h-48 lg:min-h-80 lg:border-r lg:border-b-0"
        >
          <div className="pointer-events-none absolute -z-10 size-36 rounded-full border border-brand-primary/20 sm:size-48 lg:size-64" />
          <div className="pointer-events-none absolute -z-10 size-52 rounded-full border border-brand-primary/15 sm:size-64 lg:size-80" />
          <motion.div {...reveal(0)} className="relative pb-2">
            {code ? (
              <>
                <span className="block text-[clamp(4.25rem,13vw,7.5rem)] leading-none font-black tracking-tight tabular-nums text-brand-accent-foreground">
                  {code}
                </span>
                <motion.span
                  animate={reduceMotion ? undefined : { x: [0, -8, 5, 0], y: [0, -6, -2, 0], rotate: [0, -10, 7, 0] }}
                  transition={{ delay: 0.35, duration: 1.15, ease: "easeInOut" }}
                  className="absolute -right-2 -bottom-1 grid size-11 place-items-center rounded-2xl border border-brand-border bg-brand-card text-brand-accent-foreground shadow-md sm:-right-4 sm:size-14"
                >
                  <Icon className="size-5 sm:size-7" />
                </motion.span>
              </>
            ) : (
              <span className="grid size-20 place-items-center rounded-3xl border border-brand-border bg-brand-card text-brand-accent-foreground shadow-md sm:size-24">
                <Icon className="size-10 sm:size-12" />
              </span>
            )}
          </motion.div>
        </div>

        <div className="min-w-0 self-center px-5 py-7 text-center sm:p-9 lg:text-left">
          <motion.div {...reveal(0.1)}>
            <h1 id={titleId} className="text-balance text-3xl font-extrabold tracking-tight text-brand-foreground sm:text-4xl">
              {code && <span className="sr-only">Error {code}. </span>}
              {title}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-brand-muted-foreground lg:mx-0">
              {description}
            </p>
          </motion.div>

          <motion.div
            {...reveal(0.18)}
            className={`mt-6 gap-2 ${centerActions
              ? "grid grid-cols-2 text-center sm:mx-auto sm:w-fit"
              : "flex flex-col sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start"}`}
          >
            {action.to ? (
              <Link to={action.to} className={`${primaryClass} ${compactAction}`}>{actionContent}</Link>
            ) : (
              <button type="button" onClick={action.onClick} className={`${primaryClass} ${compactAction}`}>{actionContent}</button>
            )}
            <Link
              to="/"
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-card px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring ${compactAction}`}
            >
              <Home aria-hidden="true" className={actionIconClass} />
              Volver al inicio
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
