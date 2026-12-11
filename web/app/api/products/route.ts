// Same idea as /api/generate: the browser talks to Next.js, Next.js talks to
// the NestJS API.
const API_URL = process.env.API_URL ?? "http://localhost:4000";

export async function GET() {
  try {
    const upstream = await fetch(`${API_URL}/products`, { cache: "no-store" });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return Response.json(
      { message: "The ad service is unreachable. Try again later." },
      { status: 502 },
    );
  }
}
