// Cloudflare Pages Function: /api/notes
// Переменные в Cloudflare Pages → Settings → Environment variables / Bindings:
//   NOTES_KV        — привязка KV Namespace для сохранения заметок админа
//   ADMIN_PASSWORD  — секретный пароль админа (если не задан, используется 'hive')

const ALLOWED = new Set(['s1', 's2']);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const section = url.searchParams.get('section');
  if (!ALLOWED.has(section)) return json({ error: 'Invalid section' }, 400);
  if (!env.NOTES_KV) return json({ error: 'NOTES_KV binding missing' }, 500);

  const raw = await env.NOTES_KV.get(`notes:${section}`);
  if (!raw) return json(null);
  try {
    return json(JSON.parse(raw));
  } catch {
    return json(null);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.NOTES_KV) return json({ error: 'NOTES_KV binding missing' }, 500);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const expectedPassword = env.ADMIN_PASSWORD || 'hive';
  if (typeof body.password !== 'string' || body.password !== expectedPassword) {
    return json({ error: 'Неверный пароль' }, 401);
  }

  const section = body.section;
  if (!ALLOWED.has(section)) return json({ error: 'Invalid section' }, 400);

  const data = body.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return json({ error: 'Invalid data' }, 400);
  }

  const clean = {};
  for (const [k, v] of Object.entries(data)) {
    if (Array.isArray(v)) {
      clean[k] = v
        .filter(x => typeof x === 'string' && x.trim())
        .map(x => x.slice(0, 300));
    }
  }

  await env.NOTES_KV.put(`notes:${section}`, JSON.stringify(clean));
  return json({ ok: true });
}
