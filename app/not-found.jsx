import { picture } from "../lib/pictures";
export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="lost">
      <div>
        <h1>This trail ends here</h1>
        <p>
          This page has moved, or it was never here. Try one of these instead.
        </p>
        <div>
          <a className="btn" href="/campsites">
            See campsites
          </a>
          <a className="btn is-quiet" href="/map">
            Open the map
          </a>
        </div>
      </div>
      <img
        {...picture("/county-view-2.webp", "640px")}
        alt=""
        width="640"
        height="424"
      />
    </main>
  );
}
