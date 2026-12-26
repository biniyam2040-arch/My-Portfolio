import { useCallback, useEffect, useState } from "react";
import { projects as defaultProjects } from "@/data/projects";
import { skillCategories as defaultSkillCategories } from "@/data/skills";
import { profile as defaultProfile, socialLinks as defaultSocialLinks } from "@/data/profile";

export const STORAGE_KEY = "biniyam_portfolio_cms_v1";
export const UPDATE_EVENT = "portfolio-cms-updated";

export const DEFAULT_IMAGES = {
  heroImage: "/images/hero-portrait.png",
  aboutImage: "/images/about-graduation.png",
};

/**
 * Returns a fresh copy of the built-in portfolio projects, skills, profile, CV, and images.
 */
export function getDefaultPortfolioContent() {
  return {
    projects: defaultProjects.map((project) => ({ ...project, technologies: [...(project.technologies || [])], categories: [...(project.categories || [])] })),
    skillCategories: defaultSkillCategories.map((cat) => ({ ...cat, skills: [...cat.skills] })),
    images: { ...DEFAULT_IMAGES },
    profile: { ...defaultProfile },
    socialLinks: defaultSocialLinks.map((link) => ({ ...link })),
    cv: { dataUrl: "", filename: "", updatedAt: "" },
  };
}

/**
 * Normalizes and validates stored portfolio content, falling back to defaults for missing fields.
 */
export function normalizePortfolioContent(raw) {
  const defaults = getDefaultPortfolioContent();
  if (!raw || typeof raw !== "object") return defaults;

  const rawProjects = Array.isArray(raw.projects) && raw.projects.length > 0 ? raw.projects : defaults.projects;
  const projects = rawProjects.map((project, index) => ({
    id: String(project.id || `project-${index + 1}`),
    number: String(project.number || String(index + 1).padStart(2, "0")),
    title: String(project.title || "Untitled Project"),
    descriptionKey: project.descriptionKey || "",
    detailKey: project.detailKey || "",
    description: project.description || "",
    detail: project.detail || "",
    categories: Array.isArray(project.categories) && project.categories.length > 0 ? project.categories : ["web"],
    technologies: Array.isArray(project.technologies) ? project.technologies : [],
    statusKey: project.statusKey || "projects.status.live",
    demo: project.demo || "",
    image: project.image || "",
    artwork: project.artwork || "code",
  }));

  const rawSkills = Array.isArray(raw.skillCategories) && raw.skillCategories.length > 0 ? raw.skillCategories : defaults.skillCategories;
  const skillCategories = rawSkills.map((cat, index) => ({
    id: String(cat.id || `category-${index + 1}`),
    icon: cat.icon || "terminal",
    titleKey: cat.titleKey || "",
    title: cat.title || "",
    skills: Array.isArray(cat.skills) ? cat.skills.filter(Boolean) : [],
  }));

  const images = {
    heroImage: raw.images?.heroImage || defaults.images.heroImage,
    aboutImage: raw.images?.aboutImage || defaults.images.aboutImage,
  };

  const profile = {
    ...defaults.profile,
    ...(raw.profile && typeof raw.profile === "object" ? raw.profile : {}),
    name: String(raw.profile?.name || defaults.profile.name),
    monogram: String(raw.profile?.monogram || defaults.profile.monogram),
    email: String(raw.profile?.email || defaults.profile.email),
    phone: String(raw.profile?.phone || defaults.profile.phone),
  };

  const socialLinks = Array.isArray(raw.socialLinks) && raw.socialLinks.length > 0
    ? raw.socialLinks.map((link) => ({
        id: String(link.id || "link"),
        label: String(link.label || link.id || "Link"),
        url: String(link.url || ""),
      })).filter((link) => link.url)
    : defaults.socialLinks;

  const cv = {
    dataUrl: typeof raw.cv?.dataUrl === "string" ? raw.cv.dataUrl : "",
    filename: typeof raw.cv?.filename === "string" ? raw.cv.filename : "",
    updatedAt: typeof raw.cv?.updatedAt === "string" ? raw.cv.updatedAt : "",
  };

  return { projects, skillCategories, images, profile, socialLinks, cv };
}

export function loadPortfolioContentFromStorage() {
  if (typeof window === "undefined") return getDefaultPortfolioContent();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPortfolioContent();
    return normalizePortfolioContent(JSON.parse(raw));
  } catch {
    return getDefaultPortfolioContent();
  }
}

export function savePortfolioContentToStorage(content) {
  const normalized = normalizePortfolioContent(content);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: normalized }));
    } catch (error) {
      console.error("Failed to save portfolio content to localStorage", error);
    }
  }
  return normalized;
}

export async function pushPortfolioContentToServer(content) {
  const normalized = savePortfolioContentToStorage(content);
  try {
    await fetch("/api/portfolio-content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalized),
    });
  } catch {
    // Non-fatal: localStorage remains updated even if offline or read-only.
  }
  return normalized;
}

/**
 * Compresses an uploaded image File into a compact data URL suitable for storage.
 */
export function compressImageFile(file, maxWidth = 1400, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image file."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Could not decode the selected image."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === "image/png" ? "image/webp" : "image/jpeg";
        resolve(canvas.toDataURL(outputType, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Reads an uploaded PDF file into a base64 data URL (up to 4 MB).
 */
export function readPdfAsDataUrl(file, maxBytes = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const isPdf = file && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
    if (!isPdf) {
      reject(new Error("Please select a valid PDF file (.pdf)."));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error("PDF file is too large (max 4 MB)."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected PDF."));
    reader.onload = () => resolve({ dataUrl: String(reader.result), filename: file.name });
    reader.readAsDataURL(file);
  });
}

/**
 * React hook subscribing to dynamic portfolio content (projects, skills, hero & about images).
 */
export function usePortfolioContent() {
  const [content, setContent] = useState(() => loadPortfolioContentFromStorage());

  useEffect(() => {
    let active = true;
    const syncLocal = () => {
      if (active) setContent(loadPortfolioContentFromStorage());
    };
    window.addEventListener(UPDATE_EVENT, syncLocal);
    window.addEventListener("storage", syncLocal);

    fetch("/api/portfolio-content")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.content) return;
        const hasLocal = Boolean(window.localStorage.getItem(STORAGE_KEY));
        if (!hasLocal) {
          const normalized = savePortfolioContentToStorage(data.content);
          setContent(normalized);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      window.removeEventListener(UPDATE_EVENT, syncLocal);
      window.removeEventListener("storage", syncLocal);
    };
  }, []);

  const updateContent = useCallback(async (updater) => {
    const current = loadPortfolioContentFromStorage();
    const next = typeof updater === "function" ? updater(current) : updater;
    const saved = await pushPortfolioContentToServer(next);
    setContent(saved);
    return saved;
  }, []);

  const resetContent = useCallback(async () => {
    const defaults = getDefaultPortfolioContent();
    const saved = await pushPortfolioContentToServer(defaults);
    setContent(saved);
    return saved;
  }, []);

  return { content, updateContent, resetContent };
}
