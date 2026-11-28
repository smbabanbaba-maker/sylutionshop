// Keep the original Vercel host as a compatibility alias, but present
// the customer-facing SYBANO domain in the browser address bar.
const legacyHosts = [
  "sylutionshop.vercel.app",
  "sylutionshop-sayyeed.vercel.app",
  "sylutionshop-git-main-sayyeed.vercel.app"
];
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return legacyHosts.map(host => ({
      source: "/:path*",
      has: [{type:"host",value:host}],
      destination: "https://sybano.com/:path*",
      permanent: true
    }));
  }
};
export default nextConfig;
