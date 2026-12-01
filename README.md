# NL-SQL Chatbot

Chatbot que consulta y modifica una base de datos SQL usando lenguaje natural.

- **LLM:** Gemini (o Groq, cualquier API compatible con OpenAI) traduce la pregunta a SQL.
- **BD:** SQLite en memoria (`node:sqlite`, sin dependencias nativas) con `customers`, `products` y `orders`.
- **Seguridad:** solo una sentencia `SELECT/INSERT/UPDATE/DELETE`; DDL y `PRAGMA` bloqueados; las escrituras piden confirmación en la interfaz.
- **Cero dependencias npm.** Requiere Node >= 22.5.

## Ejecutar en local

```bash
cp .env.example .env        # pon tu GEMINI_API_KEY (aistudio.google.com/apikey) o GROQ_API_KEY
export GROQ_API_KEY=...     # PowerShell: $env:GROQ_API_KEY="..."
npm start                   # http://localhost:3000
npm test
```

## Despliegue automático

`.github/workflows/deploy.yml`: en cada push a `main` corre los tests y, si pasan, llama al *Deploy Hook* de Render.

1. En Render: *New → Web Service* desde este repo (runtime Docker, plan Free). Añade la variable `GROQ_API_KEY`.
2. Desactiva *Auto-Deploy* y copia el **Deploy Hook** (Settings).
3. En GitHub: *Settings → Secrets → Actions* → `RENDER_DEPLOY_HOOK`.

## Ejemplos

- "Muestra los 3 productos más caros"
- "¿Qué cliente de Tacna compró más unidades?"
- "Sube 10% el precio de los muebles" *(pide confirmación)*
- "Agrega un cliente llamado Pedro de Puno"
