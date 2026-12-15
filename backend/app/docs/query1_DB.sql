-- 1. Rutas físicas de datos, configuración y parámetros del log de transacciones (WAL)
SELECT name, setting, unit, short_desc
FROM pg_settings
WHERE name IN (
    'data_directory',
    'config_file',
    'hba_file',
    'wal_level',
    'max_wal_size',
    'min_wal_size',
    'wal_segment_size',
    'archive_mode'
)
ORDER BY name;

-- 2. Tablespace, ruta física y tamaño total de las bases de datos del proyecto
SELECT
    d.datname AS base_datos,
    pg_size_pretty(pg_database_size(d.datname)) AS tamano_total,
    t.spcname AS tablespace,
    COALESCE(NULLIF(pg_tablespace_location(t.oid), ''), current_setting('data_directory') || '/base') AS ruta_fisica
FROM pg_database d
JOIN pg_tablespace t ON t.oid = d.dattablespace
WHERE d.datname IN ('pharmasphere', 'pharmasphere_auditoria')
ORDER BY d.datname;

-- 3. Archivo WAL (log de transacciones) activo en este instante
SELECT
    pg_current_wal_lsn() AS lsn_actual,
    pg_walfile_name(pg_current_wal_lsn()) AS archivo_wal_activo;

-- 4. Archivos físicos reales en pg_wal/ (equivalente a los .ldf de SQL Server)
SELECT
    name AS archivo_wal,
    pg_size_pretty(size) AS tamano,
    modification AS ultima_modificacion
FROM pg_ls_waldir()
ORDER BY modification DESC;

-- 5. Estadísticas acumuladas de escritura en el WAL
SELECT
    wal_records,
    wal_fpi,
    pg_size_pretty(wal_bytes) AS bytes_escritos,
    wal_sync,
    stats_reset
FROM pg_stat_wal;

-- 6. Archivo físico en disco y tamaño (datos + índices) de cada tabla en public
SELECT
    schemaname AS esquema,
    tablename AS tabla,
    pg_relation_filepath(format('%I.%I', schemaname, tablename)::regclass) AS archivo_fisico,
    pg_size_pretty(pg_relation_size(format('%I.%I', schemaname, tablename)::regclass)) AS datos,
    pg_size_pretty(pg_indexes_size(format('%I.%I', schemaname, tablename)::regclass)) AS indices,
    pg_size_pretty(pg_total_relation_size(format('%I.%I', schemaname, tablename)::regclass)) AS total
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(format('%I.%I', schemaname, tablename)::regclass) DESC;


