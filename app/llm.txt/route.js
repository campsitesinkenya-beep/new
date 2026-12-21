// People often type the name without its “s”.
export function GET() {
  return new Response(null, {
    status: 308,
    headers: { Location: "/llms.txt" },
  });
}
