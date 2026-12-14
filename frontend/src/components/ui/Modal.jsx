import { useEffect, useId, useRef } from "react";
import Button from "./Button";

function ScrollableModal({ open, onClose, title, children, footer }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    const root = document.documentElement;
    const body = document.body;
    const rootOverflow = root.style.overflow;
    const bodyOverflow = body.style.overflow;

    dialog.showModal();
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";

    return () => {
      dialog.close();
      root.style.overflow = rootOverflow;
      body.style.overflow = bodyOverflow;
    };
  }, [open]);

  function close() {
    dialogRef.current.close();
    onClose();
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-3xl max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl border border-brand-border bg-brand-card p-0 text-brand-foreground shadow-xl backdrop:bg-black/50 open:flex"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <header className="shrink-0 border-b border-brand-border px-5 py-4 sm:px-6">
        <h2 id={titleId} className="text-lg font-semibold sm:text-xl">{title}</h2>
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        {children}
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-brand-border px-5 py-4 sm:px-6">
        {footer}
        <Button type="button" onClick={close} autoFocus>Cerrar</Button>
      </footer>
    </dialog>
  );
}

function BasicModal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg rounded-xl border border-brand-border bg-brand-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-brand-foreground">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg px-2 py-1 text-brand-muted-foreground transition hover:bg-brand-muted"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function Modal({ scrollable = false, footer, ...props }) {
  return scrollable
    ? <ScrollableModal {...props} footer={footer} />
    : <BasicModal {...props} />;
}
