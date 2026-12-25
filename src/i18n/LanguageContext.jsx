import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import en from "./translations/en";
import am from "./translations/am";
import om from "./translations/om";
import ar from "./translations/ar";

export const languages = [
  { code: "en", label: "English", short: "EN" },
  { code: "am", label: "አማርኛ", short: "አማ" },
  { code: "om", label: "Afaan Oromoo", short: "ORM" },
  { code: "ar", label: "العربية", short: "عر" },
];

const dictionaries = { en, am, om, ar };
const LanguageContext = createContext(null);
const STORAGE_KEY = "biniyam-portfolio-language";

function readPath(dictionary, path) {
  return path.split(".").reduce((value, key) => value?.[key], dictionary);
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && dictionaries[saved]) setLanguage(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const changeLanguage = useCallback((next) => {
    if (!dictionaries[next]) return;
    window.localStorage.setItem(STORAGE_KEY, next);
    setLanguage(next);
  }, []);

  const value = useMemo(() => ({
    language,
    direction: language === "ar" ? "rtl" : "ltr",
    changeLanguage,
    t: (path) => readPath(dictionaries[language], path) ?? readPath(en, path) ?? path,
  }), [language, changeLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}

export function LanguageSelect({ className = "" }) {
  const { language, changeLanguage, t } = useLanguage();
  return (
    <span className={`language-control ${className}`}>
      <span className="sr-only">{t("language.label")}</span>
      <select
        className="language-select"
        aria-label={t("language.label")}
        value={language}
        onChange={(event) => changeLanguage(event.target.value)}
      >
        {languages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>
      <svg className="language-chevron icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="m6 8 4 4 4-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
