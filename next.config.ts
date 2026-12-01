import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    // The home page is the chat; proxy.ts sends signed-out visitors to /login.
    return [{ source: "/", destination: "/chat", permanent: false }];
  },
};

export default nextConfig;
