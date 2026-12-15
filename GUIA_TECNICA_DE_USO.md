# PharmaSphere — Guía Técnica de Implementación, Operación y Uso

**Curso:** Administración de Base de Datos — III Cuatrimestre, 2026  
**Entrega:** Entrega Final (Proyecto Funcional Completo + Guía de Implementación TI + Informe Ejecutivo)  
**Fecha:** Diciembre 2026  

**Equipo de desarrollo:**
- Sebastián Barboza Marín
- Ignacio Bermúdez Ávila
- Liam Carrillo Rodríguez
- David Castillo Mora
- Ashlyn Córdoba Flores

---

## Tabla de contenido

1. [Resumen del sistema y alcance](#1-resumen-del-sistema-y-alcance)
2. [Arquitectura técnica y dimensionamiento de infraestructura](#2-arquitectura-técnica-y-dimensionamiento-de-infraestructura)
3. [Guía de implementación paso a paso para el encargado de TI](#3-guía-de-implementación-paso-a-paso-para-el-encargado-de-ti)
4. [Administración de base de datos, auditoría y respaldos](#4-administración-de-base-de-datos-auditoría-y-respaldos)
5. [Seguridad, hardening y lista de verificación de producción](#5-seguridad-hardening-y-lista-de-verificación-de-producción)
6. [Guía de uso funcional y demostración en vivo](#6-guía-de-uso-funcional-y-demostración-en-vivo)
7. [Verificación, pruebas automatizadas y solución de problemas](#7-verificación-pruebas-automatizadas-y-solución-de-problemas)
8. [Correcciones aplicadas respecto al avance anterior](#8-correcciones-aplicadas-respecto-al-avance-anterior)
9. [Informe ejecutivo y reflexión académica (incisos i – iv)](#9-informe-ejecutivo-y-reflexión-académica-incisos-i--iv)

---

## 1. Resumen del sistema y alcance

**PharmaSphere** es una plataforma full-stack de gestión farmacéutica y comercio electrónico construida sobre una arquitectura orientada a datos. Centraliza en **PostgreSQL 16** las operaciones multi-sucursal (inventario por lotes con criterio **FEFO**, punto de venta, pedidos en línea, compras a proveedores, validación de recetas médicas y reportes), incorpora una base de datos independiente de auditoría (`pharmasphere_auditoria`), aceleración y control de abuso mediante **Redis 7**, y búsqueda semántica con dos asistentes de inteligencia artificial (**RAG**) respaldados por **Qdrant**.

### Objetivos verificados en el sistema funcional

| Tipo | Objetivo | Estado en el sistema |
| :--- | :--- | :--- |
| **General** | Implementar un modelo físico optimizado en PostgreSQL garantizando integridad, eficiencia y consistencia para la operación farmacéutica. | Cumplido: 16 tablas de dominio + `alembic_version`, claves foráneas, `CHECK`, `UNIQUE`, índices y bloqueos transaccionales `SELECT ... FOR UPDATE`. |
| **Específico 1** | Analizar la operación, infraestructura de TI y riesgos del negocio farmacéutico. | Cumplido: dimensionamiento de hardware/red, separación de datos/logs y matriz de mitigación implementada. |
| **Específico 2** | Definir la arquitectura física, almacenamiento y despliegue contenerizado. | Cumplido: despliegue reproducible en Docker Compose con volúmenes persistentes y separación de entornos dev/prod. |
| **Específico 3** | Crear el esquema relacional con tipos de datos eficientes y claves primarias. | Cumplido: `Numeric(10,2)` para montos, `Date`/`DateTime`, `Boolean`, secuencias `SERIAL` e índices selectivos. |
| **Específico 4** | Implementar integridad referencial, reglas de negocio y auditoría. | Cumplido: FK, `CHECK`, `UNIQUE`, control FEFO de lotes, validación estricta de recetas y auditoría externa vía `postgres_fdw`. |
| **Específico 5** | Documentar y operar la plataforma con consultas en lenguaje natural (RAG) y pruebas automatizadas. | Cumplido: Dual AI Copilot (Javier y Sofía), OpenAPI/Swagger, +450 tests automatizados y CI en GitHub Actions. |

---

## 2. Arquitectura técnica y dimensionamiento de infraestructura

### 2.1 Diagrama de despliegue

```mermaid
flowchart TB
    USR[Clientes / Personal de Sucursales]
    FE[Frontend · React 19 + Vite + Tailwind v4]

    subgraph DOCKER["Red interna Docker Compose"]
        API[Backend · FastAPI Python 3.12 · appuser]
        PG[(PostgreSQL 16 · pharmasphere)]
        AUD[(PostgreSQL 16 · pharmasphere_auditoria)]
        RC[(Redis 7 · Caché volatile-lru)]
        RRL[(Redis 7 · Rate Limit volatile-ttl)]
        QD[(Qdrant · Motor Vectorial con API Key)]
    end

    LLM[Proveedor LLM API · Tool Calling]
    FB[Firebase Auth · Opcional]

    USR -->|HTTPS / Cookie HttpOnly| FE
    FE -->|REST API| API
    API --> PG
    PG -.->|postgres_fdw + triggers| AUD
    API --> RC
    API --> RRL
    API --> QD
    API --> LLM
    API --> FB
```

### 2.2 Componentes y puertos

| Servicio | Contenedor | Imagen / Runtime | Puerto local (dev) | Autenticación | Función |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `backend` | `pharmasphere_backend` | Python 3.12-slim (`appuser`) | `127.0.0.1:8010` / `[::1]:8010` | JWT en cookie `HttpOnly` / Bearer | API REST, lógica de negocio, RAG y Copilots |
| `db` | `pharmasphere_db` | `postgres:16-alpine` | `127.0.0.1:5434` | `POSTGRES_USER` / `POSTGRES_PASSWORD` | BD transaccional (`pharmasphere`) y BD de auditoría (`pharmasphere_auditoria`) |
| `qdrant` | `pharmasphere_qdrant` | `qdrant/qdrant:latest` | `127.0.0.1:6335` / `6336` | `QDRANT__SERVICE__API_KEY` | Búsqueda semántica de documentos y catálogo |
| `redis` | `pharmasphere_redis` | `redis:7-alpine` | `127.0.0.1:6380` | `--requirepass` | Caché de catálogo/reportes y revocación de sesiones (`jti`) |
| `redis_ratelimit` | `pharmasphere_redis_rl` | `redis:7-alpine` | *Solo red interna* | `--requirepass` | Contadores aislados de `slowapi` (inmune a evicción de caché) |
| `frontend` | Local / Reverse Proxy | Node 20 + React 19 + Vite | `localhost:5173` (dev) | Cookie `HttpOnly` | Tienda pública, POS, panel admin y presentación `/ppt` |

> En producción, retirar las secciones `ports:` de `db`, `qdrant` y `redis` en `docker-compose.yaml` para que solo se comuniquen dentro de la red interna de Docker, y exponer únicamente el frontend y `/api` detrás de un reverse proxy con TLS (Nginx, Caddy o Traefik).

### 2.3 Requisitos de hardware recomendados

| Entorno | CPU | RAM | Almacenamiento | Red |
| :--- | :--- | :--- | :--- | :--- |
| **Desarrollo / Pruebas** | 4 núcleos | 8 GB (mínimo 6 GB con embeddings locales) | 15 GB SSD libre | Loopback local |
| **Producción (4 sucursales, ~1.200 ventas/día)** | 8–16 núcleos (Xeon Silver / EPYC) | 32–64 GB ECC (BD 24 GB, Qdrant 16 GB, API/Docker 16 GB, SO 8 GB) | NVMe en RAID 1 separando SO/Apps, datos de PostgreSQL y WAL/logs + Qdrant | 1–10 GbE redundante + UPS |
| **Contingencia (Nodo pasivo)** | 8 núcleos | 32 GB RAM | 2 x 2 TB SSD en RAID 1 | Enlace replicado |

---

## 3. Guía de implementación paso a paso para el encargado de TI

### 3.1 Prerrequisitos de software

- **Docker Engine 24+** y **Docker Compose v2** (en Windows/macOS: Docker Desktop).
- **Git 2.40+**.
- **Node.js 20 LTS** y **npm 10+** (para compilar o ejecutar el frontend).
- Acceso saliente HTTPS al proveedor LLM configurado (`LLM_BASE_URL`, por defecto Groq) y opcionalmente a Firebase Auth.

### 3.2 Paso 1 — Obtener el código fuente

```bash
git clone <URL_DEL_REPOSITORIO> PharmaSphere
cd PharmaSphere
```

### 3.3 Paso 2 — Configurar variables de entorno

El sistema separa las credenciales de **infraestructura** (raíz) de las de **aplicación** (`backend/.env` y `frontend/.env`). Ningún archivo `.env` debe versionarse en Git (protegido en `.gitignore`).

#### A. Archivo `.env` en la raíz (infraestructura Docker)

```bash
cp .env.example .env
```

Completar con claves aleatorias fuertes (generables con `python -c "import secrets; print(secrets.token_urlsafe(24))"`):

```env
POSTGRES_USER=pharma_user
POSTGRES_PASSWORD=<CONTRASENA_SEGURA_POSTGRES>
POSTGRES_DB=pharmasphere

REDIS_PASSWORD=<CONTRASENA_SEGURA_REDIS>
QDRANT_API_KEY=<API_KEY_SEGURA_QDRANT>
```

#### B. Archivo `backend/.env` (aplicación FastAPI)

Generar una `SECRET_KEY` de al menos 32 bytes (64 caracteres hexadecimales; la aplicación rechaza claves de menos de 32 caracteres al iniciar):

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Configurar `backend/.env` haciendo coincidir las credenciales de Postgres, Redis y Qdrant con el `.env` raíz:

```env
ENVIRONMENT=production
DATABASE_URL=postgresql://pharma_user:<CONTRASENA_SEGURA_POSTGRES>@db:5432/pharmasphere
SECRET_KEY=<CLAVE_HEX_64_CARACTERES>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

QDRANT_URL=http://qdrant:6333
QDRANT_API_KEY=<API_KEY_SEGURA_QDRANT>
CORS_ORIGINS=https://tudominio.com

REDIS_URL=redis://:<CONTRASENA_SEGURA_REDIS>@redis:6379/0
RATE_LIMIT_REDIS_URL=redis://:<CONTRASENA_SEGURA_REDIS>@redis_ratelimit:6379/0

LLM_API_KEY=<API_KEY_LLM>
LLM_MODEL=openai/gpt-oss-20b
LLM_BASE_URL=https://api.groq.com/openai/v1

# Opcional: Firebase Admin (si se habilita inicio de sesión con Google/Firebase)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=""
```

> En desarrollo local usar `ENVIRONMENT=development` y `CORS_ORIGINS=http://localhost:5173`.

#### C. Archivo `frontend/.env` (opcional)

```env
VITE_API_URL=http://localhost:8010/api
```

### 3.4 Paso 3 — Desplegar servicios con Docker Compose

**Despliegue en producción** (sin `--reload`, sin carga automática de `seed.sql`, usuario no-root `appuser`, Swagger desactivado):

```bash
docker compose up -d --build
```

**Despliegue en desarrollo local** (habilita hot-reload y `seed.sql` en volúmenes nuevos):

```bash
docker compose -f docker-compose.yaml -f docker-compose.dev.yaml up -d --build
```

### 3.5 Paso 4 — Aplicar migraciones de esquema (Alembic)

En una base de datos inicializada con `init.sql`, marcar el punto base y aplicar las migraciones vigentes hasta `head` (`c9e3a5f17b28`):

```bash
docker compose exec backend alembic stamp 6033595434e9
docker compose exec backend alembic upgrade head
docker compose exec backend alembic check
```

Salida esperada de `alembic check`: `No new upgrade operations detected.`

### 3.6 Paso 5 — Verificar salud de la infraestructura

```bash
docker compose ps
curl http://127.0.0.1:8010/health
```

- En `development`: `{"status":"ok","environment":"development","cache":true}`
- En `production`: `{"status":"ok"}` (no expone metadatos internos).

### 3.7 Paso 6 — Compilar o ejecutar el frontend

**Desarrollo:**
```bash
cd frontend
npm ci
npm run dev
```

**Producción (genera estáticos optimizados en `frontend/dist/` para servir con Nginx/Caddy):**
```bash
cd frontend
npm ci
npm run build
```

### 3.8 Indexación manual del motor RAG (si se agregan documentos o cambia el modelo)

El backend indexa automáticamente `backend/app/rag/demo_documents/` en segundo plano al arrancar. Para forzar la reindexación completa de documentos y catálogo:

```bash
docker compose exec backend python -m app.services.embedding_service --carpeta app/rag/demo_documents --productos
```

Para recrear la colección vectorial desde cero (obligatorio si se cambia `EMBEDDING_MODEL` por uno de diferente dimensión):

```bash
docker compose exec backend python -m app.services.embedding_service --recrear --productos
```

---

## 4. Administración de base de datos, auditoría y respaldos

### 4.1 Modelo físico en PostgreSQL 16 (`pharmasphere`)

El esquema consta de **16 tablas operativas** (+ `alembic_version` para control de versiones):

| Dominio | Tablas | Reglas e integridad clave |
| :--- | :--- | :--- |
| **Organización y acceso** | `sucursal`, `empleado`, `usuario`, `cliente` | `UNIQUE` en `correo`, `cedula`, `firebase_uid`, `id_cliente`, `id_empleado`; `CHECK` de roles (`admin`, `empleado`, `cliente`) y autenticación válida. |
| **Catálogo y abastecimiento** | `proveedor`, `producto`, `compra`, `detallecompra` | `CHECK (precio > 0)`, `CHECK (costo >= 0)`, borrado lógico (`activo`), trazabilidad de costo unitario por recepción. |
| **Inventario y lotes (FEFO)** | `inventario`, `lote`, `movimiento_inventario` | Existencias por producto-sucursal, vencimiento por lote, consumo FEFO con `SELECT ... FOR UPDATE`, kardex inmutable vinculado a usuario, venta o compra. |
| **Ventas y recetas** | `venta`, `detalleventa`, `receta` | Validación transaccional de stock y receta vigente antes de confirmar ventas en mostrador u online; control de `cantidad_usada` y vigencia. |
| **IA y soporte** | `documento`, `caso_escalado` | Control de visibilidad `publico` para aislar RAG de clientes vs. staff; registro de casos escalados con nivel de alerta. |

### 4.2 Base de datos de auditoría separada (`pharmasphere_auditoria`)

Para evitar que un usuario de aplicación altere su propia bitácora, la auditoría reside en una base de datos independiente (`pharmasphere_auditoria`), conectada desde `pharmasphere` mediante la extensión nativa **`postgres_fdw`** (`srv_auditoria`).

- **Tabla `public.bitacora`:** `id (bigint PK)`, `fecha (timestamptz)`, `usuario_bd (text)`, `tabla (text)`, `operacion (text)`, `antes (jsonb)`, `despues (jsonb)`.
- **Triggers activos:** `aud` (`EXECUTE FUNCTION auditoria.registrar()`) sobre `producto`, `usuario` y `venta` para operaciones `INSERT`, `UPDATE` y `DELETE`.

Verificación rápida de la bitácora:

```bash
docker exec pharmasphere_db psql -U pharma_user -d pharmasphere_auditoria -c "SELECT id, fecha, usuario_bd, tabla, operacion FROM bitacora ORDER BY id DESC LIMIT 10;"
```

### 4.3 Roles de base de datos (principio de mínimo privilegio)

| Rol | Uso previsto |
| :--- | :--- |
| `pharma_user` | Administración DBA, migraciones Alembic y mantenimiento. |
| `pharma_app` | Conexión operativa de la API (sin privilegios de superusuario ni acceso directo a `pharmasphere_auditoria`). |
| `pharma_lectura` | Consultas analíticas y reportería de solo lectura. |
| `audit_writer` | Escritura exclusiva hacia `pharmasphere_auditoria.bitacora` mediante FDW. |
| `pharma_auditor` | Lectura de `pharmasphere_auditoria` para auditoría interna/externa. |

### 4.4 Procedimiento de respaldos y recuperación

> Nunca almacenar archivos `.sql` o `.dump` dentro del repositorio Git. Guardarlos en un volumen externo cifrado con retención rotativa (ej. 7 diarios, 4 semanales, 6 mensuales).

**Respaldo completo (incluye roles, `pharmasphere` y `pharmasphere_auditoria`):**
```bash
docker exec pharmasphere_db pg_dumpall -U pharma_user | gzip > /backups/pharmasphere_full_$(date +%F_%H%M).sql.gz
```

**Respaldo individual en formato custom (permite restauración paralela):**
```bash
docker exec pharmasphere_db pg_dump -U pharma_user -Fc pharmasphere > /backups/pharmasphere_$(date +%F).dump
docker exec pharmasphere_db pg_dump -U pharma_user -Fc pharmasphere_auditoria > /backups/auditoria_$(date +%F).dump
```

**Restauración verificada:**
```bash
docker exec -i pharmasphere_db pg_restore -U pharma_user -d pharmasphere --clean --if-exists < /backups/pharmasphere_YYYY-MM-DD.dump
```

**Reconciliación de inventario y lotes (mantenimiento):**
- Script disponible en `backend/scripts/reconciliar_lotes.sql`.
- Reinicio controlado en entorno de desarrollo: `scripts/reset-db.ps1` (Windows) o `scripts/reset-db.sh` (Linux/macOS).

---

## 5. Seguridad, hardening y lista de verificación de producción

| Control | Implementación en PharmaSphere |
| :--- | :--- |
| **Autenticación y sesiones** | Cookie `HttpOnly; SameSite=Lax` (`Secure` en producción), sin JWT en `localStorage`; TTL por defecto de 60 min; revocación inmediata por `jti` en Redis (`POST /api/auth/logout`); `SECRET_KEY >= 32` chars validada al arranque. |
| **Prevención de Account Takeover** | El registro público (`email_verified=False`) nunca vincula perfiles de `cliente` creados en mostrador; solo Firebase con `email_verified=True` puede enlazarlos, y `verify_id_token(..., check_revoked=True)` rechaza tokens revocados. |
| **Autorización (RBAC)** | Dependencia `require_role(...)` en rutas administrativas/staff; en el Copilot, `solo_admin=True` se valida tanto al exponer herramientas al LLM como al confirmar el token JWT de acción. |
| **Anti-TOCTOU en acciones IA** | Confirmaciones del Copilot protegidas con reclamo atómico en Redis (`SET NX EX`) más bloqueo transaccional `pg_advisory_xact_lock` en PostgreSQL. |
| **Rate Limiting aislado** | `slowapi` en endpoints sensibles (`/auth/login`, `/auth/register`, `/auth/firebase`, `/recipes/me`, `/ai/*`) sobre una instancia Redis dedicada (`redis_ratelimit`), evitando evicción por inundación de caché. |
| **Cabeceras HTTP y CORS** | `SecurityHeadersMiddleware` agrega `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `CSP` y `HSTS` (en producción). CORS restringido por `CORS_ORIGINS`. |
| **Archivos subidos** | Validación por *magic bytes* (JPG, PNG, WEBP, PDF), nombres aleatorios con UUID, recetas almacenadas fuera de `/static`, servidas con `Content-Security-Policy: sandbox` y `Content-Disposition: attachment` para PDFs. |
| **Contenedor sin privilegios** | Imagen `backend/Dockerfile` ejecutada bajo usuario `appuser` (no-root) y sin `--reload` en producción. |

### Checklist previo a salida a producción

- [ ] Cambiar todas las contraseñas por defecto (`POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `QDRANT_API_KEY`, `SECRET_KEY`) y cuentas de prueba de `seed.sql`.
- [ ] Establecer `ENVIRONMENT=production` y `CORS_ORIGINS=https://tudominio.com`.
- [ ] Verificar que `/docs`, `/redoc` y `/openapi.json` devuelven `404` y `/health` responde únicamente `{"status":"ok"}`.
- [ ] Configurar TLS/HTTPS en el reverse proxy para activar el flag `Secure` de cookies y `HSTS`.
- [ ] Programar respaldo automático diario de `pg_dumpall` fuera del servidor y probar una restauración mensual.

---

## 6. Guía de uso funcional y demostración en vivo

### 6.1 Accesos y vistas principales

| Ruta | Audiencia | Propósito |
| :--- | :--- | :--- |
| `/ppt` | Presentación ejecutiva | Diapositivas interactivas con efecto parallax (flechas, espacio, rueda o `F` para pantalla completa). |
| `/` y `/shop` | Público / Clientes | Catálogo en tiempo real con filtro por sucursal, categoría y precio, mostrando existencias exactas por sede. |
| `/shop/:id` | Público / Clientes | Detalle de medicamento, desglose de disponibilidad por sucursal y estado de receta médica. |
| `/cart` y `/checkout` | Clientes | Carrito con tope real por sucursal, validación de stock por sede elegida y validación de receta vigente. |
| `/recipes` y `/mi-perfil` | Clientes | Subida de recetas médicas (PDF/JPG/PNG) y seguimiento de pedidos y recetas. |
| `/admin` | Admin / Empleados | Dashboard KPI, punto de venta (POS), medicamentos + CRUD de categorías, inventario por lotes FEFO, compras, recetas, reportes y pronóstico. |

### 6.2 Credenciales de demostración (entorno local con `seed.sql`)

| Rol | Correo | Contraseña | Capacidades clave |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin@pharmasphere.com` | `admin123` | Acceso total: productos, CRUD de categorías, inventario, compras, reportes, pronóstico, usuarios y todas las acciones de Javier (Copilot). |
| **Empleado (Farmacéutica)** | `maria.rodriguez@pharmasphere.com` | `admin123` | POS, validación/aprobación de recetas, inventario (ingresos, ajustes, transferencias) y Copilot operativo. |
| **Empleado (Cajero)** | `carlos.jimenez@pharmasphere.com` | `admin123` | POS, atención a clientes y consultas de inventario. |
| **Cliente** | Registro nuevo en el sitio | Definida al registrarse | Tienda, carrito, recetas, pedidos y Sofía (Asistente de bienestar). |

### 6.3 Guion recomendado para la demostración funcional

1. **Presentación ejecutiva (`/ppt`):** recorrer las 7 diapositivas (equipo, propuesta, objetivo general, objetivos específicos y stack) y entrar a la app desde el cierre **Demo en vivo**.
2. **Experiencia cliente (`/shop`, `/shop/:id`, `/cart`, `/checkout`):**
   - Filtrar por sucursal y mostrar cómo cada producto exhibe el stock exacto por sede y limita la cantidad comprable a la disponibilidad real.
   - Mostrar un medicamento con receta (bloqueo automático sin receta vigente) y la subida/aprobación de receta.
   - Consultar a **Sofía (Copilot cliente)**: preguntar por categorías, cómo subir una receta, precios reales o sus pedidos, verificando que no alucina ni permite comprar medicamentos con receta sin autorización.
3. **Operación administrativa (`/admin`):**
   - Mostrar catálogo de medicamentos (campos obligatorios proveedor/costo/categoría + modal CRUD de categorías solo admin).
   - Mostrar inventario por lotes FEFO (vencimientos, ajustes y transferencias) y venta en mostrador (POS).
   - Usar **Javier (Copilot admin)**: pedir una consulta de vencimientos/reposición y ejecutar una acción con tarjeta de confirmación (ej. cambiar un precio o transferir stock) para demostrar el flujo de confirmación segura.
4. **Evidencia de BD y auditoría:** consultar `pharmasphere_auditoria.bitacora` en vivo para mostrar que el cambio recién hecho desde la app o el Copilot quedó auditado automáticamente en JSONB (`antes` / `despues`).

---

## 7. Verificación, pruebas automatizadas y solución de problemas

### 7.1 Ejecución de pruebas y calidad

```bash
# 1. Pruebas unitarias de autenticación y seguridad (SQLite en memoria)
docker compose exec backend python -m pytest app/test/test_auth.py -v

# 2. Suite completa de integración contra PostgreSQL (_test)
docker compose exec backend python -m pytest app/test --ignore=app/test/test_auth.py

# 3. Verificación de consistencia entre modelos SQLAlchemy y migraciones Alembic
docker compose exec backend alembic check

# 4. Auditoría de vulnerabilidades en dependencias Python
docker compose exec backend pip-audit -r requirements.txt

# 5. Linter y compilación del frontend
cd frontend
npm run lint
npm run build
```

### 7.2 Solución de problemas frecuentes (TI)

| Síntoma | Causa probable | Acción correctiva |
| :--- | :--- | :--- |
| Error al arrancar backend: `SECRET_KEY debe tener al menos 32 caracteres` | `SECRET_KEY` corta en `backend/.env` | Generar clave con `secrets.token_hex(32)` y reiniciar el contenedor `backend`. |
| `/health` devuelve `"cache": false` | Desfase entre `REDIS_PASSWORD` en `.env` y `REDIS_URL` en `backend/.env` | Igualar contraseña en ambos archivos y ejecutar `docker compose up -d redis backend`. |
| Respuestas lentas (~2 s) en `localhost:8010` en Windows | Puerto enlazado solo a IPv4 (`127.0.0.1`) sin IPv6 (`[::1]`) | Verificar ambos bindings (`127.0.0.1:8010:8000` y `[::1]:8010:8000`) en `docker-compose.yaml`. |
| Permiso denegado en `/home/appuser/.cache/huggingface` | Volumen `pharmasphere_hf_cache` creado previamente como `root` | Ejecutar `docker exec -u root pharmasphere_backend chown -R appuser:appuser /home/appuser/.cache`. |
| El Copilot no responde o devuelve `503` | Falta `LLM_API_KEY` o la cuota de la API expiró | Revisar `LLM_API_KEY` y `LLM_BASE_URL` en `backend/.env` y consultar `docker compose logs -f backend`. |
| La cookie de sesión no se envía desde el frontend | El navegador abrió `127.0.0.1:5173` mientras `CORS_ORIGINS` es `http://localhost:5173` | Usar el mismo origen exacto configurado en `CORS_ORIGINS`. |

---

## 8. Correcciones aplicadas respecto al avance anterior

En respuesta a las observaciones del avance anterior y a la auditoría técnica interna previa a la entrega final, se consolidaron las siguientes mejoras:

1. **Unificación del motor físico en PostgreSQL 16:** se consolidaron todas las tablas, restricciones (`FK`, `CHECK`, `UNIQUE`, `DEFAULT`), secuencias y migraciones reproducibles con Alembic (`alembic check` en verde), eliminando la ambigüedad documental con SQL Server.
2. **Auditoría desacoplada en base de datos externa:** se implementó `pharmasphere_auditoria` conectada vía `postgres_fdw` con triggers automáticos en `producto`, `usuario` y `venta`, además de roles segregados por función (`pharma_app`, `pharma_lectura`, `audit_writer`, `pharma_auditor`).
3. **Endurecimiento de seguridad integral:** se corrigieron 12 hallazgos de auditoría (prevención de account takeover sin correo verificado, cookies `HttpOnly` con revocación por `jti`, separación de Redis caché y rate limiting, bloqueo anti-TOCTOU en confirmaciones IA, `SECRET_KEY >= 32`, autenticación en Redis y Qdrant, contenedor no-root `appuser`, cabeceras HTTP defensivas y retiro de respaldos `.sql` del repositorio).
4. **Integridad comercial y operativa en vistas públicas y admin:** se expuso la disponibilidad real por sucursal en tienda, detalle, carrito y checkout (impidiendo ordenar más unidades de las existentes en la sede elegida), se hicieron obligatorios proveedor, costo y categoría con CRUD de categorías exclusivo para administradores, y se amplió el Copilot admin/cliente con 10 nuevos documentos RAG y umbral anti-alucinación.

---

## 9. Informe ejecutivo y reflexión académica (incisos i – iv)

### i. Vinculación directa con las metas de comprensión del curso

El desarrollo de PharmaSphere materializó las metas centrales de **Administración de Base de Datos** al exigir que el motor relacional no fuera un simple almacén pasivo, sino el núcleo de confiabilidad de un negocio con impacto sanitario real:
- Se tradujo un dominio complejo (4 sucursales, inventario por lotes con caducidad, ventas en mostrador y en línea, compras a proveedores y recetas médicas) en un **modelo físico normalizado** en PostgreSQL 16 con integridad referencial estricta y reglas declarativas (`CHECK`, `UNIQUE`, `NOT NULL`, `DEFAULT`).
- Se aplicaron principios de **control de concurrencia y atomicidad transaccional** (`SELECT ... FOR UPDATE`, bloqueos consultivos `pg_advisory_xact_lock`, rollback integral ante fallos en Qdrant o inventario) para impedir sobreventa de stock o reutilización simultánea de una misma receta médica.
- Se incorporaron prácticas reales de administración de BD: **segregación de roles por mínimo privilegio**, **migraciones versionadas con Alembic**, **respaldos lógicos y recuperación**, **caché en Redis con invalidación tras commit** y **auditoría aislada en una segunda base de datos mediante `postgres_fdw`**.

### ii. Contribución a las metas personales y profesionales planteadas al iniciar el curso

Al iniciar el curso, el equipo se propuso superar el enfoque puramente académico de scripts aislados y adquirir criterio de ingeniería aplicable en entornos laborales reales. PharmaSphere contribuyó directamente a esas metas:
- **Criterio de DBA y arquitectura orientada a datos:** permitió enfrentar decisiones reales de diseño físico, indexación, trazabilidad de kardex, auditoría inmutable y diagnóstico de rendimiento (como la detección del cuello de botella de conexión IPv6/caché y el bloqueo de arranque).
- **Cultura de seguridad y operación (DevSecOps):** exigió auditar y remediar vulnerabilidades reales (account takeover, cookies `HttpOnly`, secretos fuera de Git, contenedores no-root, rate limiting aislado) y mantener un pipeline de CI/CD con +450 pruebas automatizadas.
- **Trabajo colaborativo con estándares profesionales:** integró ramas, revisiones por Pull Request, migraciones sincronizadas y documentación orientada a un encargado de TI, consolidando un proyecto insignia de portafolio para el perfil profesional de cada integrante.

### iii. Desarrollo y aplicación del contenido programático mediante la práctica

Cada eje temático del curso se aplicó directamente sobre problemas concretos del proyecto:
- **Modelado lógico a físico y restricciones:** las 16 tablas, sus claves foráneas y restricciones garantizaron desde el motor que no existan precios negativos, ventas huérfanas, usuarios sin método de autenticación ni lotes inconsistentes.
- **Consultas avanzadas, vistas y analítica:** los reportes de KPIs, ventas por día, alertas de vencimiento FEFO y pronósticos de reposición se construyeron con agregaciones, joins y subconsultas optimizadas en SQL/SQLAlchemy.
- **Seguridad de datos, privilegios y auditoría:** se diseñaron roles diferenciados en PostgreSQL y triggers que capturan el estado `antes` y `despues` en formato `JSONB` dentro de `pharmasphere_auditoria`, permitiendo reconstruir cualquier modificación crítica.
- **Rendimiento, caché y operación:** se integró Redis para reducir la latencia de lectura del catálogo a ~20 ms, manteniendo coherencia mediante invalidación explícita posterior a cada `commit` en PostgreSQL.

### iv. Exigencia de crear y no solo repetir conocimientos

PharmaSphere obligó al equipo a **diseñar soluciones propias** frente a problemas que no tenían una receta única de libro:
- **Integración híbrida relacional + vectorial (PostgreSQL + Qdrant):** se diseñó un pipeline RAG dual que combina consultas transaccionales exactas sobre PostgreSQL con recuperación semántica sobre Qdrant, calibrando empíricamente el umbral de similitud (`0.82` en `multilingual-e5-small`) para eliminar alucinaciones en el asistente de clientes y separando estrictamente documentos públicos e internos.
- **Acciones asistidas por IA con seguridad transaccional:** en lugar de permitir que un LLM modificara tablas directamente, se creó un patrón de tokens JWT de propósito único firmados por acción (ingresos, ajustes, transferencias y CRUD de productos) que requieren confirmación humana explícita y ejecutan reclamo atómico anti-TOCTOU antes de tocar el inventario.
- **Inventario multi-sucursal FEFO conectado al comercio electrónico:** se resolvió de extremo a extremo la coherencia entre múltiples sedes físicas, lotes con fecha de vencimiento, recetas médicas con consumo parcial y el carrito en línea, asegurando que ningún cliente pueda confirmar más unidades de las existentes en la sucursal de retiro seleccionada.
