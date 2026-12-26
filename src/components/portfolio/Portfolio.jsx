import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Award,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronRight,
  Code2,
  Database,
  Download,
  ExternalLink,
  Github,
  GraduationCap,
  Leaf,
  Linkedin,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Send,
  Server,
  Sprout,
  Terminal,
  X,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useLanguage, LanguageSelect } from "@/i18n/LanguageContext";
import { experience, profile, socialLinks } from "@/data/profile";
import { journeyPhases } from "@/data/journey";
import { SkillIcon } from "@/components/portfolio/SkillIcon";
import { projectFilters } from "@/data/projects";
import { usePortfolioContent } from "@/lib/portfolio-store";
import { contactRequestSchema } from "@/lib/validation";
import { supabase } from "@/integrations/supabase/client";

const navItems = ["about", "journey", "skills", "projects", "contact"];
const sectionIds = {
  home: "home",
  about: "about",
  journey: "journey",
  skills: "skills",
  experience: "experience",
  projects: "projects",
  contact: "contact",
};
const skillIcons = {
  layout: Code2,
  server: Server,
  database: Database,
  brain: BrainCircuit,
  terminal: Terminal,
};
const projectArtIcons = { leaf: Leaf, code: Code2, chat: MessageCircle };

function SocialLinks({ labelled = false, links = socialLinks }) {
  const icons = { github: Github, linkedin: Linkedin, telegram: Send };
  return (
    <div className="social-links">
      {links.map((link) => {
        const Icon = icons[link.id] || ExternalLink;
        return (
          <a
            className="social-link"
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${link.label} (opens in a new tab)`}
          >
            <Icon className="icon" aria-hidden="true" />
            {labelled && link.label}
          </a>
        );
      })}
    </div>
  );
}

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="section-heading reveal">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="section-title">{title}</h2>
      </div>
      {description && <p className="section-description">{description}</p>}
    </div>
  );
}

function Navigation() {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-20% 0px -60%", threshold: [0, 0.2, 0.5] },
    );
    Object.values(sectionIds).forEach((id) => {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
        <div className="container nav-shell">
          <a className="brand" href="#home" aria-label="Biniyam Woldmichael home">
            <img className="brand-logo" src="/images/bw-logo.png" alt="BW Biniyam Woldmichael" />
          </a>
          <nav className="desktop-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <a
                key={item}
                className={`nav-link ${active === sectionIds[item] ? "active" : ""}`}
                href={`#${sectionIds[item]}`}
              >
                {t(`nav.${item}`)}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <LanguageSelect />
            <a className="button button-primary button-small" href="#contact">
              {t("nav.talk")}
              <ArrowUpRight className="icon" />
            </a>
            <button
              className="menu-button"
              type="button"
              aria-label={open ? t("nav.close") : t("nav.menu")}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X className="icon-lg" /> : <Menu className="icon-lg" />}
            </button>
          </div>
        </div>
      </header>
      <nav
        className={`mobile-menu ${open ? "open" : ""}`}
        aria-label="Mobile navigation"
        aria-hidden={!open}
      >
        {navItems.map((item, index) => (
          <a
            key={item}
            className="mobile-nav-link"
            href={`#${sectionIds[item]}`}
            onClick={() => setOpen(false)}
          >
            {t(`nav.${item}`)}
            <span>0{index + 1}</span>
          </a>
        ))}
      </nav>
    </>
  );
}

function Hero({ heroImage, cv, links }) {
  const { t } = useLanguage();
  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-orb" aria-hidden="true" />
      <div className="container hero-layout">
        <div className="hero-copy">
          <p className="eyebrow">{t("hero.eyebrow")}</p>
          <h1 className="hero-title" id="hero-title">
            <span>{t("hero.titleA")}</span>
            <span>{t("hero.titleB")}</span>
            <span>{t("hero.titleC")}</span>
            <span>{t("hero.titleD")}</span>
          </h1>
          <div className="hero-tech" aria-label="Development technologies">
            <Code2 />
            <span>React</span>
            <span>JS</span>
            <span>Node.js</span>
            <Database />
            <span>AI</span>
          </div>
          <p className="hero-description">{t("hero.description")}</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#projects">
              {t("hero.explore")}
              <ArrowDown className="icon" />
            </a>
            <a className="button button-outline" href="#contact">
              {t("hero.connect")}
              <ArrowUpRight className="icon" />
            </a>
            {cv?.dataUrl ? (
              <a
                className="button button-ghost"
                href={cv.dataUrl}
                download={cv.filename || "Biniyam_Woldmichael_CV.pdf"}
              >
                <Download className="icon" />
                {t("hero.cv")}
              </a>
            ) : (
              <button
                className="button button-ghost"
                type="button"
                disabled
                title={t("hero.cvUnavailable")}
              >
                <Download className="icon" />
                {t("hero.cv")}
              </button>
            )}
          </div>
          <div className="hero-meta">
            <span className="location-chip">{t("hero.role")}</span>
            <SocialLinks links={links} />
          </div>
        </div>
        <div className="hero-visual">
          <div className="portrait-ring" aria-hidden="true" />
          <figure className="portrait-frame">
            <img src={heroImage || "/images/hero-portrait.png"} alt={t("hero.portraitAlt")} />
          </figure>
        </div>
      </div>
      <a className="scroll-cue" href="#about">
        {t("hero.scroll")}
      </a>
    </section>
  );
}

function About({ aboutImage }) {
  const { t } = useLanguage();
  const facts = [
    { icon: Award, title: "scholarship", primary: "Evangadi Tech", text: "course" },
    { icon: Sprout, title: "interests", primary: "", text: "interestList" },
  ];
  return (
    <section className="section" id="about">
      <div className="container">
        <SectionHeading eyebrow={t("about.eyebrow")} title={t("about.title")} />
        <div className="about-layout">
          <div className="about-visual reveal">
            <figure className="graduation-frame">
              <img
                src={aboutImage || "/images/about-graduation.png"}
                alt={t("about.graduationAlt")}
                width="1024"
                height="768"
                loading="lazy"
              />
              <figcaption className="graduation-caption">
                <span>{t("about.graduationCaption")}</span>
                <strong>{t("about.milestone")}</strong>
              </figcaption>
            </figure>
          </div>
          <div className="about-copy reveal">
            <p className="about-lead">{t("about.lead")}</p>
            <p>{t("about.paragraph1")}</p>
            <p>{t("about.paragraph2")}</p>
            <p>{t("about.paragraph3")}</p>
            <div className="about-quote">
              <span>{t("about.philosophyLabel")}</span>
              <blockquote>{t("about.philosophy")}</blockquote>
            </div>
            <div className="about-facts">
              {facts.map(({ icon: Icon, title, primary, text }) => (
                <div className="fact" key={title}>
                  <div className="fact-icon">
                    <Icon className="icon" />
                  </div>
                  <h3>{t(`about.${title}`)}</h3>
                  {primary && <strong>{primary}</strong>}
                  <p>{t(`about.${text}`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Journey() {
  const { t } = useLanguage();
  const [open, setOpen] = useState("foundations");
  return (
    <section className="section section-soft" id="journey">
      <div className="container">
        <SectionHeading
          eyebrow={t("journey.eyebrow")}
          title={t("journey.title")}
          description={t("journey.description")}
        />
        <div className="journey-summary reveal">
          <span className="summary-pill accent-pill">
            <Check className="icon" />
            {t("journey.completion")}
          </span>
          <span className="summary-pill">{t("journey.period")}</span>
          <span className="summary-pill">
            <Award className="icon" />
            {t("journey.scholarship")}
          </span>
        </div>
        <div className="journey-timeline">
          {journeyPhases.map((phase) => {
            const expanded = open === phase.id;
            return (
              <article className={`journey-phase ${expanded ? "open" : ""}`} key={phase.id}>
                <div className="phase-number">{phase.number}</div>
                <div className="phase-card">
                  <div className="phase-progress" />
                  <button
                    className="phase-trigger"
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`topics-${phase.id}`}
                    onClick={() => setOpen(expanded ? "" : phase.id)}
                  >
                    <div>
                      <h3>{t(phase.titleKey)}</h3>
                      <p>{t(phase.subtitleKey)}</p>
                    </div>
                    <span className="phase-toggle">
                      <Plus className="icon" />
                    </span>
                  </button>
                  <div className="phase-content" id={`topics-${phase.id}`}>
                    <div className="phase-content-inner">
                      <ul className="topic-list" aria-label={t("journey.studied")}>
                        {phase.topics.map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <p className="journey-note">{t("journey.developing")}</p>
      </div>
    </section>
  );
}

function Skills({ skillCategories }) {
  const { t } = useLanguage();
  return (
    <section className="section" id="skills">
      <div className="container">
        <SectionHeading
          eyebrow={t("skills.eyebrow")}
          title={t("skills.title")}
          description={t("skills.description")}
        />
        <div className="skills-grid">
          {skillCategories.map((category) => {
            const Icon = skillIcons[category.icon] || Terminal;
            return (
              <article className="skill-card reveal" key={category.id}>
                <div className="skill-icon">
                  <Icon className="icon-lg" />
                </div>
                <h3>{category.titleKey ? t(category.titleKey) : category.title}</h3>
                <div className="skill-tags">
                  {category.skills.map((skill, idx) => (
                    <span
                      className="skill-tag"
                      style={{ "--skill-delay": `${idx * 70}ms` }}
                      key={skill}
                    >
                      <SkillIcon name={skill} />
                      <span>{skill}</span>
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
        <p className="skills-note">{t("skills.note")}</p>
      </div>
    </section>
  );
}

function Experience() {
  const { t } = useLanguage();
  return (
    <section className="section section-soft" id="experience">
      <div className="container">
        <SectionHeading
          eyebrow={t("experience.eyebrow")}
          title={t("experience.title")}
          description={t("experience.description")}
        />
        <div className="experience-list">
          {experience.map((item, index) => (
            <article className="experience-item reveal" key={item.id}>
              <span className="experience-index">0{index + 1}</span>
              <div>
                <h3 className="experience-role">{t(item.roleKey)}</h3>
                <p className="experience-org">{item.organization}</p>
              </div>
              <div className="experience-side">
                <span className="status-chip">{t(item.statusKey)}</span>
                <span className="experience-focus">{t(item.focusKey)}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProjectArtwork({ type }) {
  const Icon = projectArtIcons[type] || Code2;
  return (
    <div className="project-art" aria-hidden="true">
      <div className="art-symbol">
        <Icon />
      </div>
      <span className="art-code mono">
        {type === "leaf"
          ? "IMAGE → INSIGHT"
          : type === "chat"
            ? "QUESTION → CONTEXT → ANSWER"
            : "IDEA → BUILD → IMPACT"}
      </span>
    </div>
  );
}

function Projects({ projects }) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const closeRef = useRef(null);
  const filtered =
    filter === "all" ? projects : projects.filter((project) => project.categories.includes(filter));
  const getDescription = (project) =>
    project.descriptionKey ? t(project.descriptionKey) : project.description;
  const getDetail = (project) => (project.detailKey ? t(project.detailKey) : project.detail);
  useEffect(() => {
    if (!selected) return;
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);
  return (
    <section className="section" id="projects">
      <div className="container">
        <SectionHeading
          eyebrow={t("projects.eyebrow")}
          title={t("projects.title")}
          description={t("projects.subtitle")}
        />
        <div className="filter-bar" role="group" aria-label={t("projects.eyebrow")}>
          {projectFilters.map((item) => (
            <button
              className={`filter-button ${filter === item ? "active" : ""}`}
              type="button"
              key={item}
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {t(`projects.filters.${item}`)}
            </button>
          ))}
        </div>
        <div className="projects-grid">
          {filtered.map((project, index) => (
            <article
              className={`project-card reveal visible ${filter === "all" && index === 0 ? "featured" : ""}`}
              key={project.id}
            >
              <div className="project-media">
                {project.image ? (
                  <img src={project.image} alt={`${project.title} preview`} loading="lazy" />
                ) : (
                  <ProjectArtwork type={project.artwork} />
                )}
                <span className="project-number">{project.number}</span>
              </div>
              <div className="project-body">
                <span
                  className={`status-chip project-status ${project.statusKey.includes("live") ? "live" : ""}`}
                >
                  {t(project.statusKey)}
                </span>
                <h3 className="project-title">{project.title}</h3>
                <p className="project-description">{getDescription(project)}</p>
                {project.technologies.length > 0 && (
                  <div className="project-tech">
                    {project.technologies.map((tech) => (
                      <span className="tech-tag" key={tech}>
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
                <div className="project-actions">
                  {project.demo && (
                    <a
                      className="button button-primary button-small"
                      href={project.demo}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("projects.demo")}
                      <ExternalLink className="icon" />
                    </a>
                  )}
                  <button
                    className="button button-outline button-small"
                    type="button"
                    onClick={() => setSelected(project)}
                  >
                    {t("projects.details")}
                    <ChevronRight className="icon" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      {selected && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
          >
            <div className="project-modal-media">
              {selected.image ? (
                <img src={selected.image} alt="" />
              ) : (
                <ProjectArtwork type={selected.artwork} />
              )}
            </div>
            <div className="project-modal-content">
              <div className="project-modal-header">
                <div>
                  <span className="status-chip">{t(selected.statusKey)}</span>
                  <h2 className="project-title" id="project-modal-title">
                    {selected.title}
                  </h2>
                </div>
                <button
                  ref={closeRef}
                  className="icon-button"
                  type="button"
                  aria-label={t("projects.closeDetails")}
                  onClick={() => setSelected(null)}
                >
                  <X className="icon" />
                </button>
              </div>
              <p>{getDescription(selected)}</p>
              <p>{getDetail(selected)}</p>
              <div className="project-tech">
                {selected.technologies.map((tech) => (
                  <span className="tech-tag" key={tech}>
                    {tech}
                  </span>
                ))}
              </div>
              {selected.demo ? (
                <a
                  className="button button-primary"
                  href={selected.demo}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("projects.website")}
                  <ExternalLink className="icon" />
                </a>
              ) : (
                <p className="form-note">{t("projects.noGithub")}</p>
              )}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function Contact({ contactProfile = profile, links = socialLinks }) {
  const { t, language } = useLanguage();
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      name: form.get("name"),
      email: form.get("email"),
      subject: form.get("subject"),
      message: form.get("message"),
      website: form.get("website"),
      language,
    };
    const parsed = contactRequestSchema.safeParse(data);
    if (!parsed.success) {
      setStatus("error");
      setMessage(t("contact.validation"));
      return;
    }
    setStatus("sending");
    setMessage("");
    const { error } = await supabase.from("contact_messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      language,
    });
    if (error) {
      setStatus("error");
      setMessage(t("contact.error"));
      return;
    }
    event.target.reset();
    setStatus("success");
    setMessage(t("contact.success"));
  }
  return (
    <section className="section" id="contact">
      <div className="container contact-layout">
        <div className="contact-copy reveal">
          <p className="eyebrow">{t("contact.eyebrow")}</p>
          <h2 className="section-title">{t("contact.title")}</h2>
          <p>{t("contact.description")}</p>
          <div className="contact-direct">
            <a href={`mailto:${contactProfile.email}`}>
              {contactProfile.email}
              <ArrowUpRight className="icon" />
            </a>
            <a href={`tel:${contactProfile.phone}`}>
              {contactProfile.phone}
              <ArrowUpRight className="icon" />
            </a>
          </div>
          <div className="contact-social">
            <h3>{t("contact.alternative")}</h3>
            <SocialLinks labelled links={links} />
          </div>
        </div>
        <form className="contact-form reveal" onSubmit={submit} noValidate>
          {[
            ["name", "text"],
            ["email", "email"],
            ["subject", "text"],
          ].map(([name, type]) => (
            <div className={`form-field ${name === "subject" ? "full" : ""}`} key={name}>
              <label htmlFor={`contact-${name}`}>{t(`contact.${name}`)}</label>
              <input
                className="form-input"
                id={`contact-${name}`}
                name={name}
                type={type}
                placeholder={t(`contact.${name}Placeholder`)}
                autoComplete={name === "name" ? "name" : name === "email" ? "email" : "off"}
                required
              />
            </div>
          ))}
          <div className="form-field full">
            <label htmlFor="contact-message">{t("contact.message")}</label>
            <textarea
              className="form-textarea"
              id="contact-message"
              name="message"
              placeholder={t("contact.messagePlaceholder")}
              required
            />
          </div>
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex="-1"
              autoComplete="off"
            />
          </div>
          {message && (
            <p className={`form-message ${status}`} role="status">
              {message}
            </p>
          )}
          <div className="form-footer">
            <p className="form-note">{t("contact.privacy")}</p>
            <button className="button button-primary" type="submit" disabled={status === "sending"}>
              {status === "sending" ? t("contact.sending") : t("contact.send")}
              <Send className="icon" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function Footer({ contactProfile = profile, links = socialLinks }) {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a className="brand" href="#home" aria-label="Biniyam Woldmichael home">
              <img className="brand-logo" src="/images/bw-logo.png" alt="BW Biniyam Woldmichael" />
            </a>
            <p>{t("footer.tagline")}</p>
          </div>
          <div>
            <h3 className="footer-title">{t("footer.navigation")}</h3>
            <div className="footer-links">
              {navItems.map((item) => (
                <a className="footer-link" key={item} href={`#${sectionIds[item]}`}>
                  {t(`nav.${item}`)}
                </a>
              ))}
              <Link className="footer-link" to="/admin">
                Admin Dashboard
              </Link>
            </div>
          </div>
          <div>
            <h3 className="footer-title">{t("footer.connect")}</h3>
            <SocialLinks labelled links={links} />
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {contactProfile.name}. {t("footer.rights")}
          </span>
          <span>{t("footer.built")}</span>
          <LanguageSelect />
        </div>
      </div>
    </footer>
  );
}

export default function Portfolio() {
  const { language } = useLanguage();
  const { content } = usePortfolioContent();
  useEffect(() => {
    const nodes = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08, rootMargin: "0px 0px -30px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [language]);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navigation />
      <main id="main-content">
        <Hero heroImage={content.images.heroImage} cv={content.cv} links={content.socialLinks} />
        <About aboutImage={content.images.aboutImage} />
        <Journey />
        <Skills skillCategories={content.skillCategories} />
        <Experience />
        <Projects projects={content.projects} />
        <Contact contactProfile={content.profile} links={content.socialLinks} />
      </main>
      <Footer contactProfile={content.profile} links={content.socialLinks} />
    </>
  );
}
