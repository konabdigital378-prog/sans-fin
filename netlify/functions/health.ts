export default async function handler(): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      mode: 'netlify-firestore',
      multiplayerConfigured: true,
      message: 'Frontend Netlify actif avec Cloud Firestore comme serveur multijoueur temps réel.',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    },
  );
}
