-- Auditoria dentro de la misma BD para Neon / Supabase Free (sin postgres_fdw)
CREATE SCHEMA IF NOT EXISTS auditoria;

CREATE TABLE IF NOT EXISTS auditoria.bitacora (
    id BIGSERIAL PRIMARY KEY,
    fecha TIMESTAMPTZ NOT NULL DEFAULT now(),
    usuario_bd TEXT,
    tabla TEXT,
    operacion TEXT,
    antes JSONB,
    despues JSONB
);

CREATE OR REPLACE FUNCTION auditoria.registrar()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auditoria, pg_catalog
AS $$
BEGIN
    INSERT INTO auditoria.bitacora (usuario_bd, tabla, operacion, antes, despues)
    VALUES (
        session_user,
        TG_TABLE_NAME,
        TG_OP,
        to_jsonb(OLD) - 'password_hash',
        to_jsonb(NEW) - 'password_hash'
    );
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS aud ON public.producto;
CREATE TRIGGER aud
AFTER INSERT OR UPDATE OR DELETE ON public.producto
FOR EACH ROW EXECUTE FUNCTION auditoria.registrar();

DROP TRIGGER IF EXISTS aud ON public.usuario;
CREATE TRIGGER aud
AFTER INSERT OR UPDATE OR DELETE ON public.usuario
FOR EACH ROW EXECUTE FUNCTION auditoria.registrar();

DROP TRIGGER IF EXISTS aud ON public.venta;
CREATE TRIGGER aud
AFTER INSERT OR UPDATE OR DELETE ON public.venta
FOR EACH ROW EXECUTE FUNCTION auditoria.registrar();
