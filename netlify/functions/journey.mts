import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handleJourney, type Entry, type JourneyStore, type Settings } from '../../src/server/journey-core';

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

export default async (req: Request) => {
  try {
    return await handleJourney(req, blobStore(), process.env.HQ_PASSWORD ?? '');
  } catch (error) {
    console.error('journey', error);
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};

export const config: Config = { path: ['/api/journey', '/api/journey/*'] };
