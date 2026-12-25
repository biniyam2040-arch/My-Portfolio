import chatPreview from "@/assets/biniyam-chatgpt-preview.png.asset.json";
import netflixPreview from "@/assets/biniyam-netflix-preview.png.asset.json";

export const projectFilters = ["all", "web", "ai"];
export const projects = [
  { id: "evangadi-forum", number: "01", title: "Evangadi Forum", descriptionKey: "projects.items.forum.description", detailKey: "projects.items.forum.detail", categories: ["web"], technologies: [], statusKey: "projects.status.unavailable", demo: "https://evangadi-forum-bini.vercel.app/dashboard", artwork: "code" },
  { id: "chatgpt", number: "02", title: "ChatGPT Interface", descriptionKey: "projects.items.chatgpt.description", detailKey: "projects.items.chatgpt.detail", categories: ["ai", "web"], technologies: [], statusKey: "projects.status.live", demo: "https://chatgpt-three-woad.vercel.app", image: chatPreview.url },
  { id: "netflix", number: "03", title: "Netflix Interface", descriptionKey: "projects.items.netflix.description", detailKey: "projects.items.netflix.detail", categories: ["web"], technologies: [], statusKey: "projects.status.live", demo: "https://netflix-bini.vercel.app", image: netflixPreview.url },
];
