export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="lost">
      <div>
        <h1>This trail ends here</h1>
        <p>
          The page has moved or never existed. Pick up the path from one of
          these.
        </p>
        <div>
          <a className="btn" href="/campsites">
            Explore campsites
          </a>
          <a className="btn is-quiet" href="/map">
            Open the map
          </a>
        </div>
      </div>
      <img src="/county-view-2.webp" alt="" width="640" height="424" />
    </main>
  );
}
