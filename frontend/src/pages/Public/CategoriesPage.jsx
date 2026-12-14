import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Baby,
  Droplets,
  HeartPulse,
  Leaf,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import {
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import PageHeader from "../../components/public/PageHeader";
import { useCategories } from "../../hooks/useProducts";
import { cn } from "../../lib/utils";

const EASE = [0.22, 1, 0.36, 1];
const ICONS = [Sparkles, HeartPulse, Leaf, Stethoscope, Baby, ShieldCheck, Droplets, Pill];

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: EASE } },
};

function getBentoSpan(index, total) {
  if (total === 1) return "sm:col-span-2 lg:col-span-6";
  if (total === 2 || total === 4) return "lg:col-span-3";
  if (total % 3 === 2) return index < 2 ? "lg:col-span-3" : "lg:col-span-2";
  if (total % 3 === 1) return index < 4 ? "lg:col-span-3" : "lg:col-span-2";
  return "lg:col-span-2";
}

function CategoryCard({ name, index, total, Icon, reduce }) {
  const x = useMotionValue(-320);
  const y = useMotionValue(-320);
  const glow = useMotionTemplate`radial-gradient(340px circle at ${x}px ${y}px, color-mix(in srgb, var(--color-brand-primary) 16%, transparent), transparent 72%)`;

  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  const onLeave = () => {
    x.set(-320);
    y.set(-320);
  };

  const featured = total % 3 === 2 && index < 2;

  return (
    <motion.div
      variants={cardVariants}
      whileHover={reduce ? undefined : { y: -6 }}
      whileTap={reduce ? undefined : { scale: 0.985 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("h-full", getBentoSpan(index, total))}
    >
      <Link
        to={`/shop?categoria=${encodeURIComponent(name)}`}
        className={cn(
          "group relative isolate flex h-full min-h-[196px] flex-col justify-between overflow-hidden rounded-3xl border border-brand-border bg-brand-card p-6 transition-all duration-300 hover:border-brand-primary/50 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring sm:min-h-[224px] sm:p-7",
          featured && "lg:min-h-[248px] lg:p-8",
        )}
      >
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glow }}
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -bottom-6 -z-10 text-brand-foreground/[0.04] transition-all duration-500 ease-out group-hover:scale-110 group-hover:-rotate-12 group-hover:text-brand-primary/[0.09]"
        >
          <Icon className="size-40 sm:size-44" strokeWidth={1.5} />
        </span>

        <div className="flex items-start justify-between gap-4">
          <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-brand-accent text-brand-accent-foreground transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-brand-primary group-hover:text-brand-primary-foreground group-hover:shadow-md sm:size-14">
            <Icon aria-hidden="true" className="size-6 sm:size-7" />
          </span>

          <span className="rounded-full border border-brand-border bg-brand-background/80 px-3 py-1 text-xs font-bold tracking-wider text-brand-muted-foreground tabular-nums transition-colors duration-300 group-hover:border-brand-primary/30 group-hover:text-brand-primary">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>

        <div className="mt-8 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h2
              className={cn(
                "truncate text-xl font-extrabold tracking-tight text-brand-foreground transition-colors duration-300 group-hover:text-brand-primary sm:text-2xl",
                featured && "lg:text-[1.75rem]",
              )}
            >
              {name}
            </h2>
            <p className="mt-1 text-sm text-brand-muted-foreground">
              Explorar productos disponibles
            </p>
          </div>

          <span className="grid size-10 shrink-0 place-items-center rounded-full border border-brand-border bg-brand-background text-brand-foreground transition-all duration-300 group-hover:border-brand-primary group-hover:bg-brand-primary group-hover:text-brand-primary-foreground">
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

export default function CategoriesPage() {
  const reduce = useReducedMotion();
  const { data, loading, error } = useCategories();
  const categories = data ?? [];

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader
        title="Compra por categoría"
        actions={
          <motion.div
            whileHover={reduce ? undefined : { y: -2, scale: 1.03 }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
          >
            <Link
              to="/shop"
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-brand-foreground shadow-lg transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:w-auto"
            >
              Ver todo el catálogo
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </motion.div>
        }
      >
        Encuentra más rápido los productos que acompañan tu rutina de cuidado.
      </PageHeader>

      <div className="mx-auto max-w-[1536px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0.4 }}
                animate={reduce ? { opacity: 0.7 } : { opacity: [0.4, 0.85, 0.4] }}
                transition={{ duration: 1.5, delay: i * 0.08, repeat: Infinity, ease: "easeInOut" }}
                className={cn(
                  "h-56 rounded-3xl border border-brand-border/50 bg-brand-muted",
                  getBentoSpan(i, 5),
                )}
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <p className="text-sm text-brand-muted-foreground">No pudimos cargar las categorías.</p>
        )}

        {!loading && !error && categories.length === 0 && (
          <p className="text-sm text-brand-muted-foreground">Todavía no hay categorías disponibles.</p>
        )}

        {!loading && !error && categories.length > 0 && (
          <motion.div
            variants={gridVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5"
          >
            {categories.map((name, i) => (
              <CategoryCard
                key={name}
                name={name}
                index={i}
                total={categories.length}
                Icon={ICONS[i % ICONS.length]}
                reduce={reduce}
              />
            ))}
          </motion.div>
        )}
      </div>
    </MotionConfig>
  );
}