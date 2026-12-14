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
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { useCategories } from "../../hooks/useProducts";
import { cn } from "../../lib/utils";

const EASE = [0.22, 1, 0.36, 1];
const ICONS = [Sparkles, HeartPulse, Leaf, Stethoscope, Baby, ShieldCheck, Droplets, Pill];

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.04 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2, ease: "easeIn" } },
};

function CategoryCard({ name, index, Icon, compactOnMobile, reduce }) {
  const x = useMotionValue(-300);
  const y = useMotionValue(-300);
  const glow = useMotionTemplate`radial-gradient(240px circle at ${x}px ${y}px, color-mix(in srgb, var(--color-brand-primary) 16%, transparent), transparent 72%)`;

  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  const onLeave = () => {
    x.set(-300);
    y.set(-300);
  };

  return (
    <motion.div
      layout={!reduce}
      variants={cardVariants}
      initial="hidden"
      animate="show"
      exit="exit"
      whileHover={reduce ? undefined : { y: -4 }}
      whileTap={reduce ? undefined : { scale: 0.98 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <Link
        to={`/shop?categoria=${encodeURIComponent(name)}`}
        title={compactOnMobile ? name : undefined}
        className={cn(
          "group relative flex h-full items-center justify-between gap-4 overflow-hidden rounded-2xl border border-brand-border bg-brand-card p-5 transition-colors duration-300 hover:border-brand-primary/50 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring",
          compactOnMobile && "max-sm:min-h-16 max-sm:gap-2 max-sm:p-2.5",
        )}
      >
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glow }}
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-2 hidden text-2xl font-black tracking-tight text-brand-foreground/[0.06] tabular-nums transition-colors duration-300 group-hover:text-brand-primary/15 sm:block"
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        <span className={cn("relative flex min-w-0 items-center gap-4", compactOnMobile && "max-sm:gap-2")}>
          <span
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-accent text-brand-accent-foreground transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-brand-primary group-hover:text-brand-primary-foreground group-hover:shadow-md",
              compactOnMobile && "max-sm:size-[clamp(1.75rem,7vw,2.25rem)] max-sm:rounded-lg",
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn("size-6", compactOnMobile && "max-sm:size-[clamp(1rem,4vw,1.25rem)]")}
            />
          </span>

          <span className="min-w-0">
            <span
              className={cn(
                "block font-semibold text-brand-foreground transition-colors group-hover:text-brand-primary",
                compactOnMobile && "max-sm:truncate max-sm:text-[clamp(0.75rem,3.5vw,0.875rem)]",
              )}
            >
              {name}
            </span>
            <span
              className={cn(
                "mt-0.5 block text-xs text-brand-muted-foreground",
                compactOnMobile && "max-sm:hidden",
              )}
            >
              Explorar productos
            </span>
          </span>
        </span>

        <ArrowUpRight
          aria-hidden="true"
          className={cn(
            "relative size-4 shrink-0 text-brand-muted-foreground transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-primary",
            compactOnMobile && "max-sm:hidden",
          )}
        />
      </Link>
    </motion.div>
  );
}

export default function CategoryGrid({ limit, compactOnMobile = false, searchQuery = "" }) {
  const reduce = useReducedMotion();
  const { data, loading, error } = useCategories();
  const grid = cn(
    "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
    compactOnMobile ? "grid-cols-2 max-sm:gap-3" : "grid-cols-1",
  );

  if (loading) {
    return (
      <div className={grid} aria-busy="true">
        {Array.from({ length: limit ?? 8 }, (_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0.4 }}
            animate={reduce ? { opacity: 0.7 } : { opacity: [0.4, 0.85, 0.4] }}
            transition={{ duration: 1.5, delay: i * 0.08, repeat: Infinity, ease: "easeInOut" }}
            className={cn(
              "h-24 rounded-2xl border border-brand-border/50 bg-brand-muted",
              compactOnMobile && "max-sm:h-16",
            )}
          />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-brand-muted-foreground">No pudimos cargar las categorías.</p>;
  }

  if (!data?.length) {
    return <p className="text-sm text-brand-muted-foreground">Todavía no hay categorías disponibles.</p>;
  }

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = data
    .slice(0, limit)
    .filter((name) => !normalized || name.toLowerCase().includes(normalized));

  if (!filtered.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-dashed border-brand-border bg-brand-card/60 px-6 py-10 text-center"
      >
        <p className="font-semibold text-brand-foreground">No encontramos categorías para "{searchQuery}"</p>
        <p className="mt-1 text-sm text-brand-muted-foreground">Prueba con otro término o revisa el catálogo completo.</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={gridVariants}
      initial="hidden"
      animate="show"
      className={grid}
    >
      <AnimatePresence mode="popLayout">
        {filtered.map((name, i) => (
          <CategoryCard
            key={name}
            name={name}
            index={i}
            Icon={ICONS[i % ICONS.length]}
            compactOnMobile={compactOnMobile}
            reduce={reduce}
          />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}