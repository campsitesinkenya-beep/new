import { ClipboardList, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { db, read } from "../lib/data";
import GuestApplication from "./guest-application";

export default async function HostLanding() {
  const [counties, seats] = await Promise.all([
    read(db.from("counties").select("id,name").order("name")),
    read(db.from("constituencies").select("id,name,county_id").order("name")),
  ]);
  return (
    <main className="host-apply application-page">
      <div className="application-banner">
        <div>
          <h1>List your campsite</h1>
          <p>
            Add your details and preview your free listing before you submit.
            You can create an account afterwards.
          </p>
        </div>
        <img src="/county-view-0.webp" alt="" width="540" height="220" />
      </div>
      <div className="host-apply-grid">
        <GuestApplication counties={counties} seats={seats} />
        <aside className="host-prep">
          <h2>
            <ClipboardList size={22} aria-hidden="true" /> What you’ll need
          </h2>
          <ul>
            <li>Your campsite name and location</li>
            <li>A short description of the stay</li>
            <li>A phone number and private contact email</li>
          </ul>
          <h2>
            <ShieldCheck size={22} aria-hidden="true" /> After you submit
          </h2>
          <p>
            We review your listing before it goes live. Link it to a free
            account to add photos and manage enquiries.
          </p>
          <Link href="/account?listings">Manage an existing listing</Link>
        </aside>
      </div>
    </main>
  );
}
