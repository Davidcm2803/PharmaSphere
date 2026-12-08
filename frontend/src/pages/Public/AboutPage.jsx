import { useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  FileUp,
  HeartPulse,
  Pill,
  Search,
  ShieldCheck,
  Stethoscope,
  Store,
  TriangleAlert,
} from "lucide-react";
import {
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import PageHeader from "../../components/public/PageHeader";

const EASE = [0.22, 1, 0.36, 1];
const VIEW = { once: true, margin: "-80px" };
const LOOP = { repeat: Infinity, ease: "easeInOut" };

const PRINCIPLES = [
  { icon: ShieldCheck, title: "Confianza primero", text: "Cada producto muestra información clara sobre su uso, disponibilidad y condición de venta." },
  { icon: Stethoscope, title: "Cuidado responsable", text: "Los medicamentos con receta siempre muestran un aviso visible antes de decidir." },
  { icon: HeartPulse, title: "Una experiencia cercana", text: "Cada paso está pensado para que encontrar opciones de bienestar sea simple y sin presión." },
];

const STEPS = [
  { icon: Search, title: "Explora con claridad", text: "Cada producto muestra su uso, su disponibilidad y si requiere receta." },
  { icon: FileUp, title: "Sube tu receta", text: "Si tu medicamento la necesita, sube una foto o PDF desde tu cuenta." },
  { icon: ClipboardCheck, title: "Un farmacéutico la revisa", text: "Cuando la aprueba, ya puedes comprarlo en línea." },
  { icon: Store, title: "Retira y paga en sucursal", text: "Eliges la sucursal y pagas al retirar tu pedido." },
];

const CLARITY_ROWS = [
  "Para qué sirve y cómo usarlo",
  "Disponibilidad al día",
  "Condición de venta visible",
];

const CTA_CAPSULES = [
  { pos: "right-[8%] top-[14%]", size: "h-5 w-14", rotate: -24, dur: 6 },
  { pos: "right-[26%] bottom-[16%]", size: "h-6 w-20", rotate: 20, dur: 7.5 },
  { pos: "right-[4%] bottom-[22%]", size: "h-4 w-10", rotate: 12, dur: 5.5 },
  { pos: "right-[40%] top-[18%]", size: "h-3 w-9", rotate: -14, dur: 6.5 },
];

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};
const rise = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};
const word = {
  hidden: { y: "110%" },
  show: { y: 0, transition: { duration: 0.6, ease: EASE } },
};

function SplitWords({ text }) {
  return text.split(" ").map((w, i) => (
    <span key={i} className="mr-[0.25em] inline-block overflow-hidden pb-[0.1em] align-top">
      <motion.span variants={word} className="inline-block">
        {w}
      </motion.span>
    </span>
  ));
}

function ShopLink({ className = "" }) {
  return (
    <Link
      to="/shop"
      className={`group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-accent-deep px-5 py-3 text-sm font-semibold text-brand-primary-foreground transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring sm:w-auto md:bg-brand-primary ${className}`}
    >
      Ir a la tienda
      <ArrowRight
        aria-hidden="true"
        className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
      />
    </Link>
  );
}

function ClarityDemo({ reduce }) {
  return (
    <motion.div variants={rise} className="relative mx-auto w-full max-w-md">
      <div
        aria-hidden="true"
        className="absolute -inset-6 -z-10 rounded-[3rem] bg-brand-primary/10 blur-3xl"
      />
      <motion.div
        animate={reduce ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 7, ...LOOP }}
        className="rounded-3xl border border-brand-border bg-brand-card p-5 shadow-lg"
      >
        <p className="text-xs font-semibold tracking-wide text-brand-muted-foreground uppercase">
          Así lo mostramos
        </p>

        <div className="mt-4 flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-accent text-brand-primary">
            <Pill aria-hidden="true" className="size-7 -rotate-45" />
          </span>
          <div className="min-w-0 flex-1 space-y-2.5" aria-hidden="true">
            {["w-3/4 h-3.5", "w-1/2 h-3"].map((cls, i) => (
              <motion.span
                key={cls}
                className={`block rounded-full bg-brand-muted ${cls}`}
                animate={reduce ? undefined : { opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2.4, delay: i * 0.3, ...LOOP }}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-brand-success-soft px-3 py-1 text-xs font-semibold text-brand-success">
            Disponible
          </span>
          <span className="rounded-full bg-brand-warning-soft px-3 py-1 text-xs font-semibold text-brand-warning">
            Con receta
          </span>
        </div>

        <div
          role="note"
          className="mt-4 flex gap-3 rounded-2xl border border-brand-warning/30 bg-brand-warning-soft p-3.5 text-brand-warning"
        >
          <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
          <div>
            <p className="text-sm font-semibold">Este medicamento requiere receta médica</p>
            <p className="mt-0.5 text-xs">Lo ves antes de decidir, nunca después.</p>
          </div>
        </div>

        <motion.ul
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.18, delayChildren: 0.6 } } }}
          className="mt-4 space-y-2"
        >
          {CLARITY_ROWS.map((row) => (
            <motion.li
              key={row}
              variants={{
                hidden: { opacity: 0, x: -10 },
                show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: EASE } },
              }}
              className="flex items-center gap-2.5 text-sm text-brand-foreground"
            >
              <motion.span
                variants={{
                  hidden: { scale: 0 },
                  show: { scale: 1, transition: { type: "spring", stiffness: 300, damping: 14 } },
                }}
                className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-primary text-brand-primary-foreground"
              >
                <Check aria-hidden="true" className="size-3" strokeWidth={3} />
              </motion.span>
              {row}
            </motion.li>
          ))}
        </motion.ul>
      </motion.div>
    </motion.div>
  );
}

function PrincipleCard({ icon: Icon, title, text, index }) {
  const x = useMotionValue(-300);
  const y = useMotionValue(-300);
  const glow = useMotionTemplate`radial-gradient(280px circle at ${x}px ${y}px, color-mix(in srgb, var(--color-brand-primary) 14%, transparent), transparent 70%)`;

  const onMove = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };
  const onLeave = () => {
    x.set(-300);
    y.set(-300);
  };

  return (
    <motion.li
      variants={rise}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="group relative flex items-start gap-3 overflow-hidden rounded-2xl border border-brand-border bg-brand-card p-4 transition-colors hover:border-brand-primary/40 md:block md:p-6"
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: glow }}
      />
      <span
        aria-hidden="true"
        className="absolute top-4 right-5 hidden text-4xl font-black tracking-tight text-brand-foreground/10 tabular-nums md:block"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent text-brand-accent-foreground transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 md:size-12">
        <Icon aria-hidden="true" className="size-5 md:size-6" />
      </span>
      <div className="relative min-w-0">
        <h3 className="font-bold text-brand-foreground md:mt-5">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-brand-muted-foreground md:mt-2">{text}</p>
      </div>
    </motion.li>
  );
}

function Steps({ reduce }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const progress = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const fill = reduce ? 1 : progress;

  return (
    <section aria-labelledby="about-steps-title">
      <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={VIEW} className="max-w-2xl">
        <motion.h2
          id="about-steps-title"
          className="text-balance text-xl font-extrabold tracking-tight text-brand-foreground md:text-3xl"
        >
          <SplitWords text="Así funciona" />
        </motion.h2>
        <motion.p variants={rise} className="mt-3 text-brand-muted-foreground">
          Del primer vistazo al retiro de tu pedido, sin pasos escondidos.
        </motion.p>
      </motion.div>

      <div ref={ref} className="relative mt-10">
        <span aria-hidden="true" className="absolute top-6 bottom-6 left-6 w-0.5 -translate-x-1/2 bg-brand-border lg:hidden">
          <motion.span className="block h-full origin-top bg-brand-primary" style={{ scaleY: fill }} />
        </span>
        <span
          aria-hidden="true"
          className="absolute top-6 right-[12.5%] left-[12.5%] hidden h-0.5 -translate-y-1/2 bg-brand-border lg:block"
        >
          <motion.span className="block h-full origin-left bg-brand-primary" style={{ scaleX: fill }} />
        </span>

        <motion.ol
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={VIEW}
          className="relative grid gap-8 lg:grid-cols-4"
        >
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <motion.li
              key={title}
              variants={rise}
              className="flex gap-4 lg:flex-col lg:items-center lg:text-center"
            >
              <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl border border-brand-border bg-brand-card text-brand-primary shadow-sm">
                <Icon aria-hidden="true" className="size-5" />
                <span
                  aria-hidden="true"
                  className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-brand-primary text-[10px] font-bold text-brand-primary-foreground"
                >
                  {i + 1}
                </span>
              </span>
              <div className="min-w-0 lg:max-w-[16rem]">
                <h3 className="font-bold text-brand-foreground">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-brand-muted-foreground">{text}</p>
              </div>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
}

function CtaPanel({ reduce }) {
  return (
    <motion.section
      variants={stagger}
      initial="hidden"
      whileInView="show"
      viewport={VIEW}
      className="relative isolate hidden items-center justify-between gap-8 overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-accent via-brand-accent to-brand-muted p-10 md:flex lg:p-14"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {["size-72 -right-16 -top-24", "size-[26rem] -right-40 -bottom-40"].map((cls, i) => (
          <motion.span
            key={cls}
            className={`absolute rounded-full border ${i === 0 ? "border-brand-primary/20" : "border-brand-primary/10"} ${cls}`}
            initial={{ opacity: 0, scale: 0.85 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: EASE, delay: 0.1 + i * 0.15 }}
          />
        ))}
        {CTA_CAPSULES.map((c, i) => (
          <motion.span
            key={c.pos}
            className={`absolute rounded-full bg-linear-to-r from-brand-primary/35 from-50% to-brand-card to-50% ring-1 ring-brand-primary/25 ${c.pos} ${c.size}`}
            style={{ rotate: c.rotate }}
            animate={
              reduce ? undefined : { y: [0, -10, 0], rotate: [c.rotate, c.rotate + 10, c.rotate] }
            }
            transition={{ duration: c.dur, delay: i * 0.5, ...LOOP }}
          />
        ))}
      </div>

      <motion.h2
        className="max-w-xl text-balance text-2xl font-extrabold tracking-tight text-brand-foreground lg:text-4xl"
      >
        <SplitWords text="Explora nuestra selección de productos." />
      </motion.h2>
      <motion.div variants={rise} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="shrink-0">
        <ShopLink />
      </motion.div>
    </motion.section>
  );
}

export default function AboutPage() {
  const reduce = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader
        title={
          <span className="block max-md:max-w-md max-md:text-balance max-md:leading-tight">
            Cuidarte debería sentirse{" "}
            <span className="max-md:text-brand-accent-foreground">claro y cercano</span>
          </span>
        }
        actions={<div className="mt-5 md:hidden"><ShopLink /></div>}
        className="max-md:bg-linear-to-b max-md:from-brand-accent max-md:to-brand-background max-md:py-2"
      >
        <span className="max-md:text-brand-foreground/80">
          Una farmacia en línea pensada para tomar mejores decisiones, con información comprensible y bienestar para todos los días.
        </span>
      </PageHeader>

      <div className="mx-auto max-w-[1536px] space-y-16 px-4 py-10 sm:px-6 md:space-y-24 md:py-16 lg:px-8">
        <motion.section
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={VIEW}
          className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
        >
          <div className="max-w-xl space-y-4 text-sm leading-relaxed text-brand-muted-foreground md:text-base">
            <motion.h2 className="text-balance text-2xl font-extrabold tracking-tight text-brand-foreground md:text-4xl">
              <SplitWords text="Menos confusión, más confianza" />
            </motion.h2>
            <motion.p variants={rise}>
              Buscar productos de salud puede ser abrumador. Por eso organizamos la información de forma sencilla, usamos un lenguaje cercano y destacamos lo que importa antes de elegir.
            </motion.p>
            <motion.p variants={rise}>
              Unimos tecnología y cuidado para acompañarte, sin reemplazar la orientación de profesionales de la salud.
            </motion.p>
          </div>
          <ClarityDemo reduce={reduce} />
        </motion.section>
        <motion.ul
          aria-label="Nuestros principios"
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={VIEW}
          className="grid gap-3 md:grid-cols-3 md:gap-5"
        >
          {PRINCIPLES.map((p, i) => (
            <PrincipleCard key={p.title} {...p} index={i} />
          ))}
        </motion.ul>

        <Steps reduce={reduce} />

        <CtaPanel reduce={reduce} />
      </div>
    </MotionConfig>
  );
}