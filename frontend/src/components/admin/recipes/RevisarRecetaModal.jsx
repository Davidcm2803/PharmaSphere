import { useState } from "react";
import { ExternalLink } from "lucide-react";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import Input from "../../ui/Input";
import Modal from "../../ui/Modal";
import { useApproveRecipe, useRejectRecipe } from "../../../hooks/useRecipes";
import { openRecipeFile } from "../../../services/recipeService";
import { formatDate, todayISO } from "../../../lib/query";

// Revisión de una receta "pendiente": ver el archivo y aprobarla o rechazarla con motivo
export default function RevisarRecetaModal({ recipe, onClose, onReviewed }) {
  const approve = useApproveRecipe();
  const reject = useRejectRecipe();
  const [medico, setMedico] = useState(recipe.medico ?? "");
  const [vigencia, setVigencia] = useState("");
  const [motivo, setMotivo] = useState("");
  const [motivoError, setMotivoError] = useState("");
  const [fileError, setFileError] = useState("");
  const busy = approve.submitting || reject.submitting;
  const error = approve.error?.message ?? reject.error?.message;

  async function onApprove() {
    setMotivoError("");
    const saved = await approve.run({
      id: recipe.id_receta,
      body: { medico: medico.trim() || null, vigencia_hasta: vigencia || null },
    });
    if (saved) onReviewed(saved, "aprobada");
  }

  async function onReject() {
    const text = motivo.trim();
    if (text.length < 3) {
      setMotivoError("Escribe el motivo del rechazo (mínimo 3 caracteres)");
      return;
    }
    setMotivoError("");
    const saved = await reject.run({ id: recipe.id_receta, motivo: text });
    if (saved) onReviewed(saved, "rechazada");
  }

  async function openFile() {
    setFileError("");
    try {
      await openRecipeFile(recipe.id_receta);
    } catch (err) {
      setFileError(err.message);
    }
  }

  const info = [
    ["Cliente", `${recipe.cliente_nombre}${recipe.cliente_cedula ? ` · ${recipe.cliente_cedula}` : ""}`],
    ["Medicamento", recipe.producto_nombre],
    ["Cantidad solicitada", recipe.cantidad],
    ["Subida el", formatDate(recipe.fecha)],
  ];

  return (
    <Modal open onClose={onClose} title={`Revisar receta #${recipe.id_receta}`}>
      <div className="flex flex-col gap-4">
        {error && <Alert type="error">{error}</Alert>}

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {info.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-brand-muted-foreground">{label}</dt>
              <dd className="mt-0.5 break-words font-medium text-brand-foreground">{value}</dd>
            </div>
          ))}
        </dl>

        {recipe.tiene_archivo ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" onClick={openFile}>
              Ver archivo
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </Button>
            {fileError && <span role="alert" className="text-sm text-brand-danger">{fileError}</span>}
          </div>
        ) : (
          <Alert type="warning">Esta receta no tiene archivo adjunto.</Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="rev-medico"
            label="Médico"
            placeholder="Dr. Nombre Apellido"
            maxLength={150}
            value={medico}
            onChange={(e) => setMedico(e.target.value)}
          />
          <Input
            id="rev-vigencia"
            label="Vigente hasta"
            type="date"
            min={todayISO()}
            value={vigencia}
            onChange={(e) => setVigencia(e.target.value)}
          />
        </div>
        <p className="-mt-2 text-xs text-brand-muted-foreground">
          Si no eliges fecha, la receta aprobada vale 30 días.
        </p>

        <div className="flex flex-col gap-1">
          <label htmlFor="rev-motivo" className="text-sm font-medium text-brand-foreground">
            Motivo (solo para rechazar)
          </label>
          <textarea
            id="rev-motivo"
            rows={2}
            maxLength={300}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            aria-invalid={motivoError ? "true" : undefined}
            className={`rounded-lg border bg-brand-card px-3 py-2 text-sm text-brand-foreground outline-none transition focus:ring-2 focus:ring-brand-ring ${
              motivoError ? "border-brand-danger" : "border-brand-input"
            }`}
          />
          {motivoError && <span className="text-xs text-brand-danger">{motivoError}</span>}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" loading={reject.submitting} disabled={busy} onClick={onReject}>
            Rechazar
          </Button>
          <Button type="button" loading={approve.submitting} disabled={busy} onClick={onApprove}>
            Aprobar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
