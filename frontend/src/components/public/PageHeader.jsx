import { useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { GrainGradient } from "@paper-design/shaders-react";
import { cn } from "../../lib/utils";

const EASE = [0.22, 1, 0.36, 1];

const LITE =
  typeof navigator !== "undefined" &&
  ((navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) <= 4);
const SHADER_MAX_PIXELS = LITE ? 300_000 : 650_000;

const PALETTES = {
  emerald: { back: "#04342c", colors: ["#10d9a0", "#22d3ee", "#7ddc3a", "#0b7a5a"] },
  indigo: { back: "#14134d", colors: ["#4f6bff", "#22d3ee", "#c4a3ff", "#2a2ad6"] },
  amber: { back: "#4a1a05", colors: ["#ff7a1a", "#ffc233", "#ff3d3d", "#b8350a"] },
  rose: { back: "#500724", colors: ["#ff3d7f", "#ff9ad0", "#ff9a3d", "#b3124f"] },
};

const PALETTE_KEYS = Object.keys(PALETTES);

function pickPaletteByPath(pathname) {
  let hash = 0;
  for (let i = 0; i < pathname.length; i += 1) {
    hash = (hash * 31 + pathname.charCodeAt(i)) >>> 0;
  }
  return PALETTES[PALETTE_KEYS[hash % PALETTE_KEYS.length]];
}

const CAPSULES = [
  { pos: "right-[8%] top-[16%]", size: "h-4 w-12", rotate: -24, dur: 6 },
  { pos: "right-[22%] bottom-[16%]", size: "h-5 w-16", rotate: 20, dur: 7.5 },
  { pos: "right-[4%] bottom-[24%]", size: "h-3.5 w-9", rotate: 14, dur: 5.5 },
];

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
};

const rise = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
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

export default function PageHeader({ title, children, actions, variant, className }) {
  const reduce = useReducedMotion();
  const { pathname } = useLocation();
  const palette = PALETTES[variant] ?? pickPaletteByPath(pathname);

  return (
    <section className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className={cn(
          "relative isolate mx-auto flex max-w-[1536px] flex-col items-start justify-between gap-6 overflow-hidden rounded-[2rem] p-7 text-white sm:p-10 md:flex-row md:items-center lg:px-14 lg:py-12",
          className,
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ backgroundColor: palette.back }}
        >
          <GrainGradient
            className="absolute inset-0"
            width="100%"
            height="100%"
            colorBack={palette.back}
            colors={palette.colors}
            shape="blob"
            softness={0.85}
            intensity={0.5}
            noise={0.45}
            scale={1.15}
            minPixelRatio={1}
            maxPixelCount={SHADER_MAX_PIXELS}
            speed={reduce ? 0 : LITE ? 0.25 : 0.4}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/15" />
          {CAPSULES.map((c, i) => (
            <motion.span
              key={c.pos}
              className={`absolute hidden rounded-full bg-linear-to-r from-white/40 from-50% to-white/10 to-50% ring-1 ring-white/25 md:block ${c.pos} ${c.size}`}
              style={{ rotate: c.rotate }}
              animate={
                reduce
                  ? undefined
                  : { y: [0, -10, 0], rotate: [c.rotate, c.rotate + 10, c.rotate] }
              }
              transition={{ duration: c.dur, delay: i * 0.5, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
        </div>

        <div className="max-w-2xl">
          <motion.h1
            variants={typeof title === "string" ? undefined : rise}
            className="text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl"
          >
            {typeof title === "string" ? <SplitWords text={title} /> : title}
          </motion.h1>
          {children && (
            <motion.p variants={rise} className="mt-2 max-w-2xl text-base text-white/80 sm:mt-3 sm:text-lg">
              {children}
            </motion.p>
          )}
        </div>

        {actions && (
          <motion.div variants={rise} className="w-full shrink-0 md:w-auto">
            {actions}
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}