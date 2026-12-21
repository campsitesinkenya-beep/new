"use client";
import { useState } from "react";
import { picture } from "../../lib/pictures";

export default function ProductPhotos({ images, name }) {
  const [at, show] = useState(0);
  const main = images[at];
  return (
    <div className="shop-photos">
      <div>
        {main && (
          <img
            {...picture(main.url, "(max-width: 900px) 92vw, 560px")}
            alt={main.alt || name}
            width="640"
            height="640"
            fetchPriority="high"
          />
        )}
      </div>
      {images.length > 1 && (
        <ul>
          {images.map((x, i) => (
            <li key={x.url}>
              <button
                type="button"
                aria-label={"Photo " + (i + 1)}
                aria-pressed={i === at}
                onClick={() => show(i)}
              >
                <img {...picture(x.url, "80px")} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
