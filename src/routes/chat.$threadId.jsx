import { createFileRoute } from "@tanstack/react-router";
import MiliChat from "@/components/milichat/MiliChat";

export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "MiliChat — Million Wariso’s AI Portfolio Guide" },
      { name: "description", content: "Explore Million Wariso’s journey, skills, experience, and projects with MiliChat in English, Amharic, Afaan Oromo, or Arabic." },
      { property: "og:title", content: "MiliChat — Million Wariso’s AI Portfolio Guide" },
      { property: "og:description", content: "A multilingual, source-grounded guide to Million Wariso’s work." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const { threadId } = Route.useParams();
  return <MiliChat threadId={threadId} />;
}
