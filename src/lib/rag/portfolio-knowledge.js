import { experience, profile, socialLinks } from "@/data/profile";
import { journeyPhases } from "@/data/journey";
import { projects } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import en from "@/i18n/translations/en";

export function getPortfolioSources() {
  return [
    {
      id: "portfolio-profile",
      original_filename: "Portfolio — Profile and education",
      content: `${en.about.lead}\n${en.about.paragraph1}\n${en.about.paragraph2}\n${en.about.paragraph3}\nEducation: ${profile.degree} at ${profile.university}; ${en.about.degree}. ${en.about.scholarship}: ${en.about.course}, ${en.about.completed}. Location: ${profile.location}. Philosophy: ${en.about.philosophy}. Approved social links: ${socialLinks.map((link) => `${link.label}: ${link.url}`).join("; ")}.`,
    },
    {
      id: "portfolio-journey",
      original_filename: "Portfolio — Evangadi Tech learning journey",
      content: `${en.journey.description} ${en.journey.period}. ${journeyPhases.map((phase) => `${en.journey.phases[phase.id].title}: ${phase.topics.join(", ")}`).join("\n")}\n${en.journey.developing}.`,
    },
    {
      id: "portfolio-skills",
      original_filename: "Portfolio — Technical skills",
      content: skillCategories.map((category) => `${en.skills.categories[category.id]}: ${category.skills.join(", ")}`).join("\n"),
    },
    {
      id: "portfolio-experience",
      original_filename: "Portfolio — Experience and leadership",
      content: experience.map((item) => {
        const keys = item.roleKey.split(".");
        const itemKey = keys[2];
        return `${en.experience.items[itemKey].role} — ${item.organization}. ${en.experience.items[itemKey].focus}. Status: ${en.experience.status[item.statusKey.split(".").pop()]}. No employment dates were supplied.`;
      }).join("\n"),
    },
    ...projects.map((project) => ({
      id: `portfolio-project-${project.id}`,
      original_filename: `Portfolio — ${project.title}`,
      content: `${project.title}. ${en.projects.items[project.descriptionKey.split(".")[2]].description} ${en.projects.items[project.detailKey.split(".")[2]].detail} Technologies: ${project.technologies.join(", ") || "Not specified"}. Status: ${en.projects.status[project.statusKey.split(".").pop()]}. ${project.demo ? `Public demo: ${project.demo}` : "No public demo or repository link supplied."}`,
    })),
  ];
}
