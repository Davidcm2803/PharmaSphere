import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Home, Pill, Search, ShoppingBag } from "lucide-react";
import {
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

const EASE = [0.22, 1, 0.36, 1];
const LOOP = { repeat: Infinity, ease: "easeInOut" };

const group = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};
// Los "4" suben desde una máscara, igual que la palabra gigante del hero
const digit = {
  hidden: { y: "105%" },
  show: { y: 0, transition: { duration: 0.7, ease: EASE } },
};
const pop = {
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 120, damping: 14 } },
};

// Cápsulas de fondo que flotan despacio (mitad de color, mitad blanca)
const CAPSULES = [
  { pos: "left-[7%] top-[12%]", size: "h-4 w-10 sm:h-5 sm:w-14", rotate: -28, dur: 6, delay: 0 },
  { pos: "right-[9%] top-[18%]", size: "h-5 w-14 sm:h-6 sm:w-20", rotate: 24, dur: 7.5, delay: 0.6 },
  { pos: "left-[14%] top-[50%]", size: "h-3 w-8 sm:h-4 sm:w-10", rotate: 14, dur: 5.5, delay: 1.1 },
  { pos: "right-[15%] top-[54%]", size: "h-3 w-9 sm:h-4 sm:w-12", rotate: -18, dur: 6.5, delay: 0.3 },
];

const primaryClass =
  "group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-accent-deep px-5 py-2.5 text-sm font-semibold text-brand-primary-foreground transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring";
const secondaryClass =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-card px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring";

export default function NotFoundPage({ product = false }) {
  const reduce = useReducedMotion();
  const panelRef = useRef(null);

  // Parallax con el mouse (-0.5 … 0.5): el 404 y el fondo se mueven en sentido contrario
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 16, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 60, damping: 16, mass: 0.6 });
  const nearX = useTransform(sx, (v) => v * -28);
  const nearY = useTransform(sy, (v) => v * -18);
  const farX = useTransform(sx, (v) => v * 36);
  const farY = useTransform(sy, (v) => v * 24);

  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse" || !panelRef.current) return;
    const r = panelRef.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const title = product ? "Producto no encontrado" : "Página no encontrada";
  const description = product
    ? "Este producto ya no figura en el catálogo."
    : "Es posible que este enlace haya cambiado o ya no esté disponible.";
  const orbit = { duration: 14, ease: "linear", repeat: Infinity };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-14">
        <section
          ref={panelRef}
          aria-labelledby="notfound-title"
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          className="relative isolate overflow-hidden rounded-[2rem] border border-brand-border bg-linear-to-br from-brand-accent via-brand-muted to-brand-card"
        >
          {/* Fondo decorativo: aros + cápsulas */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ x: farX, y: farY }}
          >
            {[
              "size-56 sm:size-80 lg:size-[26rem]",
              "size-80 sm:size-[28rem] lg:size-[36rem]",
            ].map((size, i) => (
              <motion.div
                key={size}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1, ease: EASE, delay: 0.1 + i * 0.15 }}
                className={`absolute top-[30%] left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border ${size} ${
                  i === 0 ? "border-brand-primary/20" : "border-brand-primary/10"
                }`}
              />
            ))}

            {CAPSULES.map((c) => (
              <motion.span
                key={c.pos}
                className={`absolute rounded-full bg-linear-to-r from-brand-primary/35 from-50% to-brand-card to-50% ring-1 ring-brand-primary/25 ${c.pos} ${c.size}`}
                style={{ rotate: c.rotate }}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1 }
                    : {
                        opacity: 1,
                        scale: 1,
                        y: [0, -14, 0],
                        rotate: [c.rotate, c.rotate + 10, c.rotate],
                      }
                }
                transition={{
                  opacity: { duration: 0.6, delay: c.delay },
                  scale: { duration: 0.6, delay: c.delay, ease: EASE },
                  y: { duration: c.dur, delay: c.delay, ...LOOP },
                  rotate: { duration: c.dur, delay: c.delay, ...LOOP },
                }}
              />
            ))}
          </motion.div>

          <motion.div
            variants={group}
            initial="hidden"
            animate="show"
            className="flex flex-col items-center px-5 pt-12 pb-10 text-center sm:px-10 sm:pt-16 sm:pb-14"
          >
            {/* 4 · [aro con pastilla y lupa orbitando] · 4 */}
            <motion.div
              aria-hidden="true"
              style={{ x: nearX, y: nearY }}
              className="flex items-center justify-center text-[clamp(5.5rem,22vw,12rem)] leading-none font-black tracking-tighter text-brand-accent-foreground"
            >
              <span className="inline-block overflow-hidden py-[0.04em]">
                <motion.span variants={digit} className="inline-block">
                  4
                </motion.span>
              </span>

              <motion.span variants={pop} className="relative mx-[0.04em] inline-block size-[0.78em]">
                <svg viewBox="0 0 100 100" className="size-full -rotate-90 overflow-visible">
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="11"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.4, ease: EASE, delay: 0.35 }}
                  />
                </svg>

                <motion.span
                  className="absolute inset-0 grid place-items-center text-brand-primary"
                  animate={reduce ? undefined : { rotate: [-10, 10, -10], y: [0, -4, 0] }}
                  transition={{ duration: 4, ...LOOP }}
                >
                  <Pill className="size-[0.34em]" strokeWidth={2.2} />
                </motion.span>

                {/* La lupa da vueltas buscando, siempre derecha */}
                <motion.span
                  className="absolute inset-0"
                  animate={reduce ? undefined : { rotate: 360 }}
                  transition={orbit}
                >
                  <motion.span
                    className="absolute top-[6%] left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl border border-brand-border bg-brand-card text-brand-accent-foreground shadow-md sm:size-12"
                    animate={reduce ? undefined : { rotate: -360 }}
                    transition={orbit}
                  >
                    <Search className="size-4 sm:size-6" />
                  </motion.span>
                </motion.span>
              </motion.span>

              <span className="inline-block overflow-hidden py-[0.04em]">
                <motion.span variants={digit} className="inline-block">
                  4
                </motion.span>
              </span>
            </motion.div>

            <motion.h1
              id="notfound-title"
              variants={rise}
              className="mt-6 text-3xl font-extrabold tracking-tight text-balance text-brand-foreground sm:text-4xl"
            >
              <span className="sr-only">Error 404. </span>
              {title}
            </motion.h1>
            <motion.p
              variants={rise}
              className="mx-auto mt-3 max-w-md text-base leading-relaxed text-brand-muted-foreground"
            >
              {description}
            </motion.p>

            <motion.div
              variants={rise}
              className="mt-7 flex w-full max-w-sm flex-col gap-2 sm:max-w-none sm:w-auto sm:flex-row"
            >
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="sm:w-auto">
                <Link to="/shop" className={primaryClass}>
                  <ShoppingBag aria-hidden="true" className="size-4 shrink-0" />
                  {product ? "Ver otros productos" : "Ir a la tienda"}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                  />
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="sm:w-auto">
                <Link to="/" className={secondaryClass}>
                  <Home aria-hidden="true" className="size-4 shrink-0" />
                  Volver al inicio
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>
        </section>
      </div>
    </MotionConfig>
  );
}