import { createClient } from "@supabase/supabase-js";
import { endpoint } from "../../../../lib/public-config";
import { origin } from "../../../../lib/seo";
const escape = (s) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
export function letter({ body, link }, site) {
  const url = site + link;
  return {
    text: body + "\n\n" + url + "\n\nCampsites in Kenya",
    html:
      '<div style="font:16px/1.6 sans-serif;color:#173f28;max-width:520px"><p>' +
      escape(body) +
      '</p><p><a href="' +
      escape(url) +
      '" style="display:inline-block;background:#186746;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">Open</a></p><p style="color:#55665b;font-size:14px">Campsites in Kenya</p></div>',
  };
}
// Sends waiting shop emails with Resend. Does nothing until the server has
// RESEND_API_KEY. A letter is marked first, so it cannot go out twice.
export async function sendMail(ctx) {
  const key = process.env.RESEND_API_KEY,
    secret = process.env.SUPABASE_SECRET_KEY,
    site = origin();
  if (!key || !secret || !site) return 0;
  let sent = 0;
  try {
    const db =
      ctx?.db ||
      createClient(endpoint, secret, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    const { data = [] } = await db
      .from("email_outbox")
      .select("id,to_email,subject,body,link,attempts")
      .is("sent_at", null)
      .lt("attempts", 3)
      .gt("created_at", new Date(Date.now() - 172800000).toISOString())
      .or("link.like./shop/%,link.eq./account?shop=1")
      .order("id")
      .limit(10);
    for (const mail of data || []) {
      const mine = await db
        .from("email_outbox")
        .update({ attempts: mail.attempts + 1 })
        .eq("id", mail.id)
        .eq("attempts", mail.attempts)
        .is("sent_at", null)
        .select("id");
      if (mine.error || !mine.data.length) continue;
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": "outbox-" + mail.id,
        },
        body: JSON.stringify({
          from:
            process.env.SHOP_EMAIL_FROM ||
            "Campsites in Kenya <orders@campsitesinkenya.co.ke>",
          reply_to: "campsitesinkenya@gmail.com",
          to: [mail.to_email],
          subject: mail.subject,
          ...letter(mail, site),
        }),
        signal: AbortSignal.timeout(8000),
      });
      await db
        .from("email_outbox")
        .update(
          response.ok
            ? { sent_at: new Date().toISOString(), error: null }
            : { error: "Resend " + response.status },
        )
        .eq("id", mail.id);
      if (response.ok) sent++;
    }
  } catch {
    console.error("Shop email could not be sent");
  }
  return sent;
}
