import {
  Braces,
  Cpu,
  Database,
  Globe,
  Layers,
  MonitorSmartphone,
  Search,
  Sparkles,
  Terminal as TerminalIcon,
  Webhook,
} from "lucide-react";

const BRAND_ICONS = {
  HTML5: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#E34F26" d="M3 2l1.6 18.2L12 22l7.4-1.8L21 2H3z" />
      <path fill="#EF652A" d="M12 3.5v17l6-1.5 1.3-15.5H12z" />
      <path fill="#FFFFFF" d="M12 9.4H8.4l-.2-2.2H12V5H6l.6 6.6H12V9.4zm0 5.9l-2.5-.7-.2-1.8H7.1l.3 3.5 4.6 1.3v-2.3z" />
      <path fill="#EBEBEB" d="M12 9.4v2.2h2.8l-.3 3-2.5.7v2.3l4.6-1.3.6-6.9H12zm0-4.4v2.2h5.7l.2-2.2H12z" />
    </svg>
  ),
  CSS3: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#1572B6" d="M3 2l1.6 18.2L12 22l7.4-1.8L21 2H3z" />
      <path fill="#33A9DC" d="M12 3.5v17l6-1.5 1.3-15.5H12z" />
      <path fill="#FFFFFF" d="M12 9.4H6.5l.2 2.2H12V9.4zm0-4.4H6.1l.2 2.2H12V5zm0 10.3l-2.5-.7-.2-1.8H7.1l.3 3.5 4.6 1.3v-2.3z" />
      <path fill="#EBEBEB" d="M12 9.4v2.2h2.8l-.3 3-2.5.7v2.3l4.6-1.3.8-9.1H12V7.2h3.1l-.2 2.2H12z" />
    </svg>
  ),
  JavaScript: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="3" fill="#F7DF1E" />
      <path
        fill="#000000"
        d="M13.2 16.9c.4.7.9 1.2 1.9 1.2.8 0 1.3-.4 1.3-.9 0-.6-.5-.9-1.4-1.3l-.5-.2c-1.4-.6-2.3-1.3-2.3-2.9 0-1.4 1.1-2.5 2.8-2.5 1.2 0 2.1.4 2.7 1.5l-1.5.9c-.3-.6-.7-.8-1.2-.8-.6 0-.9.3-.9.8 0 .5.3.8 1.2 1.1l.5.2c1.6.7 2.5 1.4 2.5 3 0 1.7-1.4 2.6-3.2 2.6-1.8 0-2.9-.8-3.5-2l1.6-.7zm-5.7.2c.3.5.6.9 1.2.9.6 0 1-.2 1-1.2v-6.4h1.9v6.5c0 2-1.1 2.9-2.8 2.9-1.5 0-2.4-.8-2.8-1.7l1.5-1z"
      />
    </svg>
  ),
  React: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
      <g fill="none" stroke="#61DAFB" strokeWidth="1.3">
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
      </g>
    </svg>
  ),
  Bootstrap: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="4.5" fill="#7952B3" />
      <path
        fill="#FFFFFF"
        d="M8.6 6.8h4.1c1.7 0 2.8.9 2.8 2.3 0 1-.6 1.8-1.5 2.1v.1c1.2.2 2 1.1 2 2.3 0 1.6-1.2 2.6-3.1 2.6H8.6V6.8zm1.9 3.9h2c.9 0 1.4-.4 1.4-1.2s-.5-1.2-1.4-1.2h-2v2.4zm0 4h2.2c1 0 1.5-.5 1.5-1.3s-.6-1.3-1.6-1.3h-2.1v2.6z"
      />
    </svg>
  ),
  "Node.js": (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#5FA04E"
        d="M12 2L3.3 7v10L12 22l8.7-5V7L12 2zm3.7 13.7c0 1.3-.9 2.1-2.5 2.1-1.3 0-2.2-.5-2.7-1.4l1.3-.8c.3.5.7.8 1.4.8.7 0 1.1-.3 1.1-.9V9.8h1.4v5.9z"
      />
    </svg>
  ),
  "Express.js": (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="4" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
      <text x="12" y="15.2" textAnchor="middle" fill="#F8FAFC" fontSize="9.5" fontWeight="700" fontFamily="monospace">
        ex
      </text>
    </svg>
  ),
  MySQL: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="6.5" rx="7.5" ry="3" fill="#00758F" />
      <path fill="#00758F" d="M4.5 6.5v11c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-11c0 1.7-3.4 3-7.5 3s-7.5-1.3-7.5-3z" opacity="0.88" />
      <path fill="#F29111" d="M12 10.5c3.5 0 6.5-1 7.5-2.3v2.5c-1 1.3-4 2.3-7.5 2.3s-6.5-1-7.5-2.3V8.2c1 1.3 4 2.3 7.5 2.3z" />
    </svg>
  ),
  "Gemini API": (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="geminiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path fill="url(#geminiGrad)" d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10z" />
    </svg>
  ),
  Git: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#F05032"
        d="M21.4 11.1L12.9 2.6c-.5-.5-1.3-.5-1.8 0L9.3 4.4l2.2 2.2c.5-.2 1.1-.1 1.6.4.4.4.6 1 .4 1.6l2.1 2.1c.6-.2 1.2-.1 1.6.4.6.6.6 1.6 0 2.2-.6.6-1.6.6-2.2 0-.5-.5-.6-1.2-.3-1.7l-2-2v5.2c.2.1.3.2.5.3.6.6.6 1.6 0 2.2-.6.6-1.6.6-2.2 0-.6-.6-.6-1.6 0-2.2.2-.2.4-.3.6-.4V9.5c-.2-.1-.4-.2-.6-.4-.5-.5-.6-1.2-.3-1.7L8.3 5.3 2.6 11c-.5.5-.5 1.3 0 1.8l8.5 8.5c.5.5 1.3.5 1.8 0l8.5-8.5c.5-.5.5-1.3 0-1.7z"
      />
    </svg>
  ),
  GitHub: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#F8FAFC"
        d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.88-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.27 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.6.69.49A10.24 10.24 0 0 0 22 12.23C22 6.58 17.52 2 12 2z"
      />
    </svg>
  ),
  "VS Code": (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#007ACC" d="M17.5 2.5l4 1.9v15.2l-4 1.9-10.2-9.5L17.5 2.5z" />
      <path fill="#1F9CF0" d="M17.5 2.5v19L7.3 12 17.5 2.5z" opacity="0.85" />
      <path fill="#0065A9" d="M3.2 8.2l2.1-1.5 5.4 5.3-5.4 5.3-2.1-1.5 3.6-3.8-3.6-3.8z" />
    </svg>
  ),
  Bash: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect width="20" height="18" x="2" y="3" rx="3" fill="#293138" stroke="#4EAA25" strokeWidth="1.2" />
      <path fill="none" stroke="#4EAA25" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M6.5 9l3.5 3-3.5 3M11.5 15h5" />
    </svg>
  ),
};

const FALLBACK_ICONS = {
  "Responsive Design": MonitorSmartphone,
  "REST API": Webhook,
  HTTP: Globe,
  SQL: Database,
  "Database Design": Layers,
  RAG: Sparkles,
  Embeddings: Cpu,
  "Semantic Search": Search,
  "AI Integration": Braces,
  Terminal: TerminalIcon,
};

export function SkillIcon({ name }) {
  const brand = BRAND_ICONS[name];
  if (brand) {
    return <span className="skill-badge-icon">{brand}</span>;
  }
  const Icon = FALLBACK_ICONS[name] || TerminalIcon;
  return (
    <span className="skill-badge-icon">
      <Icon aria-hidden="true" />
    </span>
  );
}
