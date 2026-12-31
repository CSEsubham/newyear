import type { Metadata } from "next";

export function homepageMetadata(host?: string | null): Metadata {
  const deployment =
    process.env.SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    host ||
    "localhost:3000";
  const site = new URL(
    /^https?:\/\//.test(deployment)
      ? deployment
      : (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(deployment)
          ? "http://"
          : "https://") + deployment,
  );
  const base = new URL(site.origin);
  const title = "A New Year’s Surprise for You | 2027";
  const description =
    "Meet me at midnight for our first New Year together. A love letter, a few little promises, and a photo booth for two are waiting for you.";
  const image = {
    url: new URL("/share-card", base),
    width: 1200,
    height: 630,
    type: "image/png",
    alt: "Two bunnies holding a love letter beneath pink and green party flags",
  };
  return {
    metadataBase: base,
    title,
    description,
    alternates: { canonical: base },
    openGraph: {
      type: "website",
      url: base,
      siteName: "Our First New Year",
      locale: "en_IN",
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
