import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds plain HTML files into out/ for shared hosting (Bluehost).
// Headers and redirects for that build live in public/.htaccess instead.
const isStatic = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  // This app lives inside another repo — pin the workspace root to this folder.
  turbopack: { root: __dirname },
  ...(isStatic
    ? { output: "export" as const, trailingSlash: true, images: { unoptimized: true } }
    : { images: { formats: ["image/avif" as const, "image/webp" as const] } }),
};

if (!isStatic) {
  nextConfig.headers = async () => {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
        ],
      },
    ];
  };
  // the kids pouches were merged into Yogurt en Pouch (variants 8+)
  nextConfig.redirects = async () => [
    { source: "/productos/yogurt-pouches-ninos", destination: "/productos/yogurt-en-pouch?v=8", permanent: true },
  ];
}

export default nextConfig;
