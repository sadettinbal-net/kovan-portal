/** @type {import('next').NextConfig} */
const nextConfig = {
  // Eski firma kartı adresi → asıl firma sayfası (aynı içerik iki adreste olmasın; arama motorları için kalıcı yönlendirme)
  async redirects() {
    return [{ source: "/firmalar/:id(\\d+)", destination: "/firma/:id", permanent: true }];
  },
  experimental: {
    staleTimes: {
      dynamic: 0,
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ugnyldayssftqvpoyywm.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
