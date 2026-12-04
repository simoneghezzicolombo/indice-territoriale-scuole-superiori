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

type Comparison = { a: string | null; b: string | null };
type AtlasRoute = { language: Language; view: ViewType; cityId: string | null; comparison: Comparison };

function readLocation(): AtlasRoute {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const language = params.get("lang") === "en" || (params.get("lang") !== "it" && pathname.includes("/en/")) ? "en" : "it";
  const view = params.get("view");
  return {
    language,
    view: view === "rankings" || view === "comparison" || view === "methodology" ? view : "explorer",
    cityId: params.get("comune"),
    comparison: { a: params.get("a"), b: params.get("b") },
  };
}

function atlasUrl(route: AtlasRoute) {
  const { language, view, cityId, comparison } = route;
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
  for (const key of ["a", "b"] as const) {
    const value = comparison[key];
    if (view === "comparison" && value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return url.pathname + url.search + url.hash;
}

function resolveComparison(cities: CityData[], comparison: Comparison, legacyCityId: string | null) {
  const alphabetical = [...cities].sort((a, b) => a.name.localeCompare(b.name, "it"));
  const a = alphabetical.find((city) => city.id === (comparison.a ?? legacyCityId)) || alphabetical[0];
  const b = alphabetical.find((city) => city.id === comparison.b && city.id !== a.id)
    || alphabetical.find((city) => city.id !== a.id) || a;
  return { a, b };
}

export default function App() {
  const [route, setRoute] = useState(readLocation);
  const [showRankings, setShowRankings] = useState(() => readLocation().view === "rankings");
  const [citiesData, setCitiesData] = useState<CityData[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const mainRef = useRef<HTMLElement>(null);
  const { view: currentView, language, cityId, comparison } = route;
  const cityPair = citiesData?.length ? resolveComparison(citiesData, comparison, cityId) : null;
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
  }, [language, prefix]);

  useEffect(() => {
    if (!citiesData?.length) return;
    document.title = language === "en"
      ? `Territorial Upper Secondary School Index | Italy, ${citiesData.length} municipalities`
      : `Indice territoriale scuole superiori | ${citiesData.length} comuni italiani`;
  }, [citiesData, language]);

  useEffect(() => {
    let cancelled = false;
    loadCitiesData().then((data) => {
      if (cancelled) return;
      setCitiesData(data);
      setIsLoading(false);
    });
    return () => { cancelled = true; };
  }, [loadAttempt]);

  useEffect(() => {
    if (currentView !== "comparison" || !citiesData?.length) return;
    const pair = resolveComparison(citiesData, route.comparison, cityId);
    if (pair.a.id === route.comparison.a && pair.b.id === route.comparison.b) return;
    const normalized = { ...route, comparison: { a: pair.a.id, b: pair.b.id } };
    window.history.replaceState(null, "", atlasUrl(normalized));
    setRoute(normalized);
  }, [citiesData, cityId, currentView, route]);

  const routeForView = (view: ViewType) => ({
    ...route,
    view,
    comparison: view === "comparison" && cityPair ? { a: cityPair.a.id, b: cityPair.b.id } : comparison,
  });

  const navigate = (nextRoute: AtlasRoute, replace = false) => {
    if (nextRoute.view === "rankings") setShowRankings(true);
    const url = atlasUrl(nextRoute);
    if (url !== window.location.pathname + window.location.search + window.location.hash) {
      if (replace) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
    }
    setRoute(nextRoute);
    if (nextRoute.view !== currentView) {
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
    }
  };

  const setView = (view: ViewType) => {
    if (view !== currentView) navigate(routeForView(view));
  };

  const setLanguage = (nextLanguage: Language) => {
    if (language !== nextLanguage) navigate({ ...route, language: nextLanguage });
  };

  const setActiveCity = (nextCityId: string) => {
    if (cityId !== nextCityId) navigate({ ...route, cityId: nextCityId }, true);
  };

  const openExplorerCity = (nextCityId: string) => navigate({ ...route, view: "explorer", cityId: nextCityId });

  const openComparison = (targetCityId: string) => {
    if (!citiesData?.length) return;
    const a = citiesData.find((city) => city.id === targetCityId);
    if (!a) return;
    const pair = resolveComparison(citiesData, { a: a.id, b: comparison.b }, null);
    navigate({ ...route, view: "comparison", comparison: { a: pair.a.id, b: pair.b.id } });
  };

  const setComparisonCity = (side: "a" | "b", nextCityId: string) => {
    if (comparison[side] !== nextCityId) {
      navigate({ ...route, comparison: { ...comparison, [side]: nextCityId } });
    }
  };

  return (
    <div className="atlas-app">
      <a className="atlas-skip" href="#atlas-content">{copy.skipContent}</a>
      <Navbar currentView={currentView} setView={setView} language={language} setLanguage={setLanguage} hrefFor={(view) => atlasUrl(routeForView(view))} />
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
              <ExplorerView isCurrent={currentView === "explorer"} language={language} setView={setView} openComparison={openComparison}
                citiesData={citiesData} activeCityId={cityId} setActiveCityId={setActiveCity} />
            </div>
            {showRankings && (
              <div hidden={currentView !== "rankings"}>
                <RankingsView language={language} openComparison={openComparison} openExplorerCity={openExplorerCity} citiesData={citiesData} />
              </div>
            )}
            {currentView === "comparison" && cityPair && (
              <CompareView language={language} cityA={cityPair.a} cityB={cityPair.b}
                setCityA={(id) => setComparisonCity("a", id)} setCityB={(id) => setComparisonCity("b", id)}
                openExplorerCity={openExplorerCity} citiesData={citiesData} />
            )}
          </>
        )}
      </main>
      {(!isLoading || currentView === "methodology") && <Footer language={language} />}
    </div>
  );
}
