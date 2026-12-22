import { whatsappNumber } from "./stays.js";

export const roles = ["Owner", "Manager", "Staff member", "Other"];
// "/claim?camp=slug" is only ever built from a real slug.
export const claimPath = (slug) =>
  "/claim" + (slug ? "?camp=" + encodeURIComponent(slug) : "");
const tail = (x) => {
  const d = String(x || "").replace(/\D/g, "");
  return d.length >= 9 ? d.slice(-9) : "";
};
const domain = (x) => {
  const text = String(x || "")
    .trim()
    .toLowerCase();
  if (!text) return "";
  if (text.includes("@")) return text.split("@").pop();
  try {
    return new URL(
      /^https?:\/\//.test(text) ? text : "https://" + text,
    ).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
// Addresses anybody can open an account with say nothing about a business.
const shared =
  /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|icloud|me|aol|proton|protonmail)\.|(^|\.)(facebook|instagram|google|wixsite|wordpress|blogspot|booking|airbnb|tripadvisor|business)\./;

// What we can compare by ourselves. The camp's own number and email are shown
// to everybody, so a matching phone number alone is not proof.
export function checks(claim, camp, email) {
  const mail = String(email || "")
    .trim()
    .toLowerCase();
  const list = [];
  const own = [camp?.public_email, camp?.contact_email]
    .filter(Boolean)
    .map((x) => x.trim().toLowerCase());
  const site = domain(camp?.website);
  const from = domain(mail);
  if (own.length || (site && !shared.test(site))) {
    const strong =
      Boolean(mail) &&
      (own.includes(mail) ||
        (!shared.test(from) &&
          [site, ...own.map(domain)].some(
            (d) => d && !shared.test(d) && d === from,
          )));
    list.push({
      ok: strong,
      strong,
      text: strong
        ? "Their sign-in email matches the camp"
        : "Their sign-in email is not the camp’s email",
    });
  }
  const phones = [camp?.phone, camp?.whatsapp].map(tail).filter(Boolean);
  if (phones.length) {
    const ok = phones.includes(tail(claim.phone));
    list.push({
      ok,
      strong: false,
      text: ok
        ? "They gave the camp’s own phone number"
        : "Their phone number is not the one on the camp page",
    });
  }
  list.push({
    ok: Boolean(claim.evidence_url),
    strong: false,
    text: claim.evidence_url ? "They sent a proof file" : "No proof file",
  });
  return list;
}
// Asks the camp itself, on the number already on its page.
export function askCamp(claim, camp) {
  const to = whatsappNumber(camp?.whatsapp, camp?.phone);
  if (!to) return null;
  return (
    "https://wa.me/" +
    to +
    "?text=" +
    encodeURIComponent(
      "Hello " +
        camp.name +
        ". This is Campsites in Kenya. " +
        claim.role_at_camp +
        " (" +
        claim.phone +
        ") has asked to manage your page on our website. Is this person allowed to? Please reply YES or NO.",
    )
  );
}
// Two people cannot both be given the same camp in one go.
export const sameCamp = (claims) =>
  new Set(claims.map((c) => c.campsite_id)).size < claims.length;
export function claimError(error) {
  if (error?.code === "23505") return "We are already checking your request.";
  if (error?.code === "42501")
    return "This camp may already have an owner. Reload the page to check.";
  return error?.message || "Something went wrong. Please try again.";
}
// A private file is only opened from the folder of the person who sent it.
export const proofPath = (claim) =>
  claim.evidence_url?.startsWith(claim.user_id + "/") &&
  !claim.evidence_url.includes("..")
    ? claim.evidence_url
    : null;
