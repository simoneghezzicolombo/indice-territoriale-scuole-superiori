import { useEffect, useRef, useState } from "react";
import { assetPath, loadCitiesData } from "./data";
import { UI_COPY } from "./i18n";
import { CityData, Language, ViewType } from "./types";
import CompareView from "./components/CompareView";
import ExplorerView from "./components/ExplorerView";
import Footer from "./components/Footer";
import MethodologyView from "./components/MethodologyView";
import Navbar from "./components/Navbar";
import RankingsView from "./components/RankingsView";

function readLocation() {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const language: Language = params.get("lang") === "en" || (params.get("lang") !== "it" && pathname.includes("/en/")) ? "en" : "it";
  const view = params.get("view");
  return {
    language,
    view: (view === "rankings" || view === "comparison" || view === "methodology" ? view : "explorer") as ViewType,
    cityId: params.get("comune"),
  };
}

function atlasUrl(language: Language, view: ViewType, cityId: string | null) {
  const url = new URL(window.location.href);
  url.pathname = assetPath(language === "en" ? "en/" : "");
  url.searchParams.set("lang", language);
  if (view === "explorer") url.searchParams.delete("view");
  else {
    url.searchParams.set("view", view);
    url.hash = "";
  }
  if (cityId) url.searchParams.set("comune", cityId);
  else url.searchParams.delete("comune");
  return url.pathname + url.search + url.hash;
}

export default function App() {
  const [route, setRoute] = useState(readLocation);
  const [showRankings, setShowRankings] = useState(() => readLocation().view === "rankings");
  const [citiesData, setCitiesData] = useState<CityData[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [cityAName, setCityAName] = useState("Fossano");
  const [cityBName, setCityBName] = useState("Merate");
  const mainRef = useRef<HTMLElement>(null);
  const { view: currentView, language, cityId } = route;
  const copy = UI_COPY[language];
  const prefix = language === "en" ? "en/" : "";

  useEffect(() => {
    const onPopState = () => {
      const restored = readLocation();
      if (restored.view === "rankings") setShowRankings(true);
      setRoute(restored);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    const canonical = `https://simoneghezzicolombo.github.io/indice-territoriale-scuole-superiori/${prefix}`;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonical);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonical);
    document.title = language === "en" ? "Territorial Upper Secondary School Index | Italy, 474 municipalities" : "Indice territoriale scuole superiori | 474 comuni italiani";
  }, [language, prefix]);

  useEffect(() => {
    let cancelled = false;
    loadCitiesData().then((data) => {
      if (cancelled) return;
      setCitiesData(data);
      setIsLoading(false);
      if (data.length >= 2) {
        setCityAName(data[0].name);
        setCityBName(data[1].name);
      }
    });
    return () => { cancelled = true; };
  }, [loadAttempt]);

  const setView = (view: ViewType, nextCityId = cityId) => {
    if (view === currentView && nextCityId === cityId) return;
    if (view === "rankings") setShowRankings(true);
    const url = atlasUrl(language, view, nextCityId);
    if (url !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.pushState(null, "", url);
    }
    setRoute({ view, language, cityId: nextCityId });
    if (view !== currentView) {
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
    }
  };

  const setLanguage = (nextLanguage: Language) => {
    if (language === nextLanguage) return;
    window.history.pushState(null, "", atlasUrl(nextLanguage, currentView, cityId));
    setRoute({ ...route, language: nextLanguage });
  };

  const setActiveCity = (nextCityId: string) => {
    if (cityId === nextCityId) return;
    window.history.replaceState(null, "", atlasUrl(language, currentView, nextCityId));
    setRoute({ ...route, cityId: nextCityId });
  };

  const setSelectedCompareCity = (cityName: string, target: "A" | "B") => {
    const alternative = citiesData?.find((city) => city.name !== cityName)?.name;
    if (target === "A") {
      setCityAName(cityName);
      if (cityName === cityBName && alternative) setCityBName(alternative);
    } else {
      setCityBName(cityName);
      if (cityName === cityAName && alternative) setCityAName(alternative);
    }
  };

  const openExplorerCity = (nextCityId: string) => setView("explorer", nextCityId);

  return (
    <div className="atlas-app">
      <a className="atlas-skip" href="#atlas-content">{copy.skipContent}</a>
      <Navbar currentView={currentView} setView={setView} language={language} setLanguage={setLanguage} hrefFor={(view) => atlasUrl(language, view, cityId)} />
      <main id="atlas-content" className="atlas-shell atlas-main" tabIndex={-1} ref={mainRef}>
        {currentView === "methodology" && <MethodologyView language={language} />}
        {!citiesData?.length && currentView !== "methodology" && (
          <div>
            <div className="atlas-intro"><h1>{copy.atlasTitle}</h1><p>{copy.atlasIntro}</p></div>
            <section className="atlas-status" aria-busy={isLoading || undefined}>
              <p role="status">{isLoading ? copy.loadingTitle : copy.dataUnavailable}</p>
              {isLoading ? <p>{copy.loadingText}</p> : (
                <button type="button" className="atlas-action" onClick={() => {
                  setIsLoading(true);
                  setLoadAttempt((attempt) => attempt + 1);
                }}>{copy.retry}</button>
              )}
              <p><a href={assetPath(prefix + "comuni/")}>{copy.staticRecords}</a></p>
            </section>
          </div>
        )}
        {!!citiesData?.length && (
          <>
            <div hidden={currentView !== "explorer"}>
              <ExplorerView
                isCurrent={currentView === "explorer"}
                language={language}
                setView={setView}
                setSelectedCompareCity={setSelectedCompareCity}
                citiesData={citiesData}
                activeCityId={cityId}
                setActiveCityId={setActiveCity}
              />
            </div>
            {showRankings && (
              <div hidden={currentView !== "rankings"}>
                <RankingsView language={language} setView={setView} setSelectedCompareCity={setSelectedCompareCity} openExplorerCity={openExplorerCity} citiesData={citiesData} />
              </div>
            )}
            {currentView === "comparison" && (
              <CompareView language={language} cityAName={cityAName} cityBName={cityBName} setCityA={setCityAName} setCityB={setCityBName} openExplorerCity={openExplorerCity} citiesData={citiesData} />
            )}
          </>
        )}
      </main>
      {(!isLoading || currentView === "methodology") && <Footer language={language} />}
    </div>
  );
}
