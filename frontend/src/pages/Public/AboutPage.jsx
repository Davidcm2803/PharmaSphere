import { Link } from "react-router-dom";
import { ArrowRight, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";
import PageHeader from "../../components/public/PageHeader";

const PRINCIPLES = [
  { icon: ShieldCheck, title: "Confianza primero", text: "Cada producto muestra información clara sobre su uso, disponibilidad y condición de venta." },
  { icon: Stethoscope, title: "Cuidado responsable", text: "Los medicamentos con receta siempre muestran un aviso visible antes de decidir." },
  { icon: HeartPulse, title: "Una experiencia cercana", text: "Cada paso está pensado para que encontrar opciones de bienestar sea simple y sin presión." },
];

export default function AboutPage() {
  const shopLink = (
    <Link
      to="/shop"
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-accent-deep px-5 py-3 text-sm font-semibold text-brand-primary-foreground transition-colors hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring sm:w-auto md:bg-brand-primary"
    >
      Ir a la tienda
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );

  return (
    <>
      <PageHeader
        title={
          <span className="block max-md:max-w-md max-md:text-balance max-md:leading-tight">
            Cuidarte debería sentirse{" "}
            <span className="max-md:text-brand-accent-foreground">claro y cercano</span>
          </span>
        }
        actions={<div className="mt-5 md:hidden">{shopLink}</div>}
        className="max-md:bg-linear-to-b max-md:from-brand-accent max-md:to-brand-background max-md:py-2"
      >
        <span className="max-md:text-brand-foreground/80">
          Una farmacia en línea pensada para tomar mejores decisiones, con información comprensible y bienestar para todos los días.
        </span>
      </PageHeader>

      <div className="mx-auto max-w-[1536px] space-y-6 px-4 py-8 sm:px-6 md:space-y-16 md:py-14 lg:px-8">
        <section className="max-w-3xl space-y-3 text-sm leading-relaxed text-brand-muted-foreground md:space-y-4 md:text-base">
          <h2 className="text-balance text-xl font-extrabold tracking-tight text-brand-foreground md:text-2xl">Menos confusión, más confianza</h2>
          <p>Buscar productos de salud puede ser abrumador. Por eso organizamos la información de forma sencilla, usamos un lenguaje cercano y destacamos lo que importa antes de elegir.</p>
          <p>Unimos tecnología y cuidado para acompañarte, sin reemplazar la orientación de profesionales de la salud.</p>
        </section>

        <ul aria-label="Nuestros principios" className="grid gap-3 md:grid-cols-3 md:gap-4">
          {PRINCIPLES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3 rounded-2xl border border-brand-border bg-brand-card p-4 md:block md:p-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent text-brand-accent-foreground md:size-12">
                <Icon aria-hidden="true" className="size-5 md:size-6" />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold text-brand-foreground md:mt-5">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-brand-muted-foreground md:mt-2">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <section className="hidden items-center justify-between gap-4 rounded-2xl bg-brand-accent p-8 md:flex">
          <p className="text-xl font-bold text-brand-foreground">Explora nuestra selección de productos.</p>
          {shopLink}
        </section>
      </div>
    </>
  );
}
