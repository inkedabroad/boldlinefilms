import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handleJourney, type Entry, type JourneyStore, type Settings, type Proofreader } from '../../src/server/journey-core';

// Photos and the entry list live in Netlify Blobs, which needs no extra account or keys.
function blobStore(): JourneyStore {
  const store = getStore({ name: 'journey', consistency: 'strong' });
  return {
    getIndex: async () => ((await store.get('index', { type: 'json' })) as Entry[] | null) ?? [],
    setIndex: async (entries) => { await store.setJSON('index', entries); },
    getPhoto: async (id) => (await store.get(`photo/${id}`, { type: 'arrayBuffer' })) ?? null,
    setPhoto: async (id, bytes) => { await store.set(`photo/${id}`, bytes); },
    deletePhoto: async (id) => { await store.delete(`photo/${id}`); },
    getCountries: async () => ((await store.get('countries', { type: 'json' })) as string[] | null) ?? null,
    setCountries: async (codes) => { await store.setJSON('countries', codes); },
    getSettings: async () => ((await store.get('settings', { type: 'json' })) as Settings | null) ?? null,
    setSettings: async (settings) => { await store.setJSON('settings', settings); },
  };
}

/**
 * The writing check on the Journal desk. It asks Claude to fix spelling, grammar and punctuation
 * while keeping Dakota's words, voice and order. Needs ANTHROPIC_API_KEY in Netlify's environment variables.
 */
function claudeProofreader(): Proofreader | undefined {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return undefined;
  return async (pieces) => {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 16000,
        system: [
          'You proofread the personal travel writing and photo captions of Dakota Weik, a tattoo ethnographer and filmmaker.',
          'Fix spelling, grammar, punctuation and capitalization only.',
          'Keep his words, his voice, his meaning, his sentence order and his paragraph breaks. Do not rewrite, shorten, expand or add anything.',
          'Never add dashes or hyphens of any kind.',
          'You receive a JSON array of strings. Reply with only a JSON array of the corrected strings, the same length and in the same order. Leave empty strings empty.',
        ].join(' '),
        messages: [{ role: 'user', content: JSON.stringify(pieces) }],
      }),
    });
    if (!res.ok) throw new Error(`Claude answered ${res.status}`);
    const data = await res.json();
    const text: string = data?.content?.find((c: any) => c.type === 'text')?.text ?? '';
    const start = text.indexOf('['), end = text.lastIndexOf(']');
    return JSON.parse(text.slice(start, end + 1));
  };
}

export default async (req: Request) => {
  try {
    return await handleJourney(req, blobStore(), process.env.HQ_PASSWORD ?? '', claudeProofreader());
  } catch (error) {
    console.error('journey', error);
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};

export const config: Config = { path: ['/api/journey', '/api/journey/*'] };
