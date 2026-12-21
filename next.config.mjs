const year = "public, max-age=31536000, immutable";
export default {
  poweredByHeader: false,
  async rewrites() {
    return {
      // Browsers that can read AVIF get the smaller copy of each picture.
      beforeFiles: [
        {
          source: "/img/:name.webp",
          has: [{ type: "header", key: "accept", value: ".*image/avif.*" }],
          destination: "/img/:name.avif",
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        // Lets the back button show a public page again without loading it.
        source:
          "/:page(|campsites|destinations|counties|constituencies|camping-types|guides|map|pricing|shop|brand|privacy|terms)/:slug*",
        headers: [{ key: "Cache-Control", value: "private, no-cache" }],
      },
      {
        // Change the name, or the ?v= number, whenever one of these changes.
        source: "/img/:name*",
        headers: [
          { key: "Cache-Control", value: year },
          { key: "Vary", value: "Accept" },
        ],
      },
      {
        source: "/:folder(SVG|brands|brand)/:name+",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
      {
        source: "/:name([^/]+\\.webp)",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
};
