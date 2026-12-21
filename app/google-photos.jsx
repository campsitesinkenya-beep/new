"use client";
import { useEffect, useState } from "react";

// Google allows its photos to be shown live with credit, but not stored.
export default function GooglePhotos({ slug, name, children }) {
  const [data, set] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/place-photos?camp=" + encodeURIComponent(slug), {
      signal: controller.signal,
    })
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((next) => next?.photos?.length && set(next))
      .catch(() => {
        // The illustration stays when photos are unavailable.
      });
    return () => controller.abort();
  }, [slug]);
  if (!data) return children;
  return (
    <figure className="google-photos">
      <div data-count={Math.min(3, data.photos.length)}>
        {data.photos.slice(0, 3).map((p, i) => (
          <span key={p.url}>
            <img
              src={p.url}
              alt={name + ", photo " + (i + 1) + " from Google Maps"}
              referrerPolicy="no-referrer"
              onError={() => set(null)}
            />
            {p.by && (
              <small>
                {p.link ? (
                  <a href={p.link} target="_blank" rel="noopener noreferrer">
                    {p.by}
                  </a>
                ) : (
                  p.by
                )}
              </small>
            )}
          </span>
        ))}
      </div>
      <figcaption>
        Photos from{" "}
        <a href={data.maps} target="_blank" rel="noopener noreferrer">
          <span translate="no">Google Maps</span>
        </a>
        , added by visitors.
      </figcaption>
    </figure>
  );
}
