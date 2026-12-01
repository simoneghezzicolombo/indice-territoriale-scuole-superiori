import type { MouseEvent } from "react";
import { UI_COPY } from "../i18n";
import { Language, ViewType } from "../types";

interface NavbarProps {
  currentView: ViewType;
  setView: (view: ViewType) => void;
  language: Language;
  setLanguage: (language: Language) => void;
  hrefFor: (view: ViewType) => string;
}

export default function Navbar({ currentView, setView, language, setLanguage, hrefFor }: NavbarProps) {
  const copy = UI_COPY[language];
  const views: ViewType[] = ["explorer", "rankings", "comparison", "methodology"];
  const navigate = (event: MouseEvent<HTMLAnchorElement>, view: ViewType) => {
    if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    setView(view);
  };

  return (
    <header className="atlas-header">
      <div className="atlas-shell atlas-header-inner">
        <a href={hrefFor("explorer")} onClick={(event) => navigate(event, "explorer")} className="atlas-wordmark">
          {copy.brandTitle} <span>{copy.brandSubtitle}</span>
        </a>
        <div className="atlas-languages" role="group" aria-label={copy.languageLabel}>
          {(["it", "en"] as const).map((option) => (
            <button key={option} type="button" lang={option} aria-label={option === "it" ? "Italiano" : "English"}
              aria-pressed={option === language} onClick={() => setLanguage(option)}>{option.toUpperCase()}</button>
          ))}
        </div>
        <nav className="atlas-nav" aria-label={copy.navigation}>
          {views.map((view) => (
            <a key={view} href={hrefFor(view)} onClick={(event) => navigate(event, view)}
              aria-current={currentView === view ? "page" : undefined}>{copy.nav[view]}</a>
          ))}
        </nav>
      </div>
    </header>
  );
}
