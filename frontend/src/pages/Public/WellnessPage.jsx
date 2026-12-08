import { useId, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronDown,
  Droplets,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Sprout,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import PageHeader from "../../components/public/PageHeader";

const EASE = [0.22, 1, 0.36, 1];


const GUIDES = [
  {
    icon: CalendarCheck,
    title: "Cómo construir una rutina simple de suplementos",
    meta: "Rutina diaria · 4 min",
    text: "Empieza con hábitos sostenibles y evita llenar tu día de pasos difíciles de mantener.",
    tips: [
      "Elige un horario que ya forme parte de tu rutina.",
      "Toma solo los suplementos indicados para ti.",
      "Consulta a un profesional si usas medicamentos.",
    ],
  },
  {
    icon: Sprout,
    title: "Probióticos y prebióticos: la diferencia",
    meta: "Salud digestiva · 5 min",
    text: "Suelen mencionarse juntos, pero cumplen funciones distintas dentro de una alimentación equilibrada.",
    tips: [
      "Los probióticos aportan microorganismos beneficiosos.",
      "Los prebióticos alimentan la microbiota.",
      "La variedad de alimentos también cuenta.",
    ],
  },
  {
    icon: Droplets,
    title: "Hidratación, sueño y recuperación",
    meta: "Consejo farmacéutico · 3 min",
    text: "Tres pilares sencillos que, juntos, cambian cómo te sientes durante el día.",
    tips: [
      "Reparte el consumo de agua durante el día.",
      "Mantén horarios de sueño consistentes.",
      "Date días de recuperación tras actividad intensa.",
    ],
  },
];

const STORE_HIGHLIGHTS = [
  { icon: Sparkles, label: "Vitaminas y suplementos" },
  { icon: HeartHandshake, label: "Cuidado personal diario" },
  { icon: ShieldCheck, label: "Asesoría farmacéutica" },
];

const list = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const bannerStagger = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: EASE,
      staggerChildren: 0.08,
      delayChildren: 0.15,
    },
  },
};

const bannerItem = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

const CAPSULES = [
  { pos: "right-6 top-1/2 -translate-y-1/2", size: "h-5 w-14", rotate: -26, dur: 6.2 },
  { pos: "left-8 bottom-20", size: "h-4 w-11", rotate: 24, dur: 7.4 },
  { pos: "right-12 bottom-24", size: "h-3.5 w-9", rotate: -14, dur: 5.4 },
];

function GuideCard({ guide, open, onToggle, buttonId, panelId, reduce }) {
  const Icon = guide.icon;
  const duration = reduce ? 0 : 0.4;

  const panel = {
    closed: { height: 0, opacity: 0, transition: { duration: reduce ? 0 : 0.3, ease: EASE } },
    open: {
      height: "auto",
      opacity: 1,
      transition: { duration, ease: EASE, staggerChildren: 0.07, delayChildren: 0.12 },
    },
  };
  const tip = {
    closed: { opacity: 0, x: -10 },
    open: { opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE } },
  };

  return (
    <motion.li
      variants={rise}
      whileHover={reduce || open ? undefined : { y: -2 }}
      className={`relative overflow-hidden rounded-2xl border bg-brand-card transition-colors ${
        open ? "border-brand-primary/40" : "border-brand-border"
      }`}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ scaleY: open ? 1 : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
        className="absolute inset-y-4 left-0 w-1 origin-top rounded-r-full bg-brand-primary"
      />

      <h2>
        <button
          type="button"
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-ring"
        >
          <span className="flex min-w-0 items-center gap-4">
            <motion.span
              aria-hidden="true"
              animate={open && !reduce ? { rotate: [0, -12, 12, 0], scale: [1, 1.12, 1] } : { rotate: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
              className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors duration-300 ${
                open
                  ? "bg-brand-primary text-brand-primary-foreground"
                  : "bg-brand-accent text-brand-accent-foreground"
              }`}
            >
              <Icon className="size-5" />
            </motion.span>
            <span className="min-w-0">
              <span className="block text-xs text-brand-muted-foreground">{guide.meta}</span>
              <span className="font-bold text-brand-foreground">{guide.title}</span>
            </span>
          </span>
          <motion.span
            aria-hidden="true"
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
            className="shrink-0 text-brand-primary"
          >
            <ChevronDown className="h-5 w-5" />
          </motion.span>
        </button>
      </h2>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            variants={panel}
            initial="closed"
            animate="open"
            exit="closed"
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 sm:pl-[5.25rem]">
              <p className="max-w-2xl text-brand-muted-foreground">{guide.text}</p>
              <ul className="mt-4 space-y-2">
                {guide.tips.map((t) => (
                  <motion.li key={t} variants={tip} className="flex items-start gap-2.5 text-sm text-brand-foreground">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-primary/15 text-brand-primary">
                      <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                    </span>
                    {t}
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function WellnessPage() {
  const reduce = useReducedMotion();
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader title="Wellness hub">
        Consejos claros y prácticos para tomar mejores decisiones sobre tu bienestar.
      </PageHeader>

      <div className="mx-auto grid max-w-[1536px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10 lg:px-8 lg:py-12">
        <motion.ul variants={list} initial="hidden" animate="show" className="space-y-3">
          {GUIDES.map((guide, i) => (
            <GuideCard
              key={guide.title}
              guide={guide}
              open={openIndex === i}
              onToggle={() => setOpenIndex(openIndex === i ? null : i)}
              buttonId={`${baseId}-btn-${i}`}
              panelId={`${baseId}-panel-${i}`}
              reduce={reduce}
            />
          ))}
        </motion.ul>

        <motion.aside
          variants={bannerStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
          whileHover={reduce ? undefined : { y: -3 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="relative isolate flex h-full flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-brand-primary/15 bg-linear-to-br from-brand-accent via-brand-accent to-brand-muted p-6 shadow-xs lg:p-7"
        >
          <motion.div
            aria-hidden="true"
            animate={
              reduce
                ? undefined
                : { scale: [1, 1.18, 1], opacity: [0.35, 0.6, 0.35] }
            }
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-12 -top-12 -z-10 size-48 rounded-full bg-brand-primary/15 blur-2xl"
          />

          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            {CAPSULES.map((c, i) => (
              <motion.span
                key={c.pos}
                className={`absolute rounded-full bg-linear-to-r from-brand-primary/35 from-50% to-brand-card to-50% ring-1 ring-brand-primary/25 ${c.pos} ${c.size}`}
                style={{ rotate: c.rotate }}
                animate={
                  reduce
                    ? undefined
                    : {
                        y: [0, -10, 0],
                        x: [0, i % 2 === 0 ? 4 : -4, 0],
                        rotate: [c.rotate, c.rotate + 12, c.rotate],
                      }
                }
                transition={{ duration: c.dur, delay: i * 0.6, repeat: Infinity, ease: "easeInOut" }}
              />
            ))}
          </div>

          <div className="space-y-4">
            <motion.div variants={bannerItem} className="space-y-1.5">
              <h2 className="text-xl leading-snug font-bold text-brand-foreground">
                Encuentra productos para tu bienestar diario
              </h2>
              <p className="text-sm leading-relaxed text-brand-muted-foreground">
                Vitaminas, cuidado personal y soluciones respaldadas para acompañar tu rutina.
              </p>
            </motion.div>
            <motion.ul variants={bannerItem} className="space-y-2.5 pt-2">
              {STORE_HIGHLIGHTS.map(({ icon: ItemIcon, label }) => (
                <motion.li
                  key={label}
                  whileHover={reduce ? undefined : { x: 4 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="flex items-center gap-3 rounded-xl border border-brand-border/60 bg-brand-card/70 px-3.5 py-2.5 text-sm font-medium text-brand-foreground backdrop-blur-xs"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-primary/15 text-brand-primary">
                    <ItemIcon className="size-4" />
                  </span>
                  {label}
                </motion.li>
              ))}
            </motion.ul>
          </div>
          <motion.div
            variants={bannerItem}
            whileHover={reduce ? undefined : { y: -2 }}
            whileTap={{ scale: 0.97 }}
            className="w-full pt-2"
          >
            <Link
              to="/shop"
              className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-brand-primary px-5 py-3.5 text-sm font-semibold text-brand-primary-foreground shadow-sm transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring"
            >
              {!reduce && (
                <motion.span
                  aria-hidden="true"
                  initial={{ x: "-120%" }}
                  animate={{ x: "220%" }}
                  transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3.5, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/25 to-transparent"
                />
              )}
              <span className="relative">Visitar la tienda</span>
              <ArrowRight
                aria-hidden="true"
                className="relative size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
              />
            </Link>
          </motion.div>
        </motion.aside>
      </div>
    </MotionConfig>
  );
}