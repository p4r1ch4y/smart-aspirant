import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";
import { buildStamp } from "./src/utils/buildStamp";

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
};

export default withPWA(nextConfig);
