/** @type {import('next').NextConfig} */
const nextConfig = {
  // Eski firma kartı adresi → asıl firma sayfası (aynı içerik iki adreste olmasın; arama motorları için kalıcı yönlendirme)
  async redirects() {
    return [{ source: "/firmalar/:id(\\d+)", destination: "/firma/:id", permanent: true }];
  },
  // Tarayıcı, gezilen sayfaları 60 sn hafızada tutar: kategoriden ana sayfaya dönüş anında açılır
  // (0 iken her dönüşte ana sayfa sunucuda baştan hazırlanıp ~450 KB yeniden indiriliyordu)
  experimental: {
    staleTimes: {
      dynamic: 60,
      static: 300,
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
