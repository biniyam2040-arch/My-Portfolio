import { describe, expect, it } from "vitest";
import {
  DEFAULT_IMAGES,
  getDefaultPortfolioContent,
  normalizePortfolioContent,
} from "@/lib/portfolio-store";
import { projects } from "@/data/projects";

describe("Portfolio store & Evangadi Forum config", () => {
  it("points Evangadi Forum to the updated live URL", () => {
    const forum = projects.find((p) => p.id === "evangadi-forum");
    expect(forum).toBeDefined();
    expect(forum.demo).toBe("https://evangadi-forum-bini.vercel.app/");
    expect(forum.statusKey).toBe("projects.status.live");
  });

  it("normalizes custom projects, skills, and hero/about images with safe defaults", () => {
    const defaults = getDefaultPortfolioContent();
    expect(defaults.images).toEqual(DEFAULT_IMAGES);

    const normalized = normalizePortfolioContent({
      projects: [
        {
          id: "custom-1",
          title: "Custom App",
          demo: "https://example.com",
          image: "data:image/webp;base64,abc",
          categories: ["ai"],
          technologies: ["React", "Gemini"],
        },
      ],
      skillCategories: [{ id: "custom-cat", title: "Cloud", skills: ["Docker", "Vercel"] }],
      images: { heroImage: "https://example.com/hero.jpg" },
    });

    expect(normalized.projects).toHaveLength(1);
    expect(normalized.projects[0].image).toBe("data:image/webp;base64,abc");
    expect(normalized.skillCategories[0].skills).toEqual(["Docker", "Vercel"]);
    expect(normalized.images.heroImage).toBe("https://example.com/hero.jpg");
    expect(normalized.images.aboutImage).toBe(DEFAULT_IMAGES.aboutImage);
  });
});
