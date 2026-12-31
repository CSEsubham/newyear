import type { MetadataRoute } from "next";
// Let crawlers see noindex on pages and fetch the public share card.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" } };
}
