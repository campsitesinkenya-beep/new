import { sendMail } from "./send";
// Asks the server to send waiting shop emails. It takes no input and tells
// the caller nothing about them.
export async function POST() {
  await sendMail();
  return new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}
