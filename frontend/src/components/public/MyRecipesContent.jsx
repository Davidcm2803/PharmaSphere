import { useRef, useState } from "react";
import * as Select from "@radix-ui/react-select";
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, ExternalLink, Stethoscope, Upload } from "lucide-react";
import { assetUrl } from "../../config/api";
import useDebouncedValue from "../../hooks/useDebouncedValue";
import { useMyRecipes, useRxProducts, useUploadRecipe } from "../../hooks/useRecipes";
import { openMyRecipeFile } from "../../services/recipeService";
import { formatDate } from "../../lib/query";
import Alert from "../ui/Alert";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Modal from "../ui/Modal";
import Spinner from "../ui/Spinner";

const STATUSES = {
  pendiente: { label: "En revisión", filter: "En revisión", variant: "warning" },
  vigente: { label: "Vigente", filter: "Vigentes", variant: "success" },
  usada: { label: "Usada", filter: "Usadas", variant: "neutral" },
  vencida: { label: "Vencida", filter: "Vencidas", variant: "danger" },
  rechazada: { label: "Rechazada", filter: "Rechazadas", variant: "danger" },
};

const FILTERS = [
  ["todas", "Todas"],
  ...Object.entries(STATUSES).map(([value, status]) => [value, status.filter]),
];
const PAGE_SIZE = 10;

function RecipeStatusFilter({ value, onChange }) {
  return (
    <Select.Root value={value || "todas"} onValueChange={(next) => onChange(next === "todas" ? "" : next)}>
      <Select.Trigger
        type="button"
        aria-label="Filtrar por estado"
        className="group flex h-11 w-full min-w-0 items-center justify-between gap-1 rounded-lg border border-brand-input bg-brand-card px-2 text-sm text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ring sm:gap-2 sm:px-3"
      >
        <Select.Value />
        <Select.Icon asChild>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-brand-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          className="z-[60] max-h-[var(--radix-select-content-available-height)] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-brand-border bg-brand-card shadow-lg"
        >
          <Select.Viewport className="p-1">
            {FILTERS.map(([option, label]) => (
              <Select.Item
                key={option}
                value={option}
                className="flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm text-brand-foreground outline-none data-[highlighted]:bg-brand-muted data-[state=checked]:font-semibold data-[state=checked]:text-brand-accent-foreground"
              >
                <Select.ItemText>{label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check aria-hidden="true" className="size-4 shrink-0" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

function RecipeCard({ recipe, onOpen }) {
  const status = STATUSES[recipe.estado];
  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-brand-border bg-brand-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-brand-muted-foreground">Receta #{recipe.id_receta}</p>
          <h3 className="mt-1 break-words text-lg font-semibold text-brand-foreground">
            {recipe.producto_nombre}
          </h3>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <dl className="my-4 flex-1 space-y-2 text-sm text-brand-muted-foreground">
        <div className="flex items-start gap-2">
          <CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <dt className="shrink-0">Emisión</dt>
          <dd className="font-medium text-brand-foreground">
            <time dateTime={recipe.fecha}>{formatDate(recipe.fecha)}</time>
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <dt className="shrink-0">Vigencia</dt>
          <dd className="font-medium text-brand-foreground">
            {recipe.vigencia_hasta
              ? <time dateTime={recipe.vigencia_hasta}>{formatDate(recipe.vigencia_hasta)}</time>
              : "Sin fecha registrada"}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <Stethoscope aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <dt className="shrink-0">Profesional</dt>
          <dd className="min-w-0 break-words font-medium text-brand-foreground">
            {recipe.medico || "No registrado"}
          </dd>
        </div>
      </dl>

      {recipe.estado === "rechazada" && recipe.motivo_rechazo && (
        <p className="mb-4 rounded-lg bg-brand-danger-soft px-3 py-2 text-sm text-brand-danger">
          Motivo: {recipe.motivo_rechazo}
        </p>
      )}
      {recipe.estado === "pendiente" && (
        <p className="mb-4 text-sm text-brand-muted-foreground">
          Un farmacéutico la revisará pronto. Aquí verás el resultado.
        </p>
      )}

      <Button
        type="button"
        className="w-full"
        aria-haspopup="dialog"
        aria-label={`Ver detalle de receta #${recipe.id_receta}`}
        onClick={(event) => onOpen(recipe, event.currentTarget)}
      >
        Ver detalles
      </Button>
    </li>
  );
}

function OpenFileButton({ id }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function open() {
    setBusy(true);
    setError("");
    try {
      await openMyRecipeFile(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && <span role="alert" className="text-sm text-brand-danger">{error}</span>}
      <Button type="button" variant="outline" loading={busy} onClick={open}>
        Ver archivo
        <ExternalLink aria-hidden="true" className="h-4 w-4" />
      </Button>
    </>
  );
}

function RecipeDetails({ recipe, onClose }) {
  const file = recipe.archivo_url;
  const fileUrl = /^(https?:\/\/|\/static\/)/.test(file ?? "") ? assetUrl(file) : null;
  const status = STATUSES[recipe.estado];
  const fields = [
    ["Profesional tratante", recipe.medico || "No registrado"],
    ["Fecha de emisión", formatDate(recipe.fecha)],
    ["Vigencia hasta", recipe.vigencia_hasta ? formatDate(recipe.vigencia_hasta) : "Sin fecha registrada"],
  ];

  return (
    <Modal
      open
      scrollable
      onClose={onClose}
      title="Detalle de receta"
      footer={recipe.tiene_archivo ? <OpenFileButton id={recipe.id_receta} /> : fileUrl && (
        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary-dark underline">
          Ver adjunto (nueva pestaña)
          <ExternalLink aria-hidden="true" className="h-4 w-4" />
        </a>
      )}
    >
      <p className="mb-4 text-sm text-brand-muted-foreground">Receta #{recipe.id_receta}</p>
      <dl className="grid gap-4 text-sm sm:grid-cols-3">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-brand-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words font-medium text-brand-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      {recipe.estado === "rechazada" && recipe.motivo_rechazo && (
        <div className="mt-6">
          <Alert type="error">Motivo del rechazo: {recipe.motivo_rechazo}</Alert>
        </div>
      )}
      <section className="mt-6">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand-muted-foreground">
          Medicamento
        </h3>
        <div className="rounded-xl border border-brand-border bg-brand-muted/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="min-w-0 break-words text-lg font-semibold text-brand-foreground">{recipe.producto_nombre}</h4>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <dl className="mt-4 text-sm">
            <dt className="text-brand-muted-foreground">Cantidad autorizada</dt>
            <dd className="mt-1 font-medium text-brand-foreground">{recipe.cantidad}</dd>
          </dl>
        </div>
      </section>
    </Modal>
  );
}

const MAX_FILE_MB = 5;
const FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const FIELD_CLASS =
  "h-11 w-full rounded-lg border border-brand-input bg-brand-card px-3 text-sm text-brand-foreground outline-none transition focus:ring-2 focus:ring-brand-ring";

function UploadRecipeForm({ onUploaded }) {
  const { data: rx } = useRxProducts();
  const { run, submitting, error } = useUploadRecipe();
  const [producto, setProducto] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [archivo, setArchivo] = useState(null);
  const [fileError, setFileError] = useState("");
  const [done, setDone] = useState(false);
  const fileInput = useRef(null);
  const productos = Array.isArray(rx) ? rx : rx?.items ?? [];

  function pickFile(event) {
    const file = event.target.files?.[0] ?? null;
    setDone(false);
    setFileError("");
    setArchivo(null);
    if (!file) return;
    if (!FILE_TYPES.includes(file.type)) {
      setFileError("Solo se aceptan archivos JPG, PNG o PDF.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setFileError(`El archivo supera el máximo de ${MAX_FILE_MB} MB.`);
      event.target.value = "";
      return;
    }
    setArchivo(file);
  }

  async function submit(event) {
    event.preventDefault();
    setDone(false);
    const result = await run({ id_producto: Number(producto), cantidad: Number(cantidad), archivo });
    if (!result) return;
    setDone(true);
    setProducto("");
    setCantidad(1);
    setArchivo(null);
    if (fileInput.current) fileInput.current.value = "";
    onUploaded();
  }

  return (
    <form
      aria-label="Subir receta"
      onSubmit={submit}
      className="rounded-xl border border-brand-border bg-brand-card p-5"
    >
      <div className="flex items-center gap-2">
        <Upload aria-hidden="true" className="h-5 w-5 text-brand-primary" />
        <h2 className="text-lg font-semibold text-brand-foreground">Subir una receta</h2>
      </div>
      <p className="mt-1 text-sm text-brand-muted-foreground">
        Foto o PDF (JPG, PNG o PDF, máximo {MAX_FILE_MB} MB). Un farmacéutico la revisará
        antes de que puedas comprar el medicamento.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,2fr)_8rem]">
        <div className="flex flex-col gap-1">
          <label htmlFor="receta-producto" className="text-sm font-medium text-brand-foreground">
            Medicamento
          </label>
          <select
            id="receta-producto"
            required
            value={producto}
            onChange={(event) => setProducto(event.target.value)}
            className={FIELD_CLASS}
          >
            <option value="">Selecciona un medicamento</option>
            {productos.map((p) => (
              <option key={p.id_producto} value={p.id_producto}>{p.nombre}</option>
            ))}
          </select>
        </div>
        <Input
          id="receta-cantidad"
          label="Cantidad"
          type="number"
          min={1}
          max={10000}
          required
          value={cantidad}
          onChange={(event) => setCantidad(event.target.value)}
        />
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label htmlFor="receta-archivo" className="text-sm font-medium text-brand-foreground">
            Archivo de la receta
          </label>
          <input
            id="receta-archivo"
            ref={fileInput}
            type="file"
            required
            accept="image/jpeg,image/png,application/pdf"
            onChange={pickFile}
            className="text-sm text-brand-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-brand-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-foreground"
          />
          {fileError && <span className="text-xs text-brand-danger">{fileError}</span>}
        </div>
      </div>

      {error && <div className="mt-4"><Alert type="error">{error.message}</Alert></div>}
      {done && <div className="mt-4"><Alert type="success">Receta enviada. Quedó en revisión.</Alert></div>}

      <Button type="submit" className="mt-4" loading={submitting} disabled={!archivo || !producto}>
        Enviar receta
      </Button>
    </form>
  );
}

export default function MyRecipesContent() {
  const [estado, setEstado] = useState("");
  const [search, setSearch] = useState("");
  const [submittedTerm, setSubmittedTerm] = useState(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const detailTrigger = useRef(null);
  const term = search.trim();
  const debouncedTerm = useDebouncedValue(term);
  const query = !term || term === submittedTerm ? term : debouncedTerm;
  const { data, loading, error, refetch } = useMyRecipes(
    { estado, q: query, page, page_size: PAGE_SIZE },
  );

  const recipes = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 0;

  function openDetails(recipe, trigger) {
    detailTrigger.current = trigger;
    setSelected(recipe);
  }

  function closeDetails() {
    setSelected(null);
    detailTrigger.current?.focus({ preventScroll: true });
  }

  return (
    <section aria-label="Historial de recetas" className="space-y-5">
      <p className="text-brand-muted-foreground">Sube tu receta, revisa su estado y consulta su vigencia.</p>

      <UploadRecipeForm onUploaded={() => { setEstado(""); setPage(1); refetch(); }} />

      <form
        role="search"
        aria-label="Buscar recetas"
        className="grid grid-cols-[minmax(0,1fr)_5.75rem_auto] items-stretch gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,auto)_auto] sm:gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmittedTerm(term);
          setPage(1);
        }}
      >
        <Input
          type="search"
          className="h-11 min-w-0 w-full max-sm:px-2"
          aria-label="Medicamento o profesional"
          placeholder="Buscar receta"
          value={search}
          maxLength={150}
          onChange={(event) => {
            setSearch(event.target.value);
            setSubmittedTerm(null);
            setPage(1);
          }}
        />
        <RecipeStatusFilter
          value={estado}
          onChange={(value) => {
            setEstado(value);
            setPage(1);
          }}
        />
        <Button type="submit" className="h-11 whitespace-nowrap max-sm:px-2.5">Buscar</Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-brand-foreground">Historial de recetas</h2>
        {data && (
          <p aria-live="polite" className="text-sm text-brand-muted-foreground">
            {total} {total === 1 ? "receta" : "recetas"}
          </p>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-brand-muted-foreground">
          <Spinner size="sm" />
          <span>Cargando tus recetas…</span>
        </div>
      )}
      {error && (
        <Alert type="error">
          <p>No pudimos cargar tus recetas. {error}</p>
          <Button type="button" variant="outline" className="mt-3" onClick={refetch}>Reintentar</Button>
        </Alert>
      )}

      {data && (
        <>
          {recipes.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {recipes.map((recipe) => (
                <RecipeCard key={recipe.id_receta} recipe={recipe} onOpen={openDetails} />
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-brand-border bg-brand-card p-8 text-center">
              <ClipboardList aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-brand-primary" />
              <p className="font-semibold text-brand-foreground">
                {page > 1 ? "No hay recetas en esta página." : estado || query
                  ? "No hay recetas que coincidan con los filtros."
                  : "Todavía no tienes recetas registradas."}
              </p>
            </div>
          )}

          {(page > 1 || pages > 1) && (
            <nav aria-label="Páginas de recetas" className="flex flex-wrap items-center justify-end gap-2">
              <Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage(Math.max(1, Math.min(page - 1, pages)))}>
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                Anterior
              </Button>
              <span className="px-2 text-sm text-brand-muted-foreground">
                {page <= pages ? `Página ${page} de ${pages}` : `Página ${page}`}
              </span>
              <Button type="button" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                Siguiente
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </Button>
            </nav>
          )}
        </>
      )}
      {selected && <RecipeDetails recipe={selected} onClose={closeDetails} />}
    </section>
  );
}
