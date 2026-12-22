import test from "node:test";
import assert from "node:assert/strict";
import {
  askCamp,
  checks,
  claimError,
  claimPath,
  proofPath,
  sameCamp,
} from "../lib/claims.js";

const camp = {
  name: "River Camp",
  phone: "0712 345 678",
  whatsapp: null,
  public_email: "stay@rivercamp.co.ke",
  website: "https://www.rivercamp.co.ke/home",
};
const claim = { phone: "+254712345678", role_at_camp: "Jane, Owner" };
const strong = (c, k, mail) => checks(k, c, mail).some((x) => x.strong);

test("an email from the camp's own address is strong proof", () => {
  assert.ok(strong(camp, claim, "Stay@RiverCamp.co.ke"));
  assert.ok(strong(camp, claim, "jane@rivercamp.co.ke"));
  assert.ok(!strong(camp, claim, "jane@gmail.com"));
  assert.ok(!strong(camp, claim, null));
});
test("a free email address only counts when it is the very same one", () => {
  const free = { name: "A", public_email: "rivercamp@gmail.com" };
  assert.ok(strong(free, claim, "rivercamp@gmail.com"));
  assert.ok(!strong(free, claim, "other@gmail.com"));
  const social = { name: "A", website: "https://facebook.com/river" };
  assert.ok(!strong(social, claim, "x@facebook.com"));
});
test("a matching phone number helps but is never strong proof", () => {
  const [, phone] = checks(claim, camp, "x@gmail.com");
  assert.ok(phone.ok);
  assert.equal(phone.strong, false);
  assert.ok(!checks({ phone: "0700000000" }, camp, "")[1].ok);
});
test("the camp is asked on its own number, not the claimant's", () => {
  const link = askCamp({ ...claim, phone: "0799999999" }, camp);
  assert.ok(link.startsWith("https://wa.me/254712345678?text="));
  assert.equal(askCamp(claim, { name: "A" }), null);
});
test("proof files open only from the sender's folder", () => {
  assert.equal(
    proofPath({ user_id: "u1", evidence_url: "u1/claims/a.pdf" }),
    "u1/claims/a.pdf",
  );
  assert.equal(proofPath({ user_id: "u1", evidence_url: "u2/a.pdf" }), null);
  assert.equal(
    proofPath({ user_id: "u1", evidence_url: "u1/../u2/a.pdf" }),
    null,
  );
  assert.ok(!proofPath({ user_id: "u1", evidence_url: null }));
});
test("small helpers", () => {
  assert.equal(claimPath("river-camp"), "/claim?camp=river-camp");
  assert.equal(claimPath(), "/claim");
  assert.ok(sameCamp([{ campsite_id: 1 }, { campsite_id: 1 }]));
  assert.ok(!sameCamp([{ campsite_id: 1 }, { campsite_id: 2 }]));
  assert.match(claimError({ code: "23505" }), /already checking/);
});
