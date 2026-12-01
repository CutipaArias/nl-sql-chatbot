import { SCHEMA } from './db.js';

const URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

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
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('Falta GROQ_API_KEY');
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      messages: [{ role: 'system', content: SYSTEM }, ...history.slice(-6), { role: 'user', content: question }],
    }),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return extractSql(data.choices[0].message.content);
}
