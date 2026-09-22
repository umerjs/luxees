/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // The existing Vite application has legacy diagnostics; Next routes are validated separately as they migrate.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
