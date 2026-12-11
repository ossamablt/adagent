// The browser calls /api/generate on this same site. This handler runs on the
// Next.js server and forwards the request to the NestJS API, so the backend
// address is never exposed and there are no CORS problems.
const API_URL = process.env.API_URL ?? "http://localhost:4000";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/generations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return Response.json(
      { message: "The ad service is unreachable. Try again later." },
      { status: 502 },
    );
  }

  // Pass the API's answer (and status code) straight through.
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  });
}
