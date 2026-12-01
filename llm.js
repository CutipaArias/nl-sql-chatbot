import { SCHEMA } from './db.js';

// Proveedores compatibles con la API de OpenAI. Se prueban en orden:
// el configurado con API key (LLM_API_KEY / GEMINI_API_KEY / GROQ_API_KEY)
// y, como respaldo sin key, Pollinations.
function providers() {
  const list = [];
  if (process.env.LLM_API_KEY) {
    list.push({
      name: 'custom',
      key: process.env.LLM_API_KEY,
      url: process.env.LLM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: process.env.LLM_MODEL || 'gemini-3.8-flash',
    });
  }
  if (process.env.OPENROUTER_API_KEY) {
    list.push({
      name: 'openrouter',
      key: process.env.OPENROUTER_API_KEY,
      url: 'https://openrouter.ai/api/v1',
      model: process.env.OPENROUTER_MODEL || 'openrouter/free',
    });
  }
  if (process.env.GROQ_API_KEY) {
    list.push({
      name: 'groq',
      key: process.env.GROQ_API_KEY,
      url: 'https://api.groq.com/openai/v1',
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    });
  }
  if (process.env.GEMINI_API_KEY) {
    list.push({
      name: 'gemini',
      key: process.env.GEMINI_API_KEY,
      url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: process.env.LLM_MODEL || 'gemini-3.8-flash',
    });
  }
  list.push({ name: 'pollinations', key: '', url: 'https://text.pollinations.ai/openai', model: 'openai-fast' });
  return list;
}

const SYSTEM = `Eres un traductor de lenguaje natural a SQL para SQLite.
Esquema:
${SCHEMA}
Reglas:
- Responde SOLO con una sentencia SQL, sin explicación ni markdown.
- Usa únicamente SELECT, INSERT, UPDATE o DELETE (una sola sentencia).
- Para búsquedas de texto usa LIKE con comparación insensible a mayúsculas.
- Si la petición no se puede resolver con este esquema, responde exactamente: IMPOSIBLE`;

export function extractSql(text) {
  return text.replace(/```(?:sql)?/gi, '').trim();
}

async function ask(p, messages) {
  const headers = { 'content-type': 'application/json' };
  if (p.key) headers.authorization = `Bearer ${p.key}`;
  const res = await fetch(`${p.url}/chat/completions`, {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ model: p.model, temperature: 0, messages }),
  });
  if (!res.ok) throw new Error(`${p.name} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return extractSql(data.choices[0].message.content);
}

export async function toSql(question, history = []) {
  const messages = [{ role: 'system', content: SYSTEM }, ...history.slice(-6), { role: 'user', content: question }];
  const errors = [];
  for (const p of providers()) {
    try {
      return await ask(p, messages);
    } catch (e) {
      errors.push(e.message); // cuota, alta demanda o timeout: pasa al siguiente proveedor
    }
  }
  throw new Error(`Ningún proveedor LLM respondió. ${errors.join(' | ')}`);
}
