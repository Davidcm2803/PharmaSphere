import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { GrainGradient } from "@paper-design/shaders-react";
import {
  ArrowUpRight,
  Bot,
  ChevronLeft,
  ChevronRight,
  Container,
  Database,
  HardDrive,
  Link2,
  Maximize,
  Minimize,
  Monitor,
  Network,
  Pill,
  Plus,
  Search,
  Server,
  ShoppingBag,
  TableProperties,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";

const EASE = [0.22, 1, 0.36, 1];

// equipos modestos: menos pixeles en el shader
const LITE =
  typeof navigator !== "undefined" &&
  ((navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) <= 4);
const SHADER_MAX_PIXELS = LITE ? 350_000 : 800_000;

// paletas profundas para que el texto blanco siempre tenga contraste alto
const PALETTES = [
  { back: "#031b17", colors: ["#0b6e56", "#0e7490", "#064e3b", "#042f2e"] },
  { back: "#0b0d26", colors: ["#312e81", "#0e7490", "#4c1d95", "#1e1b4b"] },
  { back: "#041c24", colors: ["#0f766e", "#0369a1", "#115e59", "#082f49"] },
  { back: "#1a0924", colors: ["#6d28d9", "#9d174d", "#4c1d95", "#2e1065"] },
  { back: "#071824", colors: ["#0284c7", "#0f766e", "#1d4ed8", "#0c4a6e"] },
  { back: "#091915", colors: ["#059669", "#0284c7", "#047857", "#064e3b"] },
  { back: "#080e24", colors: ["#0d9488", "#2563eb", "#1e40af", "#0f172a"] },
];

const HL = "text-emerald-300";
const OUTLINE = "text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.65)]";
const TEXT_SHADOW = "drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]";

const PointerCtx = createContext(null);
const DirCtx = createContext(1);

const pad = (n) => String(n).padStart(2, "0");

/* piezas base */

// capa con parallax de mouse (afuera) y entrada lateral segun direccion (adentro)
function Depth({ z = 0, from = 0, delay = 0, className, style, children }) {
  const pointer = useContext(PointerCtx);
  const dir = useContext(DirCtx);
  const reduce = useReducedMotion();
  const x = useTransform(pointer.x, (v) => v * z);
  const y = useTransform(pointer.y, (v) => v * z * 0.65);
  return (
    <motion.div className={className} style={{ ...style, x, y }}>
      <motion.div
        initial={reduce ? false : { x: dir * from, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.95, ease: EASE, delay }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

// palabras que suben desde una mascara; *palabra* se resalta en esmeralda
function Reveal({ text, className, delay = 0 }) {
  const reduce = useReducedMotion();
  return (
    <span className={className}>
      {text.split(" ").map((raw, i) => {
        const word = raw.replaceAll("*", "");
        return (
          <span key={i} className="mr-[0.24em] inline-block overflow-hidden pb-[0.12em] align-top">
            <motion.span
              className={cn("inline-block", raw.includes("*") && HL)}
              initial={reduce ? false : { y: "115%" }}
              animate={{ y: 0 }}
              transition={{ duration: 0.75, ease: EASE, delay: delay + i * 0.05 }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

function Letters({ text, className, delay = 0 }) {
  const reduce = useReducedMotion();
  return (
    <span className={cn("inline-flex overflow-hidden pb-[0.08em]", className)} aria-label={text}>
      {text.split("").map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="inline-block"
          initial={reduce ? false : { y: "105%" }}
          animate={{ y: 0 }}
          transition={{ duration: 0.85, ease: EASE, delay: delay + i * 0.04 }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

function Kicker({ children, align = "center" }) {
  return (
    <p
      className={cn(
        "mb-4 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.32em] text-emerald-300/95",
        align === "center" ? "justify-center" : "justify-start",
      )}
    >
      <span className="h-px w-8 bg-emerald-300/70" />
      {children}
      {align === "center" && <span className="h-px w-8 bg-emerald-300/70" />}
    </p>
  );
}

function Frame({ children, className }) {
  return (
    <div className="absolute inset-0 overflow-y-auto px-4 pb-24 pt-20 sm:px-10 lg:px-20">
      <div className={cn("mx-auto flex min-h-full w-full flex-col items-center justify-center", className)}>
        {children}
      </div>
    </div>
  );
}

/* fondo y decoracion */

function Background({ idx, reduce }) {
  const p = PALETTES[idx % PALETTES.length];
  return (
    <div aria-hidden="true" className="absolute inset-0 bg-[#030712]">
      <AnimatePresence>
        <motion.div
          key={idx}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { delay: 1.2, duration: 0.01 } }}
          transition={{ duration: 1.1 }}
        >
          <GrainGradient
            className="absolute inset-0"
            width="100%"
            height="100%"
            colorBack={p.back}
            colors={p.colors}
            shape="blob"
            softness={0.9}
            intensity={0.36}
            noise={0.38}
            scale={1.2}
            minPixelRatio={1}
            maxPixelCount={SHADER_MAX_PIXELS}
            speed={reduce ? 0 : LITE ? 0.25 : 0.4}
          />
        </motion.div>
      </AnimatePresence>
      {/* velo oscuro uniforme para garantizar legibilidad en proyector */}
      <div className="absolute inset-0 bg-[#030712]/52" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.55)_100%)]" />
    </div>
  );
}

// formas sutiles en los bordes para dar profundidad sin tapar texto
const DECOR = [
  { kind: "ring", size: 460, x: 6, y: 18, z: 90, from: 700, dashed: true },
  { kind: "ring", size: 280, x: 92, y: 80, z: -80, from: 550 },
  { kind: "capsule", size: 140, x: 91, y: 16, z: 120, from: 850, rot: -26 },
  { kind: "capsule", size: 105, x: 8, y: 84, z: -100, from: 700, rot: 32 },
  { kind: "plus", size: 34, x: 16, y: 12, z: 130, from: 900 },
  { kind: "plus", size: 26, x: 84, y: 88, z: -110, from: 750 },
];

function Shape({ d, k, reduce }) {
  const float = reduce ? undefined : { y: [0, k % 2 ? -12 : 12, 0] };
  const loop = { duration: 6 + k, repeat: Infinity, ease: "easeInOut" };
  if (d.kind === "ring") {
    return (
      <motion.div
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 90 + k * 12, repeat: Infinity, ease: "linear" }}
        style={{ width: d.size, height: d.size }}
        className={cn("rounded-full border border-white/15", d.dashed && "border-dashed")}
      />
    );
  }
  if (d.kind === "capsule") {
    return (
      <motion.div
        animate={float}
        transition={loop}
        style={{ width: d.size, height: d.size * 0.38, rotate: d.rot }}
        className="flex overflow-hidden rounded-full opacity-45 ring-1 ring-white/25"
      >
        <span className="w-1/2 bg-emerald-300/60" />
        <span className="w-1/2 bg-white/10" />
      </motion.div>
    );
  }
  return (
    <motion.div animate={float} transition={loop}>
      <Plus style={{ width: d.size, height: d.size }} strokeWidth={2.5} className="text-white/25" />
    </motion.div>
  );
}

function Decor({ idx }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {DECOR.map((d, k) => (
        <Depth
          key={k}
          z={d.z}
          from={d.from}
          delay={0.1 + k * 0.05}
          className="absolute"
          style={{
            left: `${((d.x + idx * 11) % 92) + 4}%`,
            top: `${((d.y + idx * 7) % 82) + 8}%`,
            marginLeft: -d.size / 2,
            marginTop: -d.size / 2,
          }}
        >
          <Shape d={d} k={k} reduce={reduce} />
        </Depth>
      ))}
    </div>
  );
}

function GiantWord({ text }) {
  const vw = Math.min(24, 120 / (text.length * 0.64));
  return (
    <Depth
      z={-60}
      from={600}
      className="pointer-events-none absolute inset-0 grid place-items-center"
    >
      <span
        aria-hidden="true"
        className="block whitespace-nowrap font-black uppercase leading-none tracking-tighter text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.08)]"
        style={{ fontSize: `min(${vw}vw, 380px)` }}
      >
        {text}
      </span>
    </Depth>
  );
}

/* slides */

function SlideCover() {
  return (
    <Frame className="text-center">
      <Depth z={25} from={110} delay={0.1}>
        <div className="mx-auto mb-7 grid h-20 w-20 place-items-center rounded-3xl bg-emerald-400/15 ring-1 ring-emerald-300/40 backdrop-blur-md">
          <Pill className="h-9 w-9 -rotate-45 text-emerald-300" />
        </div>
      </Depth>
      <Depth z={40} from={220}>
        <h1 className={cn("flex justify-center font-black leading-[0.9] tracking-tighter [font-size:min(14vw,176px)]", TEXT_SHADOW)}>
          <Letters text="Pharma" delay={0.15} />
          <Letters text="Sphere" delay={0.45} className={OUTLINE} />
        </h1>
      </Depth>
      <Depth z={20} from={150} delay={0.55}>
        <p className="mt-6 max-w-2xl text-lg font-medium text-white/90 sm:text-2xl">
          Plataforma de gestión farmacéutica y comercio electrónico orientada a datos.
        </p>
      </Depth>
      <Depth z={12} from={90} delay={0.75} className="mt-10">
        <div className="flex flex-wrap justify-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/90 sm:text-sm">
          {["Administración de Base de Datos", "III Cuatrimestre", "Octubre 2026"].map((t) => (
            <span key={t} className="rounded-full bg-black/40 px-5 py-2 ring-1 ring-white/20 backdrop-blur-md">
              {t}
            </span>
          ))}
        </div>
      </Depth>
    </Frame>
  );
}

const TEAM = [
  { first: "Sebastián", last: "Barboza Marín", z: -20 },
  { first: "Ignacio", last: "Bermúdez Ávila", z: 18 },
  { first: "Liam", last: "Carrillo Rodríguez", z: -18 },
  { first: "David", last: "Castillo Mora", z: 24 },
  { first: "Ashlyn", last: "Córdoba Flores", z: -14 },
];

function TeamItem({ m, index }) {
  return (
    <Depth
      z={m.z}
      from={180 + index * 90}
      delay={0.22 + index * 0.08}
      className="group cursor-default text-center sm:text-left"
    >
      <div className="flex items-center justify-center gap-3 sm:justify-start">
        <span className="font-mono text-xs font-bold tracking-[0.2em] text-emerald-300/90">
          {pad(index + 1)}
        </span>
        <span className="h-px w-8 bg-emerald-300/45 transition-all duration-500 group-hover:w-16 group-hover:bg-emerald-300" />
      </div>
      <p
        className={cn(
          "mt-2 text-2xl font-black leading-none tracking-tight text-white transition-transform duration-300 group-hover:translate-x-1 sm:mt-3 sm:text-4xl",
          TEXT_SHADOW,
        )}
      >
        {m.first}
      </p>
      <p className="mt-1 text-xs font-medium tracking-wide text-white/75 sm:mt-1.5 sm:text-base">
        {m.last}
      </p>
    </Depth>
  );
}

function SlideTeam() {
  return (
    <Frame className="text-center">
      <Depth z={16} from={130}>
        <Kicker>Quiénes somos</Kicker>
      </Depth>
      <Depth z={28} from={190}>
        <h2 className={cn("font-black leading-[1.02] tracking-tight [font-size:clamp(2rem,6.8vw,68px)]", TEXT_SHADOW)}>
          <Reveal text="Grupo *#2*." delay={0.1} />
        </h2>
      </Depth>

      <div className="mt-8 w-full max-w-5xl space-y-6 sm:mt-16 sm:space-y-12">
        <div className="grid grid-cols-1 justify-items-center gap-y-5 sm:grid-cols-3 sm:gap-x-10 sm:gap-y-8">
          {TEAM.slice(0, 3).map((m, i) => (
            <TeamItem key={m.first} m={m} index={i} />
          ))}
        </div>
        <div className="mx-auto grid max-w-2xl grid-cols-1 justify-items-center gap-y-5 sm:grid-cols-2 sm:gap-x-12 sm:gap-y-8">
          {TEAM.slice(3).map((m, i) => (
            <TeamItem key={m.first} m={m} index={i + 3} />
          ))}
        </div>
      </div>
    </Frame>
  );
}

const PILLARS = [
  { icon: Database, t: "Datos centralizados", d: "PostgreSQL como fuente única para inventario, lotes y recetas." },
  { icon: ShoppingBag, t: "E-commerce en tiempo real", d: "Tienda en línea conectada directamente al stock de cada sucursal." },
  { icon: Bot, t: "Asistente IA con RAG", d: "Consultas del negocio en lenguaje natural sobre PostgreSQL y Qdrant." },
];

function SlidePropuesta() {
  return (
    <Frame>
      <div className="grid w-full max-w-5xl items-center gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10">
        <div className="text-left">
          <Depth z={18} from={140}>
            <Kicker align="left">La propuesta</Kicker>
          </Depth>
          <Depth z={32} from={200}>
            <h2 className={cn("font-black leading-[1.03] tracking-tight [font-size:clamp(2rem,7vw,72px)]", TEXT_SHADOW)}>
              <Reveal text="Un solo sistema. Datos *precisos*." delay={0.12} />
            </h2>
          </Depth>
        </div>

        <Depth z={22} from={260} delay={0.2}>
          <div className="divide-y divide-white/15 rounded-2xl bg-black/45 px-4 py-1 ring-1 ring-white/15 backdrop-blur-xl sm:rounded-3xl sm:px-7 sm:py-2">
            {PILLARS.map((p, i) => (
              <motion.div
                key={p.t}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.25 + i * 0.1 }}
                className="flex items-start gap-4 py-4 text-left sm:gap-5 sm:py-6"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/35 sm:h-12 sm:w-12 sm:rounded-2xl">
                  <p.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-base font-extrabold text-white sm:text-xl">{p.t}</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/80 sm:text-base">{p.d}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </Depth>
      </div>
    </Frame>
  );
}

function SlideObjetivo() {
  return (
    <Frame className="text-center">
      <Depth z={18} from={140}>
        <Kicker>Objetivo general</Kicker>
      </Depth>
      <Depth z={28} from={220}>
        <p className={cn("max-w-5xl font-black leading-[1.16] tracking-tight [font-size:clamp(1.5rem,5.2vw,62px)]", TEXT_SHADOW)}>
          <Reveal
            text="Traducir el modelo lógico a un *modelo* *físico* optimizado en PostgreSQL, garantizando *integridad*, *eficiencia* y *consistencia*."
            delay={0.12}
          />
        </p>
      </Depth>
    </Frame>
  );
}

const GOALS = [
  { icon: Search, t: "Analizar la operación, infraestructura de TI y riesgos" },
  { icon: HardDrive, t: "Definir la arquitectura física y almacenamiento de la BD" },
  { icon: TableProperties, t: "Crear las 15 tablas con tipos de datos eficientes" },
  { icon: Link2, t: "Aplicar integridad referencial y reglas (FK, CHECK, UNIQUE)" },
  { icon: Network, t: "Documentar el modelo físico y sus 29 relaciones" },
];

function SlideMetas() {
  return (
    <Frame>
      <div className="w-full max-w-4xl">
        <Depth z={18} from={140}>
          <Kicker>Objetivos específicos</Kicker>
        </Depth>
        <Depth z={24} from={220} delay={0.15} className="mt-4">
          <ol className="divide-y divide-white/15 rounded-3xl bg-black/50 px-6 py-2 ring-1 ring-white/15 backdrop-blur-xl sm:px-9">
            {GOALS.map((g, i) => (
              <motion.li
                key={g.t}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.55, ease: EASE, delay: 0.2 + i * 0.08 }}
                className="flex items-center gap-5 py-4 text-left sm:py-5"
              >
                <span className="font-mono text-2xl font-black tabular-nums text-emerald-300 sm:text-3xl">
                  {pad(i + 1)}
                </span>
                <g.icon className="hidden h-5 w-5 shrink-0 text-white/60 sm:block" />
                <span className="text-base font-semibold leading-snug text-white sm:text-xl">
                  {g.t}
                </span>
              </motion.li>
            ))}
          </ol>
        </Depth>
      </div>
    </Frame>
  );
}

const STACK = [
  { icon: Monitor, t: "Frontend", items: ["React", "Vite", "Tailwind"] },
  { icon: Server, t: "Backend", items: ["FastAPI", "SQLAlchemy", "Alembic"] },
  { icon: Database, t: "Base de datos", items: ["PostgreSQL 16", "Redis"] },
  { icon: Bot, t: "IA y RAG", items: ["Qdrant", "Embeddings e5", "LLM"] },
  { icon: Container, t: "Infraestructura", items: ["Docker", "GitHub Actions"] },
];

function SlideStack() {
  return (
    <Frame>
      <div className="w-full max-w-4xl">
        <Depth z={18} from={140}>
          <Kicker>Tecnologías</Kicker>
        </Depth>
        <Depth z={28} from={200}>
          <h2 className={cn("text-center font-black leading-[1.04] tracking-tight [font-size:min(6.2vw,62px)]", TEXT_SHADOW)}>
            <Reveal text="Stack" delay={0.12} />
          </h2>
        </Depth>

        <Depth z={20} from={220} delay={0.25} className="mt-8">
          <div className="divide-y divide-white/15 rounded-3xl bg-black/50 px-6 py-2 ring-1 ring-white/15 backdrop-blur-xl sm:px-8">
            {STACK.map((s, i) => (
              <motion.div
                key={s.t}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE, delay: 0.3 + i * 0.07 }}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/35">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <span className="text-lg font-extrabold text-white">{s.t}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {s.items.map((it) => (
                    <span
                      key={it}
                      className="rounded-full bg-white/12 px-4 py-1.5 text-sm font-semibold text-white ring-1 ring-white/20"
                    >
                      {it}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </Depth>
      </div>
    </Frame>
  );
}

function SlideDemo() {
  const reduce = useReducedMotion();
  return (
    <Frame className="text-center">
      <Depth z={22} from={180}>
        <div className="relative mx-auto mb-8 grid h-24 w-24 place-items-center">
          {!reduce && (
            <motion.span
              className="absolute inset-0 rounded-full border border-emerald-300/60"
              animate={{ scale: [1, 1.9], opacity: [0.7, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          <span className="grid h-24 w-24 place-items-center rounded-full bg-white text-emerald-900 shadow-2xl">
            <Pill className="h-10 w-10 -rotate-45" />
          </span>
        </div>
      </Depth>
      <Depth z={40} from={240}>
        <h2 className={cn("font-black leading-[0.92] tracking-tighter [font-size:min(13vw,164px)]", TEXT_SHADOW)}>
          <Letters text="Gracias" delay={0.18} />
        </h2>
      </Depth>
      <Depth z={18} from={150} delay={0.65} className="mt-10">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-8 text-sm font-bold text-slate-950 transition-transform hover:scale-105"
          >
            Home
            <ArrowUpRight className="h-4 w-4" />
          </Link>

        </div>
      </Depth>
    </Frame>
  );
}

const SLIDES = [
  { label: "Portada", word: "Pharma", content: <SlideCover /> },
  { label: "Equipo", word: "Equipo", content: <SlideTeam /> },
  { label: "Propuesta", word: "Sistema", content: <SlidePropuesta /> },
  { label: "Objetivo general", word: "Objetivo", content: <SlideObjetivo /> },
  { label: "Objetivos específicos", word: "Metas", content: <SlideMetas /> },
  { label: "Tecnologías", word: "Stack", content: <SlideStack /> },
  { label: "Demo", word: "Demo", content: <SlideDemo /> },
];
const N = SLIDES.length;

/* controles */

const iconBtn =
  "grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-30";

function Controls({ i, full, onGo, onStep, onFull }) {
  return (
    <>
      <div className="absolute inset-x-0 top-0 z-50 flex items-center justify-between p-5 sm:p-7">
        <Link to="/" className="flex items-center gap-2 text-sm font-bold tracking-wide text-white">
          <Pill className="h-5 w-5 -rotate-45 text-emerald-300" />
          PharmaSphere
        </Link>
        <div className="flex gap-2">
          <button type="button" onClick={onFull} aria-label="Pantalla completa" className={iconBtn}>
            {full ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
          <Link to="/" aria-label="Salir de la presentación" className={iconBtn}>
            <X className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-50 flex items-center justify-between gap-3 p-4 sm:gap-4 sm:p-7">
        <p className="shrink-0 text-xs tabular-nums text-white/80 sm:w-48 sm:text-sm">
          <span className="font-bold text-white">{pad(i + 1)}</span> / {pad(N)}
          <span className="ml-3 hidden sm:inline">{SLIDES[i].label}</span>
        </p>
        <div className="flex max-w-md flex-1 items-center gap-1.5">
          {SLIDES.map((s, k) => (
            <button
              key={s.label}
              type="button"
              onClick={() => onGo(k)}
              aria-label={`Ir a ${s.label}`}
              aria-current={k === i}
              className={cn("group h-6 min-w-0 transition-all duration-500", k === i ? "flex-[2.5]" : "flex-1")}
            >
              <span
                className={cn(
                  "block h-1 rounded-full transition-colors",
                  k === i ? "bg-emerald-300" : k < i ? "bg-white/65" : "bg-white/25 group-hover:bg-white/50",
                )}
              />
            </button>
          ))}
        </div>
        <div className="flex shrink-0 justify-end gap-2 sm:w-48">
          <button type="button" onClick={() => onStep(-1)} disabled={i === 0} aria-label="Anterior" className={iconBtn}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => onStep(1)} disabled={i === N - 1} aria-label="Siguiente" className={iconBtn}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}

/* escenario */

const readHash = () => {
  const n = parseInt(window.location.hash.replace("#", ""), 10);
  return Number.isInteger(n) ? Math.min(Math.max(n - 1, 0), N - 1) : 0;
};

export default function PptPage() {
  const reduce = useReducedMotion();
  const [state, setState] = useState(() => ({ i: readHash(), dir: 1 }));
  const [full, setFull] = useState(false);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 16, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 60, damping: 16, mass: 0.6 });
  const pointer = useMemo(() => ({ x: sx, y: sy }), [sx, sy]);

  const wheelLock = useRef(0);
  const touchX = useRef(null);

  const go = useCallback((to) => {
    setState((s) => {
      const t = Math.min(N - 1, Math.max(0, to));
      return t === s.i ? s : { i: t, dir: t > s.i ? 1 : -1 };
    });
  }, []);

  const step = useCallback((d) => {
    setState((s) => {
      const t = Math.min(N - 1, Math.max(0, s.i + d));
      return t === s.i ? s : { i: t, dir: d > 0 ? 1 : -1 };
    });
  }, []);

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", `#${state.i + 1}`);
  }, [state.i]);

  useEffect(() => {
    document.title = "PharmaSphere · Presentación";
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        step(1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault();
        step(-1);
      } else if (e.key === "Home") go(0);
      else if (e.key === "End") go(N - 1);
      else if (e.key.toLowerCase() === "f") toggleFull();
    };
    const onFs = () => setFull(Boolean(document.fullscreenElement));
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [go, step, toggleFull]);

  const onPointerMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    mx.set(e.clientX / window.innerWidth - 0.5);
    my.set(e.clientY / window.innerHeight - 0.5);
  };

  const onWheel = (e) => {
    const now = performance.now();
    if (now - wheelLock.current < 900 || Math.abs(e.deltaY) < 24) return;
    wheelLock.current = now;
    step(e.deltaY > 0 ? 1 : -1);
  };

  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  };

  const slide = SLIDES[state.i];

  return (
    <PointerCtx.Provider value={pointer}>
      <main
        className="fixed inset-0 select-none overflow-hidden bg-[#030712] text-white"
        aria-roledescription="presentación"
        aria-label="PharmaSphere"
        onPointerMove={onPointerMove}
        onWheel={onWheel}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        <Background idx={state.i} reduce={reduce} />

        <AnimatePresence>
          <motion.section
            key={state.i}
            className="absolute inset-0"
            exit={{ opacity: 0, transition: { duration: 0.45 } }}
          >
            <DirCtx.Provider value={state.dir}>
              <Decor idx={state.i} />
              <GiantWord text={slide.word} />
              {slide.content}
            </DirCtx.Provider>
          </motion.section>
        </AnimatePresence>

        <Controls i={state.i} full={full} onGo={go} onStep={step} onFull={toggleFull} />
      </main>
    </PointerCtx.Provider>
  );
}
