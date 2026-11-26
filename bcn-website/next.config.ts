import type { NextConfig } from "next";
import path from "path";

const supabaseImageHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : "hjcskfmssgpdgrhhqzvk.supabase.co";
  } catch {
    return "hjcskfmssgpdgrhhqzvk.supabase.co";
  }
})();

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/shop",
        has: [{ type: "host", value: "(?:(?:www\\.)?basecampnorthpa\\.com|shop\\.basecampnorthpa\\.com)" }],
        destination: "https://shop.basecampnorthpa.com/",
        permanent: true
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.basecampnorthpa.com" }],
        destination: "https://basecampnorthpa.com/:path*",
        permanent: true
      }
    ];
  },
  outputFileTracingRoot: path.join(__dirname),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseImageHost,
        pathname: "/storage/v1/object/public/product-images/**"
      }
    ]
  }
};

export default nextConfig;
