import { SCHEMA } from './db.js';

// Cualquier proveedor compatible con la API de OpenAI (Groq, Gemini, OpenAI...).
// Por defecto usa Gemini si hay GEMINI_API_KEY, y Groq si hay GROQ_API_KEY.
function config() {
  if (process.env.LLM_API_KEY) {
    return {
      key: process.env.LLM_API_KEY,
      url: process.env.LLM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: process.env.LLM_MODEL || 'gemini-3.8-flash',
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      key: process.env.GEMINI_API_KEY,
      url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: process.env.LLM_MODEL || 'gemini-3.8-flash',
    };
  }
  return {
    key: process.env.GROQ_API_KEY,
    url: 'https://api.groq.com/openai/v1',
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  };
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

export async function toSql(question, history = []) {
  const { key, url, model } = config();
  if (!key) throw new Error('Falta la API key del LLM (GEMINI_API_KEY o GROQ_API_KEY)');
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0,
      messages: [{ role: 'system', content: SYSTEM }, ...history.slice(-6), { role: 'user', content: question }],
    }),
  };
  // Reintenta ante 429/503 (alta demanda temporal del proveedor).
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    res = await fetch(`${url}/chat/completions`, init);
    if (res.status !== 429 && res.status !== 503) break;
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  if (!res.ok) throw new Error(`LLM ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return extractSql(data.choices[0].message.content);
}
