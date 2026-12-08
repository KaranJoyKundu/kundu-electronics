import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kundu Electronics",
    short_name: "Kundu Electronics",
    description: "Electronics components, project kits and technical support in Khulna, Bangladesh.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbfaf7",
    theme_color: "#fbfaf7",
    icons: [
      { src: "/images/brand/logo.png", sizes: "any", type: "image/png" }
    ],
    categories: ["shopping", "education", "technology"],
    lang: "en-BD"
  };
}
