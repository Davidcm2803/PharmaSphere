import { useState } from "react";
import { Check, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import { ENDPOINTS, apiFetch } from "../../../config/api";
import Notice from "../ui/Notice";

// modal CRUD de categorias (solo admin)
export default function CategoryManagerModal({
  categories = [],
  onClose,
  onAddLocal,
  onRenamed,
  onDeleted,
}) {
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleAdd = (e) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    if (clean.length > 100) {
      setError("Máximo 100 caracteres");
      return;
    }
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setError("Esa categoría ya existe");
      return;
    }
    setError(null);
    onAddLocal(clean);
    setNewName("");
  };

  const handleRename = async (anterior) => {
    const nueva = editValue.trim();
    if (!nueva) return;
    if (nueva.length > 100) {
      setError("Máximo 100 caracteres");
      return;
    }
    if (nueva === anterior) {
      setEditing(null);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiFetch(ENDPOINTS.CATEGORIES, {
        method: "PUT",
        body: { anterior, nueva },
      });
      await onRenamed(anterior, nueva);
      setEditing(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (nombre) => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`${ENDPOINTS.CATEGORIES}?nombre=${encodeURIComponent(nombre)}`, {
        method: "DELETE",
      });
      await onDeleted(nombre);
      setConfirmDelete(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gestionar categorías"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-brand-border bg-brand-card shadow-2xl">
        <header className="flex items-center justify-between border-b border-brand-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-accent text-brand-primary">
              <Tags className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-brand-foreground">Gestionar categorías</h2>
              <p className="text-xs text-brand-muted-foreground">Agrega, renombra o elimina categorías del catálogo.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted-foreground hover:bg-brand-muted hover:text-brand-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <Notice type="error" onClose={() => setError(null)}>
              {error}
            </Notice>
          )}

          <form onSubmit={handleAdd} className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nueva categoría (ej. Dermatología)"
              maxLength={100}
              disabled={busy}
              className="h-10 flex-1 rounded-lg border border-brand-border bg-brand-background px-3 text-sm text-brand-foreground placeholder:text-brand-muted-foreground focus:border-brand-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !newName.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-primary px-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Agregar
            </button>
          </form>

          {categories.length === 0 ? (
            <p className="py-6 text-center text-sm text-brand-muted-foreground">
              Aún no hay categorías registradas.
            </p>
          ) : (
            <ul className="divide-y divide-brand-border rounded-xl border border-brand-border">
              {categories.map((cat) => {
                const isEditing = editing === cat;
                const isConfirming = confirmDelete === cat;
                return (
                  <li key={cat} className="flex items-center gap-2 px-3.5 py-2.5">
                    {isEditing ? (
                      <>
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          maxLength={100}
                          autoFocus
                          disabled={busy}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleRename(cat);
                            } else if (e.key === "Escape") {
                              setEditing(null);
                            }
                          }}
                          className="h-8 flex-1 rounded-md border border-brand-primary bg-brand-background px-2.5 text-sm text-brand-foreground focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRename(cat)}
                          disabled={busy || !editValue.trim()}
                          aria-label="Guardar nombre"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-primary hover:bg-brand-accent disabled:opacity-40"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          disabled={busy}
                          aria-label="Cancelar edición"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted-foreground hover:bg-brand-muted"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    ) : isConfirming ? (
                      <>
                        <span className="flex-1 truncate text-xs font-medium text-brand-danger">
                          ¿Quitar “{cat}” del catálogo?
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          disabled={busy}
                          className="rounded-md bg-brand-danger px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
                        >
                          Eliminar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          disabled={busy}
                          className="rounded-md border border-brand-border px-2.5 py-1 text-xs font-medium text-brand-foreground hover:bg-brand-muted"
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 truncate text-sm font-medium text-brand-foreground">
                          {cat}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelete(null);
                            setEditing(cat);
                            setEditValue(cat);
                          }}
                          disabled={busy}
                          aria-label={`Editar ${cat}`}
                          title="Renombrar"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted-foreground hover:bg-brand-muted hover:text-brand-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(null);
                            setConfirmDelete(cat);
                          }}
                          disabled={busy}
                          aria-label={`Eliminar ${cat}`}
                          title="Eliminar"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted-foreground hover:bg-brand-muted hover:text-brand-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
