import { createFileRoute } from "@tanstack/react-router";
import Portfolio from "@/components/portfolio/Portfolio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Biniyam Weldemikael — Full-Stack & AI Application Developer" },
      { name: "description", content: "Biniyam Weldemikael builds practical digital experiences and AI-powered applications. Explore his journey, skills, experience, and projects." },
      { property: "og:title", content: "Biniyam Weldemikael — Full-Stack & AI Application Developer" },
      { property: "og:description", content: "Building digital experiences. Engineering intelligent solutions with purpose." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <Portfolio />;
}
