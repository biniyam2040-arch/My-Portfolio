import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight, BrainCircuit, Check, Code2, Download, ExternalLink, FileText,
  FolderKanban, Image as ImageIcon, KeyRound, LayoutDashboard, Lock, LogOut,
  Mail, Pencil, Plus, RotateCcw, Settings, Trash2, Upload, UserCheck, X,
} from "lucide-react";
import {
  compressImageFile,
  DEFAULT_IMAGES,
  readPdfAsDataUrl,
  usePortfolioContent,
} from "@/lib/portfolio-store";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

const FALLBACK_AUTH_KEY = "biniyam_admin_auth_fallback_v1";
const FALLBACK_SESSION_KEY = "biniyam_admin_session_fallback_v1";

const CATEGORY_OPTIONS = [
  { id: "web", label: "Web application" },
  { id: "ai", label: "AI application" },
  { id: "business", label: "Business solution" },
  { id: "development", label: "In development" },
];

const STATUS_OPTIONS = [
  { value: "projects.status.live", label: "Live website" },
  { value: "projects.status.development", label: "In Development" },
  { value: "projects.status.unavailable", label: "Demo currently unavailable" },
  { value: "projects.status.initiative", label: "Ongoing initiative" },
];

const EMPTY_PROJECT_FORM = {
  id: "",
  title: "",
  demo: "",
  statusKey: "projects.status.live",
  categories: ["web"],
  technologiesText: "",
  image: "",
  description: "",
  detail: "",
};

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function AdminDashboard() {
  const { t } = useLanguage();
  const { content, updateContent, resetContent } = usePortfolioContent();

  const [authState, setAuthState] = useState({ loading: true, hasAdmin: true, authenticated: false, email: "", fallbackMode: false });
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirm, setAuthConfirm] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState("overview");
  const [toast, setToast] = useState("");
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT_FORM);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [showProjectForm, setShowProjectForm] = useState(false);

  const [selectedSkillCat, setSelectedSkillCat] = useState("frontend");
  const [newSkillName, setNewSkillName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategorySkills, setNewCategorySkills] = useState("");

  const [profileForm, setProfileForm] = useState({
    name: content.profile?.name || "",
    email: content.profile?.email || "",
    phone: content.profile?.phone || "",
    github: "",
    telegram: "",
    linkedin: "",
  });

  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  const [messages, setMessages] = useState([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState([]);

  useEffect(() => {
    const github = content.socialLinks?.find((l) => l.id === "github")?.url || "";
    const telegram = content.socialLinks?.find((l) => l.id === "telegram")?.url || "";
    const linkedin = content.socialLinks?.find((l) => l.id === "linkedin")?.url || "";
    setProfileForm({
      name: content.profile?.name || "",
      email: content.profile?.email || "",
      phone: content.profile?.phone || "",
      github,
      telegram,
      linkedin,
    });
  }, [content.profile, content.socialLinks]);

  useEffect(() => {
    let active = true;
    async function checkAuth() {
      try {
        const res = await fetch("/api/admin/auth");
        if (res.ok) {
          const data = await res.json();
          if (data.hasAdmin) {
            if (active) setAuthState({ loading: false, hasAdmin: true, authenticated: Boolean(data.authenticated), email: data.email || "", fallbackMode: false });
            return;
          }
        }
      } catch {
        // Fall through to local fallback check
      }

      const localAdmin = window.localStorage.getItem(FALLBACK_AUTH_KEY);
      if (localAdmin) {
        try {
          const parsed = JSON.parse(localAdmin);
          const sessionEmail = window.sessionStorage.getItem(FALLBACK_SESSION_KEY);
          if (active) {
            setAuthState({
              loading: false,
              hasAdmin: true,
              authenticated: sessionEmail === parsed.email,
              email: sessionEmail === parsed.email ? parsed.email : "",
              fallbackMode: true,
            });
          }
          return;
        } catch {
          // ignore malformed
        }
      }

      if (active) setAuthState({ loading: false, hasAdmin: false, authenticated: false, email: "", fallbackMode: false });
    }
    checkAuth();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authState.authenticated) return;
    let mounted = true;
    supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(25)
      .then(({ data }) => { if (mounted && Array.isArray(data)) setMessages(data); })
      .catch(() => {});

    supabase.from("knowledge_documents").select("id, original_filename, status, chunk_count, created_at").order("created_at", { ascending: false }).limit(25)
      .then(({ data }) => { if (mounted && Array.isArray(data)) setKnowledgeDocs(data); })
      .catch(() => {});
    return () => { mounted = false; };
  }, [authState.authenticated]);

  const notify = (msg) => {
    setToast(msg);
    window.clearTimeout(notify._timer);
    notify._timer = window.setTimeout(() => setToast(""), 3500);
  };

  async function handleSetupFirstAdmin(event) {
    event.preventDefault();
    setAuthError("");
    const email = authEmail.trim().toLowerCase();
    if (!email.includes("@")) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    if (authPassword.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      return;
    }
    if (authPassword !== authConfirm) {
      setAuthError("Passwords do not match.");
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup", email, password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not create admin account.");
        return;
      }
      if (data.fallback) {
        const hash = await sha256Hex(`${email}:${authPassword}`);
        window.localStorage.setItem(FALLBACK_AUTH_KEY, JSON.stringify({ email, hash }));
        window.sessionStorage.setItem(FALLBACK_SESSION_KEY, email);
        setAuthState({ loading: false, hasAdmin: true, authenticated: true, email, fallbackMode: true });
      } else {
        setAuthState({ loading: false, hasAdmin: true, authenticated: true, email: data.email || email, fallbackMode: false });
      }
      setAuthPassword("");
      setAuthConfirm("");
    } catch {
      setAuthError("Network error while creating admin account.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setAuthError("");
    const email = authEmail.trim().toLowerCase();
    setAuthBusy(true);
    try {
      if (authState.fallbackMode) {
        const raw = window.localStorage.getItem(FALLBACK_AUTH_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        const hash = await sha256Hex(`${email}:${authPassword}`);
        if (!parsed || parsed.email !== email || parsed.hash !== hash) {
          setAuthError("Invalid email or password.");
          return;
        }
        window.sessionStorage.setItem(FALLBACK_SESSION_KEY, email);
        setAuthState({ loading: false, hasAdmin: true, authenticated: true, email, fallbackMode: true });
        setAuthPassword("");
        return;
      }

      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email, password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid email or password.");
        return;
      }
      setAuthState({ loading: false, hasAdmin: true, authenticated: true, email: data.email || email, fallbackMode: false });
      setAuthPassword("");
    } catch {
      setAuthError("Could not sign in. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    window.sessionStorage.removeItem(FALLBACK_SESSION_KEY);
    await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => {});
    setAuthState((prev) => ({ ...prev, authenticated: false }));
  }

  const totalSkills = useMemo(
    () => content.skillCategories.reduce((sum, cat) => sum + cat.skills.length, 0),
    [content.skillCategories],
  );

  const liveProjectsCount = useMemo(
    () => content.projects.filter((p) => p.statusKey === "projects.status.live").length,
    [content.projects],
  );

  const categoryStats = useMemo(() => {
    const total = Math.max(content.projects.length, 1);
    return CATEGORY_OPTIONS.map((cat) => {
      const count = content.projects.filter((p) => p.categories?.includes(cat.id)).length;
      return { ...cat, count, pct: Math.round((count / total) * 100) };
    });
  }, [content.projects]);

  const totalChunks = useMemo(
    () => knowledgeDocs.reduce((sum, doc) => sum + (doc.chunk_count || 0), 0),
    [knowledgeDocs],
  );

  function openNewProject() {
    setEditingProjectId(null);
    setProjectForm(EMPTY_PROJECT_FORM);
    setShowProjectForm(true);
    setTab("projects");
  }

  function openEditProject(project) {
    setEditingProjectId(project.id);
    setProjectForm({
      id: project.id,
      title: project.title || "",
      demo: project.demo || "",
      statusKey: project.statusKey || "projects.status.live",
      categories: project.categories?.length ? project.categories : ["web"],
      technologiesText: (project.technologies || []).join(", "),
      image: project.image || "",
      description: project.description || (project.descriptionKey ? t(project.descriptionKey) : ""),
      detail: project.detail || (project.detailKey ? t(project.detailKey) : ""),
    });
    setShowProjectForm(true);
    setTab("projects");
  }

  function toggleCategory(catId) {
    setProjectForm((prev) => {
      const exists = prev.categories.includes(catId);
      const next = exists ? prev.categories.filter((c) => c !== catId) : [...prev.categories, catId];
      return { ...prev, categories: next.length ? next : [catId] };
    });
  }

  async function handleProjectCoverUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1400, 0.84);
      setProjectForm((prev) => ({ ...prev, image: dataUrl }));
      notify("Project cover image ready. Save project to apply.");
    } catch (err) {
      notify(err.message || "Could not process image.");
    }
  }

  async function saveProject(event) {
    event.preventDefault();
    if (!projectForm.title.trim()) {
      notify("Please enter a project title.");
      return;
    }
    const technologies = projectForm.technologiesText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    await updateContent((prev) => {
      const existing = editingProjectId ? prev.projects.find((p) => p.id === editingProjectId) : null;
      const projectData = {
        id: editingProjectId || `project-${Date.now()}`,
        number: existing?.number || String(prev.projects.length + 1).padStart(2, "0"),
        title: projectForm.title.trim(),
        demo: projectForm.demo.trim(),
        statusKey: projectForm.statusKey,
        categories: projectForm.categories,
        technologies,
        image: projectForm.image.trim(),
        description: projectForm.description.trim(),
        detail: projectForm.detail.trim(),
        descriptionKey: existing && !projectForm.description.trim() ? existing.descriptionKey : "",
        detailKey: existing && !projectForm.detail.trim() ? existing.detailKey : "",
        artwork: existing?.artwork || "code",
      };

      const nextProjects = editingProjectId
        ? prev.projects.map((p) => (p.id === editingProjectId ? projectData : p))
        : [projectData, ...prev.projects].map((p, idx) => ({ ...p, number: String(idx + 1).padStart(2, "0") }));

      return { ...prev, projects: nextProjects };
    });

    setShowProjectForm(false);
    setEditingProjectId(null);
    setProjectForm(EMPTY_PROJECT_FORM);
    notify(editingProjectId ? "Project updated on portfolio." : "New project added to portfolio.");
  }

  async function deleteProject(id) {
    await updateContent((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id).map((p, idx) => ({ ...p, number: String(idx + 1).padStart(2, "0") })),
    }));
    notify("Project removed.");
  }

  async function addSkill(event) {
    event.preventDefault();
    const skill = newSkillName.trim();
    if (!skill) return;
    await updateContent((prev) => ({
      ...prev,
      skillCategories: prev.skillCategories.map((cat) =>
        cat.id === selectedSkillCat && !cat.skills.includes(skill)
          ? { ...cat, skills: [...cat.skills, skill] }
          : cat,
      ),
    }));
    setNewSkillName("");
    notify(`Added "${skill}" to skills.`);
  }

  async function removeSkill(categoryId, skillName) {
    await updateContent((prev) => ({
      ...prev,
      skillCategories: prev.skillCategories.map((cat) =>
        cat.id === categoryId
          ? { ...cat, skills: cat.skills.filter((s) => s !== skillName) }
          : cat,
      ),
    }));
    notify(`Removed "${skillName}".`);
  }

  async function addSkillCategory(event) {
    event.preventDefault();
    const title = newCategoryName.trim();
    if (!title) return;
    const skills = newCategorySkills.split(",").map((s) => s.trim()).filter(Boolean);
    const id = `cat-${Date.now()}`;
    await updateContent((prev) => ({
      ...prev,
      skillCategories: [...prev.skillCategories, { id, icon: "terminal", titleKey: "", title, skills }],
    }));
    setSelectedSkillCat(id);
    setNewCategoryName("");
    setNewCategorySkills("");
    notify(`Added skill category "${title}".`);
  }

  async function handleSectionImageUpload(targetKey, file) {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1400, 0.85);
      await updateContent((prev) => ({
        ...prev,
        images: { ...prev.images, [targetKey]: dataUrl },
      }));
      notify(targetKey === "heroImage" ? "Hero section image updated." : "About page image updated.");
    } catch (err) {
      notify(err.message || "Image upload failed.");
    }
  }

  async function handleSectionImageUrl(targetKey, url) {
    await updateContent((prev) => ({
      ...prev,
      images: { ...prev.images, [targetKey]: url },
    }));
    notify("Image URL updated.");
  }

  async function handleQuickProjectCover(projectId, file) {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1400, 0.84);
      await updateContent((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, image: dataUrl } : p)),
      }));
      notify("Project cover image updated.");
    } catch (err) {
      notify(err.message || "Image upload failed.");
    }
  }

  async function handleCvUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, filename } = await readPdfAsDataUrl(file);
      await updateContent((prev) => ({
        ...prev,
        cv: { dataUrl, filename, updatedAt: new Date().toISOString() },
      }));
      notify(`Uploaded CV PDF: ${filename}`);
    } catch (err) {
      notify(err.message || "Could not upload CV PDF.");
    }
  }

  async function removeCv() {
    await updateContent((prev) => ({
      ...prev,
      cv: { dataUrl: "", filename: "", updatedAt: "" },
    }));
    notify("CV PDF removed.");
  }

  async function savePersonalSettings(event) {
    event.preventDefault();
    const links = [
      profileForm.github.trim() ? { id: "github", label: "GitHub", url: profileForm.github.trim() } : null,
      profileForm.telegram.trim() ? { id: "telegram", label: "Telegram", url: profileForm.telegram.trim() } : null,
      profileForm.linkedin.trim() ? { id: "linkedin", label: "LinkedIn", url: profileForm.linkedin.trim() } : null,
    ].filter(Boolean);

    await updateContent((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: profileForm.name.trim() || prev.profile.name,
        email: profileForm.email.trim() || prev.profile.email,
        phone: profileForm.phone.trim() || prev.profile.phone,
      },
      socialLinks: links.length ? links : prev.socialLinks,
    }));
    notify("Personal information saved.");
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    if (pwdForm.newPassword.length < 6) {
      notify("New password must be at least 6 characters.");
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      notify("New passwords do not match.");
      return;
    }
    if (authState.fallbackMode) {
      const raw = window.localStorage.getItem(FALLBACK_AUTH_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const currentHash = await sha256Hex(`${authState.email}:${pwdForm.currentPassword}`);
      if (!parsed || parsed.hash !== currentHash) {
        notify("Current password is incorrect.");
        return;
      }
      const nextHash = await sha256Hex(`${authState.email}:${pwdForm.newPassword}`);
      window.localStorage.setItem(FALLBACK_AUTH_KEY, JSON.stringify({ email: authState.email, hash: nextHash }));
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      notify("Admin password updated.");
      return;
    }

    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change-password",
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not update password.");
      return;
    }
    setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    notify("Admin password updated.");
  }

  async function markMessageRead(id) {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, is_read: true } : m)));
    await supabase.from("contact_messages").update({ is_read: true }).eq("id", id);
  }

  if (authState.loading) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card">
          <p className="muted" style={{ margin: 0, textAlign: "center" }}>Checking admin session…</p>
        </div>
      </div>
    );
  }

  if (!authState.authenticated) {
    const isFirstAdminSetup = !authState.hasAdmin;
    return (
      <div className="admin-auth-wrap">
        <section className="admin-auth-card">
          <div className="admin-brand" style={{ paddingInline: 0, marginBottom: "1.25rem" }}>
            <div className="admin-brand-badge">
              {isFirstAdminSetup ? <UserCheck className="icon" /> : <Lock className="icon" />}
            </div>
            <div>
              <h1 className="admin-brand-title" style={{ fontSize: "1.15rem" }}>
                {isFirstAdminSetup ? "Create First Admin Account" : "Admin Sign In"}
              </h1>
              <p className="admin-brand-sub">
                {isFirstAdminSetup
                  ? "Only the first admin can create an account. Registration locks automatically afterward."
                  : "Enter your admin email and password to access the dashboard."}
              </p>
            </div>
          </div>

          <form
            className="admin-form-grid"
            style={{ gridTemplateColumns: "1fr" }}
            onSubmit={isFirstAdminSetup ? handleSetupFirstAdmin : handleLogin}
          >
            {authError && <div className="admin-auth-error" role="alert">{authError}</div>}

            <div className="admin-field">
              <label htmlFor="admin-auth-email">Admin Email</label>
              <input
                id="admin-auth-email"
                type="email"
                className="admin-input"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-auth-password">Password</label>
              <input
                id="admin-auth-password"
                type="password"
                className="admin-input"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder={isFirstAdminSetup ? "At least 6 characters" : "Enter your password"}
                autoComplete={isFirstAdminSetup ? "new-password" : "current-password"}
                required
              />
            </div>

            {isFirstAdminSetup && (
              <div className="admin-field">
                <label htmlFor="admin-auth-confirm">Confirm Password</label>
                <input
                  id="admin-auth-confirm"
                  type="password"
                  className="admin-input"
                  value={authConfirm}
                  onChange={(e) => setAuthConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                />
              </div>
            )}

            <button type="submit" className="admin-btn-primary" disabled={authBusy} style={{ width: "100%" }}>
              {authBusy ? "Please wait…" : isFirstAdminSetup ? "Create Admin Account" : "Sign In to Dashboard"}
            </button>

            <Link className="admin-btn-secondary" to="/" style={{ width: "100%" }}>
              Back to Portfolio <ArrowUpRight className="icon" />
            </Link>
          </form>
        </section>
      </div>
    );
  }

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, count: null },
    { id: "projects", label: "Projects", icon: FolderKanban, count: content.projects.length },
    { id: "skills", label: "Skills", icon: Code2, count: content.skillCategories.length },
    { id: "media", label: "Images & Media", icon: ImageIcon, count: 2 },
    { id: "settings", label: "Profile & Settings", icon: Settings, count: content.cv?.dataUrl ? "PDF" : null },
    { id: "ai", label: "AI Training", icon: BrainCircuit, count: knowledgeDocs.length },
    { id: "messages", label: "Messages", icon: Mail, count: messages.length },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div>
          <div className="admin-brand">
            <div className="admin-brand-badge">BW</div>
            <div>
              <p className="admin-brand-title">Admin Dashboard</p>
              <p className="admin-brand-sub">{authState.email || "Portfolio CMS"}</p>
            </div>
          </div>

          <nav className="admin-nav" aria-label="Admin sections">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`admin-nav-btn ${tab === item.id ? "active" : ""}`}
                  onClick={() => setTab(item.id)}
                >
                  <span className="admin-nav-label">
                    <Icon className="icon" />
                    {item.label}
                  </span>
                  {item.count !== null && <span className="admin-count-pill">{item.count}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          <div className="admin-status-badges">
            <span className="admin-status-pill">Supabase Connected</span>
            <span className="admin-status-pill">Gemini AI Active</span>
          </div>
          <div className="admin-sidebar-actions">
            <Link className="admin-btn-secondary" to="/">
              View Portfolio <ArrowUpRight className="icon" />
            </Link>
            <button type="button" className="admin-btn-secondary" onClick={handleSignOut}>
              <LogOut className="icon" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>
              {tab === "overview" && "Portfolio Overview"}
              {tab === "projects" && "Projects & Cover Images"}
              {tab === "skills" && "Skills & Categories"}
              {tab === "media" && "Hero, About & Cover Images"}
              {tab === "settings" && "Profile, CV PDF & Settings"}
              {tab === "ai" && "AI Training & Knowledge"}
              {tab === "messages" && "Visitor Messages"}
            </h1>
            <p>Manage projects, skills, hero portrait, about photo, CV PDF, and personal settings.</p>
          </div>
          <div className="admin-quick-actions" style={{ marginTop: 0 }}>
            <button type="button" className="admin-btn-primary" onClick={openNewProject}>
              <Plus className="icon" /> Add Project
            </button>
            <button type="button" className="admin-btn-secondary" onClick={() => setTab("settings")}>
              <FileText className="icon" /> Upload CV PDF
            </button>
            <button type="button" className="admin-btn-secondary" onClick={() => setTab("media")}>
              <Upload className="icon" /> Upload Photos
            </button>
          </div>
        </header>

        {toast && <div className="admin-toast" role="status">{toast}</div>}

        {tab === "overview" && (
          <>
            <section className="admin-stats-grid">
              <article className="admin-card">
                <p className="admin-stat-label">Projects</p>
                <p className="admin-stat-value">{content.projects.length}</p>
                <p className="admin-stat-sub">{liveProjectsCount} live · {content.projects.length} total</p>
              </article>
              <article className="admin-card">
                <p className="admin-stat-label">Skills</p>
                <p className="admin-stat-value">{totalSkills}</p>
                <p className="admin-stat-sub">Across {content.skillCategories.length} groups</p>
              </article>
              <article className="admin-card">
                <p className="admin-stat-label">Profile & CV</p>
                <p className="admin-stat-value">{content.cv?.dataUrl ? "PDF" : "None"}</p>
                <p className="admin-stat-sub">{content.cv?.dataUrl ? "PDF active & downloadable" : "Upload CV in Settings"}</p>
              </article>
              <article className="admin-card">
                <p className="admin-stat-label">AI Training</p>
                <p className="admin-stat-value">{knowledgeDocs.length}</p>
                <p className="admin-stat-sub">{totalChunks} indexed chunks</p>
              </article>
            </section>

            <div className="admin-grid-2">
              <section className="admin-card">
                <p className="admin-card-eyebrow">Portfolio Mix</p>
                <h2 className="admin-card-title">Projects by Category</h2>
                <div className="admin-bar-list">
                  {categoryStats.map((cat) => (
                    <div key={cat.id}>
                      <div className="admin-bar-row-head">
                        <span>{cat.label}</span>
                        <span>{cat.count} ({cat.pct}%)</span>
                      </div>
                      <div className="admin-bar-track">
                        <div className="admin-bar-fill" style={{ width: `${cat.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="admin-card">
                <p className="admin-card-eyebrow">System Health</p>
                <h2 className="admin-card-title">Connected Services</h2>
                <div className="admin-service-row">
                  <span>Content persistence</span>
                  <strong>Server JSON + Browser Sync</strong>
                </div>
                <div className="admin-service-row">
                  <span>Ask Mili AI engine</span>
                  <strong>Gemini RAG Active</strong>
                </div>
                <div className="admin-service-row">
                  <span>CV PDF download</span>
                  <strong>{content.cv?.filename || "Not uploaded"}</strong>
                </div>
                <div className="admin-service-row">
                  <span>Hero & About photos</span>
                  <strong>{content.images.heroImage !== DEFAULT_IMAGES.heroImage || content.images.aboutImage !== DEFAULT_IMAGES.aboutImage ? "Custom uploaded" : "Default assets"}</strong>
                </div>
                <div className="admin-quick-actions">
                  <button type="button" className="admin-btn-primary" onClick={openNewProject}>+ Add Project</button>
                  <button type="button" className="admin-btn-secondary" onClick={() => setTab("skills")}>Manage Skills</button>
                  <button type="button" className="admin-btn-secondary" onClick={() => setTab("settings")}>Profile & CV</button>
                </div>
              </section>
            </div>

            <section className="admin-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <div>
                  <p className="admin-card-eyebrow">Portfolio</p>
                  <h2 className="admin-card-title" style={{ marginBottom: 0 }}>Featured Projects</h2>
                </div>
                <button type="button" className="admin-btn-secondary" onClick={() => setTab("projects")}>
                  Manage all →
                </button>
              </div>
              <div className="admin-list">
                {content.projects.map((project) => (
                  <div className="admin-list-item" key={project.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
                      <span className="mono muted">{project.number}</span>
                      {project.image && <img className="admin-project-thumb" src={project.image} alt="" />}
                      <div>
                        <strong>{project.title}</strong>
                        <div className="muted" style={{ fontSize: "0.8rem" }}>
                          {project.categories.join(" · ")} {project.demo ? `· ${project.demo}` : ""}
                        </div>
                      </div>
                    </div>
                    <button type="button" className="admin-btn-secondary" onClick={() => openEditProject(project)}>
                      <Pencil className="icon" /> Edit
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "projects" && (
          <>
            {showProjectForm && (
              <section className="admin-card" style={{ marginBottom: "1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
                    {editingProjectId ? "Edit Project" : "Add New Project"}
                  </h2>
                  <button type="button" className="admin-btn-secondary" onClick={() => setShowProjectForm(false)}>
                    <X className="icon" /> Close
                  </button>
                </div>

                <form className="admin-form-grid" onSubmit={saveProject}>
                  <div className="admin-field">
                    <label htmlFor="proj-title">Project Title</label>
                    <input
                      id="proj-title"
                      className="admin-input"
                      value={projectForm.title}
                      onChange={(e) => setProjectForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Evangadi Forum"
                      required
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="proj-demo">Live Demo URL</label>
                    <input
                      id="proj-demo"
                      className="admin-input"
                      value={projectForm.demo}
                      onChange={(e) => setProjectForm((p) => ({ ...p, demo: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="proj-status">Status</label>
                    <select
                      id="proj-status"
                      className="admin-select"
                      value={projectForm.statusKey}
                      onChange={(e) => setProjectForm((p) => ({ ...p, statusKey: e.target.value }))}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-field">
                    <label htmlFor="proj-tech">Technologies (comma separated)</label>
                    <input
                      id="proj-tech"
                      className="admin-input"
                      value={projectForm.technologiesText}
                      onChange={(e) => setProjectForm((p) => ({ ...p, technologiesText: e.target.value }))}
                      placeholder="React, Node.js, MySQL"
                    />
                  </div>

                  <div className="admin-field full">
                    <label>Categories</label>
                    <div className="admin-chip-row">
                      {CATEGORY_OPTIONS.map((cat) => {
                        const selected = projectForm.categories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            className={`admin-check-chip ${selected ? "selected" : ""}`}
                            onClick={() => toggleCategory(cat.id)}
                          >
                            {selected && <Check className="icon" />}
                            {cat.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="admin-field full">
                    <label htmlFor="proj-cover-url">Project Cover Image (Upload file or paste URL)</label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
                      <label className="admin-btn-secondary" style={{ cursor: "pointer" }}>
                        <Upload className="icon" /> Upload Cover Image
                        <input type="file" accept="image/*" hidden onChange={handleProjectCoverUpload} />
                      </label>
                      <input
                        id="proj-cover-url"
                        className="admin-input"
                        style={{ flex: 1, minWidth: "220px" }}
                        value={projectForm.image}
                        onChange={(e) => setProjectForm((p) => ({ ...p, image: e.target.value }))}
                        placeholder="https://... or uploaded image"
                      />
                      {projectForm.image && (
                        <button type="button" className="admin-btn-danger" onClick={() => setProjectForm((p) => ({ ...p, image: "" }))}>
                          Clear
                        </button>
                      )}
                    </div>
                    {projectForm.image && (
                      <div className="admin-media-preview" style={{ maxWidth: "360px", marginTop: "0.65rem" }}>
                        <img src={projectForm.image} alt="Cover preview" />
                      </div>
                    )}
                  </div>

                  <div className="admin-field full">
                    <label htmlFor="proj-desc">Short Description</label>
                    <textarea
                      id="proj-desc"
                      className="admin-textarea"
                      value={projectForm.description}
                      onChange={(e) => setProjectForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Brief summary shown on the project card..."
                    />
                  </div>

                  <div className="admin-field full">
                    <label htmlFor="proj-detail">Detailed Notes</label>
                    <textarea
                      id="proj-detail"
                      className="admin-textarea"
                      value={projectForm.detail}
                      onChange={(e) => setProjectForm((p) => ({ ...p, detail: e.target.value }))}
                      placeholder="Additional details shown in the project modal..."
                    />
                  </div>

                  <div className="admin-field full" style={{ flexDirection: "row", justifyContent: "flex-end", gap: "0.75rem" }}>
                    <button type="button" className="admin-btn-secondary" onClick={() => setShowProjectForm(false)}>Cancel</button>
                    <button type="submit" className="admin-btn-primary">
                      {editingProjectId ? "Save Changes" : "Create Project"}
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="admin-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 className="admin-card-title" style={{ marginBottom: 0 }}>All Projects ({content.projects.length})</h2>
                <button type="button" className="admin-btn-primary" onClick={openNewProject}>
                  <Plus className="icon" /> Add Project
                </button>
              </div>
              <div className="admin-list">
                {content.projects.map((project) => (
                  <div className="admin-list-item" key={project.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", minWidth: 0 }}>
                      <span className="mono muted">{project.number}</span>
                      {project.image ? (
                        <img className="admin-project-thumb" src={project.image} alt={`${project.title} cover`} />
                      ) : (
                        <div className="admin-project-thumb" style={{ display: "grid", placeItems: "center" }}>
                          <ImageIcon className="icon muted" />
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <strong>{project.title}</strong>
                        <div className="muted" style={{ fontSize: "0.8rem", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {project.demo || "No live URL"}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                      {project.demo && (
                        <a className="admin-btn-secondary" href={project.demo} target="_blank" rel="noreferrer">
                          <ExternalLink className="icon" /> Open
                        </a>
                      )}
                      <button type="button" className="admin-btn-secondary" onClick={() => openEditProject(project)}>
                        <Pencil className="icon" /> Edit
                      </button>
                      <button type="button" className="admin-btn-danger" onClick={() => deleteProject(project.id)}>
                        <Trash2 className="icon" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "skills" && (
          <div className="admin-grid-2">
            <section className="admin-card">
              <h2 className="admin-card-title">Add Skill to Category</h2>
              <form className="admin-form-grid" onSubmit={addSkill}>
                <div className="admin-field full">
                  <label htmlFor="skill-cat-select">Category</label>
                  <select
                    id="skill-cat-select"
                    className="admin-select"
                    value={selectedSkillCat}
                    onChange={(e) => setSelectedSkillCat(e.target.value)}
                  >
                    {content.skillCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.titleKey ? t(cat.titleKey) : cat.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-field full">
                  <label htmlFor="new-skill-input">Skill Name</label>
                  <input
                    id="new-skill-input"
                    className="admin-input"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="e.g. TypeScript, Docker, Next.js"
                    required
                  />
                </div>
                <div className="admin-field full">
                  <button type="submit" className="admin-btn-primary">
                    <Plus className="icon" /> Add Skill
                  </button>
                </div>
              </form>

              <hr style={{ borderColor: "var(--border)", margin: "1.5rem 0" }} />

              <h3 className="admin-card-title">Add New Skill Category</h3>
              <form className="admin-form-grid" onSubmit={addSkillCategory}>
                <div className="admin-field full">
                  <label htmlFor="new-cat-name">Category Name</label>
                  <input
                    id="new-cat-name"
                    className="admin-input"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Cloud & DevOps"
                    required
                  />
                </div>
                <div className="admin-field full">
                  <label htmlFor="new-cat-skills">Initial Skills (comma separated)</label>
                  <input
                    id="new-cat-skills"
                    className="admin-input"
                    value={newCategorySkills}
                    onChange={(e) => setNewCategorySkills(e.target.value)}
                    placeholder="Docker, Vercel, Supabase"
                  />
                </div>
                <div className="admin-field full">
                  <button type="submit" className="admin-btn-secondary">
                    <Plus className="icon" /> Create Category
                  </button>
                </div>
              </form>
            </section>

            <section className="admin-card">
              <h2 className="admin-card-title">Current Skills ({totalSkills})</h2>
              <div className="admin-list">
                {content.skillCategories.map((cat) => (
                  <div className="admin-card" key={cat.id} style={{ padding: "1rem" }}>
                    <strong style={{ display: "block", marginBottom: "0.65rem" }}>
                      {cat.titleKey ? t(cat.titleKey) : cat.title} ({cat.skills.length})
                    </strong>
                    <div className="admin-chip-row">
                      {cat.skills.map((skill) => (
                        <span className="admin-skill-pill" key={skill}>
                          {skill}
                          <button
                            type="button"
                            className="admin-skill-remove"
                            aria-label={`Remove ${skill}`}
                            onClick={() => removeSkill(cat.id, skill)}
                          >
                            <X className="icon" style={{ width: "0.85rem", height: "0.85rem" }} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === "media" && (
          <>
            <div className="admin-grid-2">
              <section className="admin-card">
                <p className="admin-card-eyebrow">Home Page</p>
                <h2 className="admin-card-title">Hero Section Image</h2>
                <div className="admin-media-preview">
                  <img src={content.images.heroImage} alt="Hero section preview" />
                </div>
                <div className="admin-field" style={{ marginBottom: "0.75rem" }}>
                  <label htmlFor="hero-img-url">Image URL</label>
                  <input
                    id="hero-img-url"
                    className="admin-input"
                    value={content.images.heroImage}
                    onChange={(e) => handleSectionImageUrl("heroImage", e.target.value)}
                  />
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                  <label className="admin-btn-primary" style={{ cursor: "pointer" }}>
                    <Upload className="icon" /> Upload Hero Image
                    <input type="file" accept="image/*" hidden onChange={(e) => handleSectionImageUpload("heroImage", e.target.files?.[0])} />
                  </label>
                  <button type="button" className="admin-btn-secondary" onClick={() => handleSectionImageUrl("heroImage", DEFAULT_IMAGES.heroImage)}>
                    <RotateCcw className="icon" /> Reset Default
                  </button>
                </div>
              </section>

              <section className="admin-card">
                <p className="admin-card-eyebrow">About Section</p>
                <h2 className="admin-card-title">About Page Image</h2>
                <div className="admin-media-preview">
                  <img src={content.images.aboutImage} alt="About page preview" />
                </div>
                <div className="admin-field" style={{ marginBottom: "0.75rem" }}>
                  <label htmlFor="about-img-url">Image URL</label>
                  <input
                    id="about-img-url"
                    className="admin-input"
                    value={content.images.aboutImage}
                    onChange={(e) => handleSectionImageUrl("aboutImage", e.target.value)}
                  />
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                  <label className="admin-btn-primary" style={{ cursor: "pointer" }}>
                    <Upload className="icon" /> Upload About Image
                    <input type="file" accept="image/*" hidden onChange={(e) => handleSectionImageUpload("aboutImage", e.target.files?.[0])} />
                  </label>
                  <button type="button" className="admin-btn-secondary" onClick={() => handleSectionImageUrl("aboutImage", DEFAULT_IMAGES.aboutImage)}>
                    <RotateCcw className="icon" /> Reset Default
                  </button>
                </div>
              </section>
            </div>

            <section className="admin-card">
              <p className="admin-card-eyebrow">Projects</p>
              <h2 className="admin-card-title">Project Cover Images</h2>
              <div className="admin-list">
                {content.projects.map((project) => (
                  <div className="admin-list-item" key={project.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                      {project.image ? (
                        <img className="admin-project-thumb" src={project.image} alt="" />
                      ) : (
                        <div className="admin-project-thumb" style={{ display: "grid", placeItems: "center" }}>
                          <ImageIcon className="icon muted" />
                        </div>
                      )}
                      <div>
                        <strong>{project.title}</strong>
                        <div className="muted" style={{ fontSize: "0.8rem" }}>
                          {project.image ? "Cover image set" : "Using generated artwork"}
                        </div>
                      </div>
                    </div>
                    <label className="admin-btn-secondary" style={{ cursor: "pointer" }}>
                      <Upload className="icon" /> Upload Cover
                      <input type="file" accept="image/*" hidden onChange={(e) => handleQuickProjectCover(project.id, e.target.files?.[0])} />
                    </label>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "settings" && (
          <div className="admin-grid-2">
            <section className="admin-card">
              <p className="admin-card-eyebrow">Personal Information</p>
              <h2 className="admin-card-title">Profile & Contact Details</h2>
              <form className="admin-form-grid" onSubmit={savePersonalSettings}>
                <div className="admin-field full">
                  <label htmlFor="set-name">Full Name</label>
                  <input
                    id="set-name"
                    className="admin-input"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor="set-email">Public Contact Email</label>
                  <input
                    id="set-email"
                    type="email"
                    className="admin-input"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor="set-phone">Phone Number</label>
                  <input
                    id="set-phone"
                    className="admin-input"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="admin-field full">
                  <label htmlFor="set-github">GitHub URL</label>
                  <input
                    id="set-github"
                    className="admin-input"
                    value={profileForm.github}
                    onChange={(e) => setProfileForm((p) => ({ ...p, github: e.target.value }))}
                    placeholder="https://github.com/..."
                  />
                </div>
                <div className="admin-field full">
                  <label htmlFor="set-telegram">Telegram URL</label>
                  <input
                    id="set-telegram"
                    className="admin-input"
                    value={profileForm.telegram}
                    onChange={(e) => setProfileForm((p) => ({ ...p, telegram: e.target.value }))}
                    placeholder="https://t.me/..."
                  />
                </div>
                <div className="admin-field full">
                  <label htmlFor="set-linkedin">LinkedIn URL (Optional)</label>
                  <input
                    id="set-linkedin"
                    className="admin-input"
                    value={profileForm.linkedin}
                    onChange={(e) => setProfileForm((p) => ({ ...p, linkedin: e.target.value }))}
                    placeholder="https://linkedin.com/in/..."
                  />
                </div>
                <div className="admin-field full">
                  <button type="submit" className="admin-btn-primary">
                    <Check className="icon" /> Save Personal Information
                  </button>
                </div>
              </form>
            </section>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <section className="admin-card">
                <p className="admin-card-eyebrow">Resume / Curriculum Vitae</p>
                <h2 className="admin-card-title">Upload CV PDF</h2>
                <p className="muted" style={{ fontSize: "0.86rem", marginTop: 0 }}>
                  Uploading a PDF enables the “Download CV” button in the Hero section of your portfolio.
                </p>

                <div className="admin-list-item" style={{ marginBottom: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <FileText className="icon" style={{ color: content.cv?.dataUrl ? "#4ade80" : "var(--muted)" }} />
                    <div>
                      <strong>{content.cv?.filename || "No CV uploaded"}</strong>
                      <div className="muted" style={{ fontSize: "0.78rem" }}>
                        {content.cv?.dataUrl ? "Active & downloadable on portfolio" : "PDF up to 4 MB"}
                      </div>
                    </div>
                  </div>
                  {content.cv?.dataUrl && (
                    <a
                      className="admin-btn-secondary"
                      href={content.cv.dataUrl}
                      download={content.cv.filename || "CV.pdf"}
                    >
                      <Download className="icon" /> Preview
                    </a>
                  )}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                  <label className="admin-btn-primary" style={{ cursor: "pointer" }}>
                    <Upload className="icon" /> {content.cv?.dataUrl ? "Replace CV PDF" : "Upload CV PDF"}
                    <input type="file" accept="application/pdf,.pdf" hidden onChange={handleCvUpload} />
                  </label>
                  {content.cv?.dataUrl && (
                    <button type="button" className="admin-btn-danger" onClick={removeCv}>
                      <Trash2 className="icon" /> Remove CV
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={async () => {
                      await resetContent();
                      notify("Restored default portfolio content.");
                    }}
                  >
                    <RotateCcw className="icon" /> Reset All Defaults
                  </button>
                </div>
              </section>

              <section className="admin-card">
                <p className="admin-card-eyebrow">Admin Security</p>
                <h2 className="admin-card-title">Change Admin Password</h2>
                <form className="admin-form-grid" style={{ gridTemplateColumns: "1fr" }} onSubmit={handleChangePassword}>
                  <div className="admin-field">
                    <label htmlFor="pwd-current">Current Password</label>
                    <input
                      id="pwd-current"
                      type="password"
                      className="admin-input"
                      value={pwdForm.currentPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor="pwd-new">New Password</label>
                    <input
                      id="pwd-new"
                      type="password"
                      className="admin-input"
                      value={pwdForm.newPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor="pwd-confirm">Confirm New Password</label>
                    <input
                      id="pwd-confirm"
                      type="password"
                      className="admin-input"
                      value={pwdForm.confirmPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <button type="submit" className="admin-btn-secondary">
                    <KeyRound className="icon" /> Update Password
                  </button>
                </form>
              </section>
            </div>
          </div>
        )}

        {tab === "ai" && (
          <section className="admin-card">
            <h2 className="admin-card-title">Knowledge Sources ({knowledgeDocs.length})</h2>
            {knowledgeDocs.length === 0 ? (
              <p className="muted">No uploaded Supabase knowledge documents visible in this session. Built-in portfolio knowledge is active for MiliChat.</p>
            ) : (
              <div className="admin-list">
                {knowledgeDocs.map((doc) => (
                  <div className="admin-list-item" key={doc.id}>
                    <div>
                      <strong>{doc.original_filename}</strong>
                      <div className="muted" style={{ fontSize: "0.8rem" }}>
                        Status: {doc.status} · {doc.chunk_count} chunks
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "messages" && (
          <section className="admin-card">
            <h2 className="admin-card-title">Contact Messages ({messages.length})</h2>
            {messages.length === 0 ? (
              <p className="muted">No messages available in this session (sign in as admin in Supabase to view private contact messages).</p>
            ) : (
              <div className="admin-list">
                {messages.map((msg) => (
                  <div className="admin-list-item" key={msg.id}>
                    <div>
                      <strong>{msg.subject}</strong>
                      <div className="muted" style={{ fontSize: "0.8rem" }}>
                        {msg.name} ({msg.email}) · {msg.language}
                      </div>
                      <p style={{ margin: "0.45rem 0 0", fontSize: "0.86rem" }}>{msg.message}</p>
                    </div>
                    {!msg.is_read && (
                      <button type="button" className="admin-btn-secondary" onClick={() => markMessageRead(msg.id)}>
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
