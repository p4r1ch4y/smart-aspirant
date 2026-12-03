import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";
import { buildStamp } from "./src/utils/buildStamp";
import { securityHeaders } from "./src/utils/securityHeaders";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  workboxOptions: {
    skipWaiting: true,
  },
});

const nextConfig: NextConfig = {
  // Shown in Settings; stamped once per build (see src/utils/buildStamp.ts).
  env: {
    NEXT_PUBLIC_APP_VERSION: buildStamp(),
  },
  // Recommended talk thumbnails. The optimizer fetches them server side, so visitors'
  // browsers do not contact YouTube until they press play.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" }],
  },
  // No "X-Powered-By: Next.js" header.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders({
          dev: process.env.NODE_ENV === "development",
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
        }),
      },
    ];
  },
};

export default withPWA(nextConfig);
