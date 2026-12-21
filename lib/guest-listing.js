import { db, read } from "./data";

const key = "camp-kenya-guest-listing";
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function listingReceipt() {
  try {
    const value = localStorage.getItem(key) || "";
    return uuidPattern.test(value) ? value : "";
  } catch {
    return "";
  }
}

export function storeListingReceipt(receipt) {
  try {
    localStorage.setItem(key, receipt);
  } catch {
    // The receipt is also shown on the confirmation page.
  }
}

export async function attachGuestListing(receipt) {
  if (!uuidPattern.test(receipt))
    throw Error("Enter the receipt from your listing application.");
  await read(db.rpc("ck_attach_guest_listing", { receipt }));
  try {
    if (listingReceipt() === receipt) localStorage.removeItem(key);
  } catch {
    // Linking the campsite does not depend on browser storage.
  }
}
