<div align="center">


<p align="center">
  <img
    src="https://capsule-render.vercel.app/api?type=waving&color=0:0f766e,50:0d9488,100:0284c7&height=210&section=header&text=PharmaSphere&fontSize=62&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Full-Stack%20Pharmacy%20ERP%20%7C%20E-Commerce%20%7C%20Dual%20RAG%20Copilot&descAlignY=62&descSize=17"
    width="100%"
    alt="PharmaSphere Banner"
  />
</p>


<br />

<a href="#arquitectura-del-sistema">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&pause=1200&color=0D9488&center=true&vCenter=true&width=760&lines=Multi-Branch+Pharmacy+ERP+%2B+Online+Storefront;Dual+AI+Copilot+(Staff+Operations+%26+Customer+Guide);PostgreSQL+16+%2B+Qdrant+RAG+%2B+Redis+%2B+FastAPI+%2B+React+19;Production-Hardened+Security+%2B+450%2B+Automated+Tests" alt="Typing SVG" />
</a>

<br />

![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0b1220)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.12-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Qdrant](https://img.shields.io/badge/Qdrant-Vector_DB-DC244C?style=for-the-badge&logo=qdrant&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**Backend**
- FastAPI
- SQLAlchemy + Alembic
- Pydantic / Pydantic Settings
- PostgreSQL
- Redis

**[Características](#características-principales)** · **[Copilots & RAG](#dual-ai-copilot-y-pipeline-rag)** · **[Arquitectura](#arquitectura-del-sistema)** · **[Seguridad](#seguridad-y-hardening)** · **[Instalación](#guía-de-instalación-y-uso)** · **[API](#documentación-de-la-api)**

</div>

---

## Acerca del proyecto

**PharmaSphere** es una plataforma full-stack diseñada para operar una cadena farmacéutica real: combina un **e-commerce para clientes**, un **ERP/POS multi-sucursal** (inventario por lotes FEFO, recetas médicas, compras, proveedores, pronóstico de reposición y reportes) y **dos asistentes de inteligencia artificial con RAG** sobre **Qdrant** y **PostgreSQL 16**.

El proyecto está construido con arquitectura por capas, seguridad endurecida de nivel producción (cookies `HttpOnly`, revocación de JWT, rate limiting aislado, auditoría en BD separada y contenedor no-root) y una suite de **+450 pruebas automatizadas** con CI en GitHub Actions.

---

## <img src="https://api.iconify.design/lucide/layers.svg?color=%230d9488" width="22" height="22" align="center" /> Características principales

<table>
  <tr>
    <td width="50%" valign="top">
      <h3><img src="https://api.iconify.design/lucide/shopping-bag.svg?color=%230d9488" width="18" height="18" align="center" /> Experiencia Cliente (E-Commerce)</h3>
      <ul>
        <li>Catálogo con búsqueda, filtros por categoría, precio, receta y disponibilidad.</li>
        <li>Carrito persistente, selección de sucursal de retiro y checkout en línea.</li>
        <li>Subida segura de <b>recetas médicas</b> (PDF/JPG/PNG con validación de magic bytes) y seguimiento de aprobación.</li>
        <li>Historial de pedidos y perfil propio con control estricto de acceso.</li>
        <li><b>Sofía (Asistente de bienestar y guía):</b> orienta sobre productos, precios, recetas, pedidos y sucursales con reglas anti-alucinación y triage de emergencias.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3><img src="https://api.iconify.design/lucide/building-2.svg?color=%230d9488" width="18" height="18" align="center" /> Panel Administrativo y POS</h3>
      <ul>
        <li><b>Inventario multi-sucursal por lotes (FEFO):</b> entradas, ajustes/mermas, transferencias, alertas de stock bajo y lotes por vencer o vencidos.</li>
        <li><b>Punto de venta (POS):</b> ventas en mostrador con validación transaccional de recetas y stock (<code>SELECT ... FOR UPDATE</code>).</li>
        <li><b>Gestión integral:</b> productos, compras a proveedores, sucursales, empleados, clientes y validación de recetas.</li>
        <li><b>Analítica y pronóstico:</b> KPIs, ventas por día, ranking, exportación CSV segura y recomendaciones de reposición.</li>
        <li><b>Javier (Pharmacy Copilot):</b> consultas en lenguaje natural, voz manos libres y acciones con confirmación segura.</li>
      </ul>
    </td>
  </tr>
</table>

---

## <img src="https://api.iconify.design/lucide/bot.svg?color=%230d9488" width="22" height="22" align="center" /> Dual AI Copilot y Pipeline RAG

PharmaSphere separa completamente el asistente interno del asistente público para garantizar privacidad, control de roles y cero alucinaciones:

| Capacidad | <img src="https://api.iconify.design/lucide/briefcase.svg?color=%230d9488" width="15" height="15" align="center" /> Javier · Copilot Admin / Empleados | <img src="https://api.iconify.design/lucide/heart-pulse.svg?color=%230d9488" width="15" height="15" align="center" /> Sofía · Asistente de Bienestar (Cliente) |
| :--- | :--- | :--- |
| **Audiencia y RBAC** | `admin` y `empleado` (tools sensibles solo `admin`) | `cliente` autenticado |
| **Base de conocimiento (Qdrant)** | Documentos internos (`manual_*`, `politica_*`, `guia_*`) + públicos + catálogo | Solo documentos públicos (`faq_*`, `ficha_*`) + catálogo (`solo_publico=True`) |
| **Consultas en BD en vivo** | Stock, lotes por vencer, ventas, tendencias, reposición, sucursales, empleados, proveedores | Catálogo, categorías, precios, disponibilidad, sucursales, **mis pedidos** y **mis recetas** |
| **Acciones con confirmación** | Ingresar stock (con lote), ajustar/mermas, cambiar stock mínimo, transferir entre sucursales; **solo admin:** crear, editar y deshabilitar productos | Solo lectura + escalamiento a encargado humano (`caso_escalado`) |
| **Seguridad y Guardrails** | Token JWT de acción de un solo uso + bloqueo atómico Redis/Postgres (anti-TOCTOU) | Triage duro previo al LLM, bloqueo de venta sin receta y umbral de similitud (`0.82`) anti-alucinación |
| **Interacción** | Texto + **Voz (STT/TTS) y modo manos libres** | Texto con alertas visuales (`leve`, `moderado`, `grave`, `emergencia`) |

### Benchmark del modelo de embeddings

Modelo seleccionado: **`intfloat/multilingual-e5-small`** (384 dimensiones, ejecución CPU-only con prefijos `query:` / `passage:`).

| Modelo | Dimensiones | Top-1 | Top-3 | Tiempo | Tamaño |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `paraphrase-multilingual-MiniLM-L12-v2` | 384 | 6/10 | 9/10 | 0.43 s | ~470 MB |
| **`intfloat/multilingual-e5-small` (elegido)** | **384** | **8/10** | **10/10** | **0.34 s** | **~471 MB** |
| `intfloat/multilingual-e5-base` | 768 | 8/10 | 10/10 | 0.95 s | ~1.11 GB |

### Corpus RAG incluido (`backend/app/rag/demo_documents/`)

Al arrancar el backend, `embedding_service` indexa automáticamente los documentos nuevos y los productos activos en Qdrant sin duplicarlos:
- **Públicos (`faq_*`, `ficha_*`):** compras y retiro, recetas médicas, devoluciones y soporte, fichas de analgésicos/fiebre, alergias/estómago/suplementos y medicamentos con receta.
- **Internos (`manual_*`, `politica_*`, `guia_*`):** dispensación farmacéutica, control de vencimientos FEFO, análisis de ventas, inventario y lotes, gestión de catálogo, devoluciones/mermas y guía rápida del Copilot.

---

## <img src="https://api.iconify.design/lucide/network.svg?color=%230d9488" width="22" height="22" align="center" /> Arquitectura del sistema

```mermaid
flowchart TB
    U[Usuario / Navegador]
    F[Frontend · React 19 + Vite + Tailwind v4]

    subgraph Backend["Backend · FastAPI (Python 3.12 · non-root)"]
        MW[Middlewares · Security Headers · Auth Cookie/JWT · Logging]
        R[Routes · Rate Limiting]
        S[Schemas · Pydantic v2]
        SV[Services · Lógica de negocio]
        M[Models · SQLAlchemy 2.0 + Alembic]
    end

    subgraph Data["Persistencia y Caché"]
        DB[(PostgreSQL 16 · pharmasphere)]
        AUD[(PostgreSQL 16 · pharmasphere_auditoria)]
        RD[(Redis · Caché volatile-lru)]
        RDL[(Redis · Rate Limit dedicado)]
    end

    subgraph AI["Módulo IA / RAG"]
        CA[Javier · Copilot Staff]
        CC[Sofía · Copilot Cliente]
        RG[RAG Service + Embeddings e5-small]
        Q[(Qdrant · Vector DB con API Key)]
        L[LLM API · Tool Calling]
    end

    U -->|HTTPS / Cookie HttpOnly| F
    F -->|REST + credentials: include| MW
    MW --> R --> S --> SV --> M --> DB
    DB -.->|postgres_fdw · triggers| AUD
    SV --> RD
    R --> RDL
    R --> CA & CC
    CA & CC --> RG --> Q
    CA & CC --> L
    CA & CC --> DB
```

---

## <img src="https://api.iconify.design/lucide/shield-check.svg?color=%230d9488" width="22" height="22" align="center" /> Seguridad y Hardening

- **Autenticación robusta:** sesiones en cookie `HttpOnly; SameSite=Lax` (`Secure` en producción), sin JWT en `localStorage`, revocación de tokens por `jti` al cerrar sesión (`POST /api/auth/logout`), `SECRET_KEY` validada ≥ 32 caracteres y `check_revoked=True` en Firebase Admin.
- **Prevención de Account Takeover:** los registros sin correo verificado nunca se enlazan automáticamente a perfiles existentes de mostrador.
- **Infraestructura aislada:** puertos de desarrollo enlazados a `127.0.0.1`, autenticación activada en Postgres, Redis (`requirepass`) y Qdrant (`API Key`), contenedor backend ejecutado como usuario sin privilegios (`appuser`).
- **Protección contra abuso y concurrencia:** instancia Redis dedicada para `slowapi`, clave de caché normalizada por parámetros validados, bloqueos atómicos en confirmaciones del Copilot y `SELECT ... FOR UPDATE` en stock y recetas.
- **Defensa HTTP y archivos:** cabeceras `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP` y `HSTS`; validación de archivos por magic bytes y `Content-Security-Policy: sandbox` + `attachment` en PDFs de recetas; Swagger desactivado automáticamente en `ENVIRONMENT=production`.
- **Auditoría en base de datos:** bitácora de cambios sobre tablas críticas (`producto`, `usuario`, `venta`) mediante base de datos separada (`pharmasphere_auditoria`).

---

## <img src="https://api.iconify.design/lucide/terminal.svg?color=%230d9488" width="22" height="22" align="center" /> Guía de instalación y uso

### Prerrequisitos
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (con Docker Compose v2)
- [Node.js 20+](https://nodejs.org/) (para el frontend)
- Opcional: clave de API LLM compatible con OpenAI (ej. Groq) para activar el chat de los Copilots

### Paso 1: Clonar el repositorio

```bash
git clone https://github.com/<tu-usuario>/PharmaSphere.git
cd PharmaSphere
```

### Paso 2: Configurar variables de entorno

1. **Variables de infraestructura (raíz):**
   ```bash
   cp .env.example .env
   ```
   Edita `.env` con las credenciales de tus contenedores (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `REDIS_PASSWORD`, `QDRANT_API_KEY`).

2. **Variables del backend (`backend/.env`):**
   Configura al menos:
   ```env
   ENVIRONMENT=development
   DATABASE_URL=postgresql://<POSTGRES_USER>:<POSTGRES_PASSWORD>@db:5432/pharmasphere
   SECRET_KEY=<clave-aleatoria-minimo-32-caracteres>
   QDRANT_URL=http://qdrant:6333
   QDRANT_API_KEY=<misma-QDRANT_API_KEY>
   REDIS_URL=redis://:<misma-REDIS_PASSWORD>@redis:6379/0
   RATE_LIMIT_REDIS_URL=redis://:<misma-REDIS_PASSWORD>@redis_ratelimit:6379/0
   CORS_ORIGINS=http://localhost:5173
   LLM_API_KEY=<tu-api-key-groq-u-openai>
   ```
   > Genera una `SECRET_KEY` criptográficamente segura con:
   > `python -c "import secrets; print(secrets.token_hex(32))"`

### Paso 3: Levantar los servicios con Docker

**Modo desarrollo** (incluye hot-reload y carga automática de `seed.sql` en volúmenes nuevos):
```bash
docker compose -f docker-compose.yaml -f docker-compose.dev.yaml up -d --build
```

**Modo producción** (sin `--reload` ni `seed.sql` automático):
```bash
docker compose up -d --build
```

Verifica que todo esté saludable:
```bash
docker compose ps
curl http://127.0.0.1:8010/health
```

### Paso 4: Levantar el frontend

```bash
cd frontend
npm install
npm run dev
```

Abre la aplicación en **`http://localhost:5173`**.

### Credenciales de demostración (solo entorno dev con `seed.sql`)

| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| **Administrador** | `admin@pharmasphere.com` | `admin123` |
| **Empleado (Farmacéutica)** | `maria.rodriguez@pharmasphere.com` | `admin123` |
| **Empleado (Cajero)** | `carlos.jimenez@pharmasphere.com` | `admin123` |

> [!WARNING]
> Cambia estas credenciales y no montes `seed.sql` en producción.

---

## <img src="https://api.iconify.design/lucide/book-open.svg?color=%230d9488" width="22" height="22" align="center" /> Documentación de la API

Con el backend en ejecución en desarrollo:

| Recurso | URL |
| :--- | :--- |
| **Swagger UI** | `http://127.0.0.1:8010/docs` |
| **ReDoc** | `http://127.0.0.1:8010/redoc` |
| **OpenAPI JSON** | `http://127.0.0.1:8010/openapi.json` |
| **Health check** | `http://127.0.0.1:8010/health` |

<details>
<summary><b>Ver módulos principales de la API (12 routers)</b></summary>

| Módulo | Prefijo | Funcionalidad |
| :--- | :--- | :--- |
| `auth` | `/api/auth` | Registro, login local/Firebase, cookie HttpOnly, logout con revocación y gestión de usuarios |
| `products` | `/api/products` | Catálogo público/admin, categorías, filtros, paginación y subida de imágenes |
| `branches` | `/api/branches` | Sucursales activas y administración |
| `employees` | `/api/employees` | Gestión de personal por sucursal |
| `inventory` | `/api/inventory` | Existencias, lotes FEFO, vencimientos, ajustes, bajas y transferencias |
| `sales` | `/api/sales` | Pedidos online, ventas en mostrador (POS), historial y top productos |
| `purchases` | `/api/purchases` | Órdenes de compra y recepción de lotes |
| `suppliers` | `/api/suppliers` | Directorio de proveedores |
| `customers` | `/api/customers` | Perfiles de clientes e historial |
| `recipes` | `/api/recipes` | Subida, revisión, aprobación/rechazo y descarga segura de recetas médicas |
| `reports` | `/api/reports` | KPIs, ventas por día, alertas, pronóstico de reposición y exportación CSV |
| `ai` | `/api/ai` | Búsqueda semántica RAG, carga de documentos, Copilot Admin (Javier) y Copilot Cliente (Sofía) |

</details>

---

## <img src="https://api.iconify.design/lucide/flask-conical.svg?color=%230d9488" width="22" height="22" align="center" /> Pruebas y calidad (CI/CD)

El pipeline de GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) ejecuta automáticamente:

```bash
# Backend: tests de autenticación y suite completa (+450 tests)
cd backend
python -m pytest app/test/test_auth.py -v
python -m pytest app/test --ignore=app/test/test_auth.py
alembic check

# Auditoría de dependencias Python
pip-audit -r requirements.txt

# Frontend: linter ESLint
cd ../frontend
npm run lint
```

---

## <img src="https://api.iconify.design/lucide/container.svg?color=%230d9488" width="22" height="22" align="center" /> Servicios en Docker

| Servicio | Imagen / Tecnología | Puerto local (`127.0.0.1`) | Función |
| :--- | :--- | :---: | :--- |
| `backend` | FastAPI + Python 3.12 (`appuser`) | `8010` | API REST + RAG + Copilots |
| `db` | PostgreSQL 16 Alpine | `5434` | BD principal y BD de auditoría |
| `qdrant` | Qdrant Vector DB | `6335` / `6336` | Índices vectoriales (con API Key) |
| `redis` | Redis 7 Alpine (`volatile-lru`) | `6380` | Caché y revocación de sesiones |
| `redis_ratelimit` | Redis 7 Alpine (`volatile-ttl`) | *Solo red interna* | Contadores aislados de Rate Limiting |

---

## <img src="https://api.iconify.design/lucide/folder-tree.svg?color=%230d9488" width="22" height="22" align="center" /> Estructura del proyecto

<details>
<summary><b>Explorar estructura de carpetas</b></summary>

```text
PharmaSphere/
├── .github/workflows/ci.yml     # CI: pytest, alembic check, eslint y pip-audit
├── docker-compose.yaml          # Stack base endurecido
├── docker-compose.dev.yaml      # Override de desarrollo (--reload y seed.sql)
├── .env.example                 # Plantilla de variables de infraestructura
├── backend/
│   ├── Dockerfile               # Imagen CPU-only con usuario no-root (appuser)
│   ├── alembic/                 # Migraciones de esquema PostgreSQL
│   └── app/
│       ├── app.py               # Entrypoint FastAPI, lifespan RAG y middlewares
│       ├── core/                # Config, caché Redis, rate limit y logging JSON
│       ├── db/init/             # init.sql, seed.sql y seed_demo.sql
│       ├── middlewares/         # AuthMiddleware, SecurityHeaders y ErrorHandler
│       ├── models/              # Modelos SQLAlchemy 2.0
│       ├── schemas/             # Validación Pydantic v2
│       ├── routes/              # Routers REST por módulo
│       ├── services/            # Lógica de negocio + Copilots + Triage + Forecast
│       ├── rag/                 # Chunker, embeddings e5, retriever, vector_store y demo_documents
│       └── test/                # +450 tests automatizados con pytest
└── frontend/
    └── src/
        ├── config/api.js        # Cliente HTTP con cookies HttpOnly
        ├── context/             # AuthContext y CartContext
        ├── components/          # UI pública, panel admin y widgets de ambos Copilots
        ├── hooks/               # Hooks de datos, voz (STT/TTS) y Copilots
        ├── pages/               # Vistas de tienda, POS, inventario, recetas y reportes
        └── services/            # Capa de servicios REST
```

</details>

<br />

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0284c7,50:0d9488,100:0f766e&height=100&section=footer" width="100%" alt="PharmaSphere Footer" />
</div>
