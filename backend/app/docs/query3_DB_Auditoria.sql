-- 1. Últimos eventos registrados automáticamente por triggers
SELECT
    id,
    fecha,
    usuario_bd,
    tabla,
    operacion,
    antes,
    despues
FROM public.bitacora
ORDER BY fecha DESC
LIMIT 20;

