import { withPayload } from "@payloadcms/next/withPayload";

const isProd = process.env.NODE_ENV === "production";

/** Origin of the public media bucket/CDN (empty when media is stored locally). */
const mediaUrl = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL) : null;
const mediaOrigin = mediaUrl ? mediaUrl.origin : "";

/** `next/image` may only optimise files from our own origin and the media bucket. */
const mediaRemotePatterns = mediaUrl
  ? [{ protocol: mediaUrl.protocol.replace(":", ""), hostname: mediaUrl.hostname, port: mediaUrl.port }]
  : [];

/**
 * Content-Security-Policy. Next.js hydration needs inline scripts, so `script-src` keeps
 * 'unsafe-inline' (a nonce would force every page to render dynamically). Everything else is
 * locked to our own origin, the media bucket and Cloudflare Turnstile.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isProd ? "" : "'unsafe-eval'"} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${mediaOrigin}`,
  `media-src 'self' blob: ${mediaOrigin}`,
  "font-src 'self' data:",
  `connect-src 'self' ${mediaOrigin} ${isProd ? "" : "ws: wss:"}`,
  "frame-src 'self' https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  isProd ? "upgrade-insecure-requests" : "",
]
  .filter(Boolean)
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Node server build (Payload needs a runtime). `standalone` keeps the Docker image small.
  output: "standalone",
  trailingSlash: false,
  poweredByHeader: false,
  images: { remotePatterns: mediaRemotePatterns },
  async redirects() {
    return [
      // Creative Output now lives with the other insights.
      { source: "/creative-output", destination: "/insights/creative-output", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Uploaded SVGs can contain script. Opened directly they are sandboxed and cannot run it.
        // Videos are left out: Safari will not play a video whose response carries `sandbox`.
        source: "/api/media/file/:path((?!.*\\.mp4$).*)",
        headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'; sandbox" }],
      },
    ];
  },
};

export default withPayload(nextConfig);
