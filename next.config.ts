import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O "N" do modo de desenvolvimento fica à direita, longe do menu lateral.
  devIndicators: { position: "bottom-right" },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
