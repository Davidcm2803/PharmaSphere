# Despliegue 100% Gratis ($0, sin tarjeta) — Stack Cloud Administrado

Arquitectura completa en la nube sin administrar servidores Linux, sin exceder los 512 MB gratuitos y **sin perder ni un solo dato de tu BD local**:

| Componente | Servicio gratuito | Plan Free |
| :--- | :--- | :--- |
| **PostgreSQL 16 + Auditoría** | [Neon](https://neon.tech) | 500 MB gratis, SSL incluido |
| **Motor vectorial (RAG)** | [Qdrant Cloud](https://cloud.qdrant.io) | 1 GB gratis para siempre |
| **Caché y Rate Limit** | [Upstash Redis](https://upstash.com) | 10.000 comandos/día gratis |
| **Embeddings (`multilingual-e5-small`)** | [Hugging Face Inference API](https://huggingface.co/settings/tokens) | Token gratis (sin PyTorch en RAM) |
| **Backend (FastAPI ligero ~110 MB)** | [Render](https://render.com) | Web Service Free (512 MB RAM, sin tarjeta) |
| **Frontend (React 19 + Proxy `/api`)** | [Vercel](https://vercel.com) | Gratis con HTTPS + CDN global |

> Gracias a `frontend/vercel.json`, Vercel reenvía `/api/*`, `/static/*` y `/health` a Render bajo el **mismo dominio** (`https://tu-app.vercel.app`). Así las cookies `HttpOnly; SameSite=Lax` funcionan en todos los navegadores sin errores de CORS.

---

## Paso 1 — Migrar PostgreSQL a Neon (listo si ya corriste el import)

```powershell
.\deploy\cloud\export-for-cloud.ps1
.\deploy\cloud\import-to-cloud.ps1 -DatabaseUrl "postgresql://USER:PASS@HOST/neondb?sslmode=require"
```

---

## Paso 2 — Obtener token gratuito de Hugging Face (para embeddings del RAG)

1. Entra a [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) → **Create new token**.
2. Tipo: **Fine-grained** (o **Read**) → marca permiso **"Make calls to Inference Providers"** → copia el token `hf_...`.
3. Agrégalo como `EMBEDDING_API_KEY` en Render (en `deploy_bundle/render.env` viene la línea lista para pegar).

---

## Paso 3 — Desplegar Backend en Render (Free, sin tarjeta)

1. Haz `git push -u origin produccion_test` desde tu PC.
2. Entra a [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service** → conecta tu repositorio `PharmaSphere`:
   - **Branch:** `produccion_test`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install --no-cache-dir -r requirements.txt`
   - **Start Command:** `uvicorn app.app:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips=*`
   - **Instance Type:** `Free`
3. En **Environment Variables** → click **Add from .env** y pega el contenido de tu archivo local `deploy_bundle/render.env` (agregando tu `EMBEDDING_API_KEY` de Hugging Face y actualizando `CORS_ORIGINS` cuando tengas tu URL de Vercel).
4. Click **Deploy Web Service**.
5. Verifica que `https://<tu-servicio>.onrender.com/health` devuelva `{"status":"ok"}`.

---

## Paso 4 — Desplegar Frontend en Vercel (Free)

1. Si tu servicio de Render tiene un nombre distinto a `pharmasphere-api.onrender.com`, actualiza las 3 URLs en `frontend/vercel.json` y haz push.
2. Entra a [vercel.com](https://vercel.com) → **Add New Project** → importa `PharmaSphere`:
   - **Branch:** `produccion_test`
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Environment Variables:**
     - `VITE_API_URL` = `/api`
     - Tus variables `VITE_FIREBASE_*` (están listas en `frontend/.env`).
3. Click **Deploy**.
4. Actualiza `CORS_ORIGINS` en Render con tu URL final `https://<tu-proyecto>.vercel.app`, y agrégala también en **Firebase Console → Authentication → Settings → Authorized domains**.

---

## Verificación final

- Tienda: `https://<tu-proyecto>.vercel.app/`
- Presentación interactiva: `https://<tu-proyecto>.vercel.app/ppt`
- Panel Admin: `https://<tu-proyecto>.vercel.app/admin`
- Health check: `https://<tu-proyecto>.vercel.app/health`
