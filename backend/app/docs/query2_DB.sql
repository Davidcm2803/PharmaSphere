-- 1. Sesión activa y versión del motor
SELECT
    current_user AS usuario_actual,
    session_user,
    current_database() AS base_datos,
    version();

-- 2. Todos los roles configurados (comprueba que NO existe el default 'postgres' y hay roles sin superusuario)
SELECT
    rolname AS rol,
    rolsuper AS es_superusuario,
    rolcreatedb AS crea_bd,
    rolcreaterole AS crea_roles,
    rolcanlogin AS puede_iniciar_sesion,
    rolconnlimit AS limite_conexiones
FROM pg_roles
WHERE rolname NOT LIKE 'pg_%'
ORDER BY rolsuper DESC, rolname;

-- 3. Privilegios por tabla para los roles de mínimo privilegio en pharmasphere
SELECT
    grantee AS rol,
    table_schema AS esquema,
    table_name AS tabla,
    string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privilegios
FROM information_schema.role_table_grants
WHERE grantee IN ('pharma_app', 'pharma_lectura', 'pharma_auditor', 'audit_writer')
  AND table_schema = 'public'
GROUP BY grantee, table_schema, table_name
ORDER BY grantee, table_name;

-- 4. Conexiones activas actuales por usuario y base de datos
SELECT
    datname AS base_datos,
    usename AS usuario,
    application_name AS aplicacion,
    client_addr AS ip_cliente,
    state AS estado
FROM pg_stat_activity
WHERE datname IN ('pharmasphere', 'pharmasphere_auditoria')
ORDER BY datname, usename;