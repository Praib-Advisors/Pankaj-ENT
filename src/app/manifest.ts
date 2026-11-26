import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pankaj ENT Hospital, Lucknow",
    short_name: "Pankaj ENT",
    description: "Ear, nose, throat and head & neck care in Alambagh, Lucknow. Request appointments and find hospital information.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f3ff",
    theme_color: "#192273",
    lang: "en-IN",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "Book appointment", url: "/book-appointment/" },
      { name: "Contact", url: "/contact-us/" },
    ],
  };
}
