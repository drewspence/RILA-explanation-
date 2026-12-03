"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Maximize,
  Minimize,
  Monitor,
  RotateCcw,
  Settings2,
  X,
} from "lucide-react";
import { calculateEducationalOutcome } from "@/lib/calculations/education";
import { educationalProduct } from "@/lib/products";
import { lessons } from "@/lib/scenarioPresets/lessons";
import type { RilaProductTerms } from "@/types/product";
import { CompareStrategies } from "@/components/compare/CompareStrategies";
import { AdvisorSettings } from "@/components/education/AdvisorSettings";
import { Disclosures } from "@/components/education/Disclosures";
import { NumberField } from "@/components/education/NumberField";
import {
  Portfolio,
  type PortfolioAssumptions,
} from "@/components/education/Portfolio";
import { Scenario } from "@/components/education/Scenario";
import { ScenarioTable } from "@/components/education/ScenarioTable";
import { TermPresets } from "@/components/education/TermPresets";
import { Timing } from "@/components/education/Timing";

const views = [
  { id: "explore", name: "Explore" },
  { id: "compare", name: "Compare" },
  { id: "portfolio", name: "Portfolio" },
  { id: "timing", name: "Timing & liquidity" },
] as const;
type View = (typeof views)[number]["id"];

const defaultComparison: [RilaProductTerms, RilaProductTerms] = [
  { ...educationalProduct, id: "performanceCap" },
  {
    ...educationalProduct,
    id: "performanceCap",
    protection: { kind: "buffer", rate: 0.2 },
    upside: { kind: "cap", cap: 0.08, participationRate: 1 },
  },
];
const defaultPortfolio: PortfolioAssumptions = {
  value: 500000,
  allocation: 0.4,
  terms: defaultComparison[0],
};
const defaults = {
  investment: 100000,
  market: -0.18,
  terms: educationalProduct,
  comparison: defaultComparison,
  portfolio: defaultPortfolio,
};

export default function HomePage() {
  const [view, setView] = useState<View>("explore");
  const [workspace, setWorkspace] = useState(defaults);
  const [guide, setGuide] = useState<typeof workspace | null>(null);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [settings, setSettings] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const presentButton = useRef<HTMLButtonElement>(null);
  const guidance = guide !== null;
  const lesson = lessons[lessonIndex];
  const currentView = guidance ? lesson.view : view;
  const state = guide ?? workspace;
  const advisor = guidance ? adjusting : settings;
  const { terms, investment, market, comparison, portfolio } = state;
  const outcome = useMemo(
    () => calculateEducationalOutcome(terms, market, investment),
    [terms, market, investment],
  );

  function patch(values: Partial<typeof defaults>) {
    if (guide) setGuide((previous) => previous && { ...previous, ...values });
    else setWorkspace((previous) => ({ ...previous, ...values }));
  }

  function changeTerms(value: RilaProductTerms) {
    patch({
      terms:
        value.source === "contract"
          ? {
              ...value,
              source: "hypothetical",
              label: educationalProduct.label,
              carrier: undefined,
              productName: undefined,
              contract: undefined,
            }
          : value,
    });
  }

  function changeCompareTerm(years: number) {
    patch({
      comparison: [
        { ...comparison[0], creditingPeriodMonths: years * 12 },
        { ...comparison[1], creditingPeriodMonths: years * 12 },
      ],
    });
  }

  function openLesson(index: number) {
    setLessonIndex(index);
    setGuide({ ...defaults, market: lessons[index].market });
    setAdjusting(false);
    setResetKey((key) => key + 1);
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      headingRef.current?.focus({ preventScroll: true }),
    );
  }

  useEffect(() => {
    function changed() {
      setFullscreen(document.fullscreenElement !== null);
    }
    function escape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !document.fullscreenElement &&
        guidance &&
        !["INPUT", "SELECT", "TEXTAREA"].includes(
          (event.target as HTMLElement | null)?.tagName ?? "",
        )
      ) {
        setGuide(null);
        requestAnimationFrame(() => presentButton.current?.focus());
      }
    }
    document.addEventListener("fullscreenchange", changed);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      window.removeEventListener("keydown", escape);
    };
  }, [guidance]);

  async function toggleFullscreen() {
    setFullscreenMessage("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenMessage(
        "Full screen is unavailable in this browser. The presentation is still available here.",
      );
    }
  }

  function exitGuide() {
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
    setGuide(null);
    setFullscreenMessage("");
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      presentButton.current?.focus({ preventScroll: true }),
    );
  }

  const title = guidance
    ? lesson.title
    : currentView === "compare"
      ? "Compare strategy trade-offs"
      : currentView === "portfolio"
        ? "Model a portfolio allocation"
        : currentView === "timing"
          ? "Crediting periods & liquidity"
          : terms.protection.kind === "floor"
            ? "How a RILA floor works"
            : terms.protection.kind === "indexProtection"
              ? "Explore index-linked crediting"
              : "How a RILA buffer works";
  const description = guidance
    ? lesson.objective
    : currentView === "compare"
      ? "Start with one index return. See how two sets of terms change the outcome."
      : currentView === "portfolio"
        ? "Move a share of a hypothetical portfolio into a RILA and see how it changes the result."
        : currentView === "timing"
          ? "Walk through a crediting period and see what changes if you need access to your money."
          : "See how a registered index-linked annuity can soften losses and limit gains.";

  return (
    <main
      className={`education-app ${guidance ? "guided-app" : ""} ${currentView === "explore" ? "explore-app" : ""}`}
      data-testid="app-root"
    >
      <a className="skip-link" href="#interactive-explanation">
        Skip to interactive explanation
      </a>
      <header className="app-header">
        <button
          type="button"
          className="app-brand"
          aria-label="Spence, Cassidy & Associates · Explore RILAs"
          onClick={() => {
            if (guidance) exitGuide();
            setView("explore");
            window.scrollTo(0, 0);
          }}
        >
          <Image
            src="/sca-logo.png"
            alt="Spence, Cassidy & Associates"
            width={150}
            height={41}
            priority
          />
        </button>
        {!guidance && (
          <nav className="view-nav" aria-label="Illustrations">
            {views.map(({ id, name }) => (
              <button
                type="button"
                key={id}
                aria-current={view === id ? "page" : undefined}
                onClick={() => setView(id)}
              >
                {name}
              </button>
            ))}
          </nav>
        )}
        {guidance && (
          <nav className="lesson-nav" aria-label="Presentation lessons">
            <button
              type="button"
              className="secondary-button"
              disabled={lessonIndex === 0}
              onClick={() => openLesson(lessonIndex - 1)}
            >
              <ArrowLeft size={17} /> Previous lesson
            </button>
            <div
              className="lesson-progress"
              aria-label={`Lesson ${lessonIndex + 1} of ${lessons.length}`}
            >
              {lessons.map((item, i) => (
                <button
                  key={item.title}
                  type="button"
                  title={item.title}
                  aria-label={`Lesson ${i + 1}: ${item.title}`}
                  aria-current={i === lessonIndex ? "step" : undefined}
                  onClick={() => openLesson(i)}
                />
              ))}
            </div>
            {lessonIndex < lessons.length - 1 ? (
              <button
                type="button"
                className="primary-button"
                onClick={() => openLesson(lessonIndex + 1)}
              >
                Next lesson <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                className="primary-button"
                onClick={exitGuide}
              >
                Finish presentation <ArrowRight size={17} />
              </button>
            )}
          </nav>
        )}
        <div className="header-actions">
          {guidance ? (
            <>
              <button
                type="button"
                className="quiet-button fullscreen-button"
                onClick={toggleFullscreen}
              >
                {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
                {fullscreen ? "Exit full screen" : "Full screen"}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={exitGuide}
              >
                <X size={17} /> Exit presentation
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="quiet-button"
                aria-expanded={settings}
                onClick={() => setSettings(!settings)}
              >
                <Settings2 size={17} /> Advisor settings
              </button>
              <button
                type="button"
                className="primary-button"
                ref={presentButton}
                onClick={() => openLesson(0)}
              >
                <Monitor size={17} /> Presentation view
              </button>
            </>
          )}
        </div>
      </header>

      <section className="intro" id="interactive-explanation">
        <div className="intro-topline">
          <div className="intro-tag">
            <span></span>
            {guidance
              ? `Lesson ${lessonIndex + 1} of ${lessons.length}`
              : "RILA education"}
          </div>
          {guidance && (
            <div className="guide-tools">
              <button
                className="quiet-button"
                aria-expanded={adjusting}
                onClick={() => setAdjusting(!adjusting)}
              >
                <Settings2 size={16} /> Adjust assumptions
              </button>
              <button className="quiet-button" onClick={() => openLesson(0)}>
                <RotateCcw size={16} /> Restart presentation
              </button>
            </div>
          )}
        </div>
        <div className="intro-heading">
          <div>
            <h1 ref={headingRef} tabIndex={-1}>
              {title}
            </h1>
            <p className="intro-description">{description}</p>
          </div>
          <div className="illustration-label">
            <span>Hypothetical illustration</span>
            <p>A RILA can lose money.</p>
          </div>
        </div>
      </section>

      {fullscreenMessage && <p role="alert">{fullscreenMessage}</p>}

      {guidance && currentView !== "explore" && (
        <p className="lesson-takeaway feature-takeaway">
          <strong>Takeaway</strong> {lesson.takeaway}
        </p>
      )}

      {advisor && (
        <section
          className="advisor-workspace"
          aria-label="Advisor configuration"
        >
          <div className="advisor-toolbar">
            <h2>{guidance ? "Lesson assumptions" : "Advisor configuration"}</h2>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                if (guidance) openLesson(lessonIndex);
                else {
                  setWorkspace(defaults);
                  setResetKey((key) => key + 1);
                }
              }}
            >
              <RotateCcw size={15} /> Reset to defaults
            </button>
          </div>
          {(currentView === "explore" || currentView === "timing") && (
            <>
              <AdvisorSettings
                key={resetKey}
                terms={terms}
                onChange={changeTerms}
                investment={investment}
                setInvestment={(next) => patch({ investment: next })}
              />
              {!guidance && (
                <TermPresets
                  terms={terms}
                  onLoad={(next) => {
                    patch({ terms: next });
                    setResetKey((key) => key + 1);
                  }}
                />
              )}
            </>
          )}
          {currentView === "compare" && (
            <div className="settings-grid" key={resetKey}>
              <NumberField
                label="Starting investment"
                value={investment}
                onChange={(next) => patch({ investment: next })}
                min={0}
                max={1e9}
                suffix="USD"
              />
              <NumberField
                label="Shared crediting period"
                value={comparison[0].creditingPeriodMonths / 12}
                onChange={changeCompareTerm}
                min={1}
                max={10}
                step={1}
                suffix="years"
              />
            </div>
          )}
          {currentView === "portfolio" && (
            <p>
              Adjust the portfolio size and allocation below. The RILA terms are
              open under the contribution table.
            </p>
          )}
          {currentView === "timing" && (
            <NumberField
              key={resetKey}
              label="End-of-term index return"
              value={market * 100}
              onChange={(next) => patch({ market: next / 100 })}
              min={-100}
              max={100}
            />
          )}
        </section>
      )}

      <div key={`${currentView}-${resetKey}`} className="current-view">
        {currentView === "explore" && (
          <>
            <Scenario
              terms={terms}
              investment={investment}
              outcome={outcome}
              setMarket={(next) => patch({ market: next })}
              takeaway={guidance ? lesson.takeaway : undefined}
            />
            {!guidance && (
              <ScenarioTable
                terms={terms}
                investment={investment}
                selected={market}
                onSelect={(next) => {
                  patch({ market: next });
                  document
                    .getElementById("scenario-workspace")
                    ?.scrollIntoView({ block: "start" });
                }}
              />
            )}
          </>
        )}
        {currentView === "compare" && (
          <CompareStrategies
            investment={investment}
            market={market}
            onMarket={(next) => patch({ market: next })}
            terms={comparison}
            onTerms={(next) => patch({ comparison: next })}
            advisor={advisor}
          />
        )}
        {currentView === "portfolio" && (
          <Portfolio
            assumptions={portfolio}
            onChange={(next) => patch({ portfolio: next })}
            market={market}
            onMarket={(next) => patch({ market: next })}
            advisor={advisor}
          />
        )}
        {currentView === "timing" && (
          <Timing
            terms={terms}
            outcome={outcome}
            initialStage={guidance ? 1 : 0}
          />
        )}
      </div>

      <Disclosures />
    </main>
  );
}
