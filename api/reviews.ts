/**
 * GET /api/reviews: nota, total e até 5 avaliações da FarmaSousa, direto do Google (Places API New).
 * A chave fica só no servidor (GOOGLE_PLACES_API_KEY na Vercel) e nunca chega ao navegador.
 * Sem cache de propósito: as regras do Google só deixam guardar o ID do lugar, não a nota nem os comentários.
 */
declare const process: { env: Record<string, string | undefined> };

const PLACE_ID = 'ChIJtZiSBcM1qQcRLqQTDQEoFGU';
const FIELDS = 'rating,userRatingCount,googleMapsUri,reviews';

interface GoogleReview {
  rating?: number;
  relativePublishTimeDescription?: string;
  text?: { text?: string };
  googleMapsUri?: string;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
}
interface GooglePlace {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: GoogleReview[];
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export async function GET(): Promise<Response> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return json({ error: 'not_configured' }, 503);
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${PLACE_ID}?languageCode=pt-BR&regionCode=BR`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error('Places API', res.status, await res.text());
      return json({ error: 'upstream' }, 502);
    }
    const place = (await res.json()) as GooglePlace;
    if (!place.rating || !place.userRatingCount) return json({ error: 'empty' }, 502);
    return json({
      rating: place.rating,
      total: place.userRatingCount,
      url: place.googleMapsUri ?? '',
      reviews: (place.reviews ?? []).map((r) => ({
        author: r.authorAttribution?.displayName ?? '',
        authorUrl: r.authorAttribution?.uri ?? '',
        photo: r.authorAttribution?.photoUri ?? '',
        rating: r.rating ?? 0,
        when: r.relativePublishTimeDescription ?? '',
        text: r.text?.text ?? '',
        url: r.googleMapsUri ?? '',
      })),
    });
  } catch (err) {
    console.error('Places API', err);
    return json({ error: 'upstream' }, 502);
  }
}
