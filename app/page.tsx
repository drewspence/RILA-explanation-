"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChartNoAxesColumn, Columns2, LockKeyhole, ChartPie, Wallet, Clock3, ChartSpline, CalendarRange,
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
import { QuickTerms } from "@/components/education/QuickTerms";
import { LockWalkthrough } from "@/components/education/LockWalkthrough";
import { Scenario } from "@/components/education/Scenario";
import { ScenarioTable } from "@/components/education/ScenarioTable";
import { TermPresets } from "@/components/education/TermPresets";
import { Timing } from "@/components/education/Timing";
import {
  CreditingTermComparison,
  initialSingleAllocation,
  SingleYearAllocation,
  type SingleAllocationAssumptions,
} from "@/components/illustrations/AllocationTools";
import { initialMarketCycle, type MarketCycleAssumptions } from "@/components/illustrations/MarketPathEditor";
import { MarketCycleSimulator } from "@/components/illustrations/MarketCycleSimulator";
import { annualExample, mixedAllocationExample } from "@/lib/scenarioPresets/marketCycles";
import type { RenewalTerms } from "@/lib/calculations/creditingPaths";

const views = [
  { id: "explore", icon: ChartNoAxesColumn, short: "Explore", name: "Explore" },
  { id: "compare", icon: Columns2, short: "Compare", name: "Compare" },
  { id: "lock", icon: LockKeyhole, short: "Lock & get back in", name: "Lock & get back in" },
  { id: "allocation", icon: ChartPie, short: "Allocation", name: "Build an Allocation" },
  { id: "portfolio", icon: Wallet, short: "Portfolio", name: "Portfolio" },
  { id: "timing", icon: Clock3, short: "Timing & liquidity", name: "Timing & liquidity" },
  { id: "cycle", icon: ChartSpline, short: "Market cycles", name: "Market Cycle Simulator" },
  { id: "crediting", icon: CalendarRange, short: "Term comparison", name: "Crediting Term Comparison" },
] as const;
type View = (typeof views)[number]["id"];
const toolTitles = {
  allocation: "Strategy allocation",
  cycle: "Market cycles",
  crediting: "Crediting terms",
} as const;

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
  singleAllocation: initialSingleAllocation,
  marketCycle: initialMarketCycle,
  cycleTerms: annualExample,
  cycleRenewals: {} as RenewalTerms,
  termSlices: mixedAllocationExample,
};

async function leaveFullscreen() {
  if (
    document.fullscreenElement &&
    typeof document.exitFullscreen === "function"
  ) {
    await document.exitFullscreen();
  }
}

export default function HomePage() {
  const [view, setView] = useState<View>("explore");
  const [workspace, setWorkspace] = useState(defaults);
  const [guide, setGuide] = useState<{
    index: number;
    assumptions: typeof defaults;
  } | null>(null);
  const [focus, setFocus] = useState(false);
  const [settings, setSettings] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const presentButton = useRef<HTMLButtonElement>(null);
  const focusButton = useRef<HTMLButtonElement>(null);
  const focusFrame = useRef<number>();
  const guidance = guide !== null;
  const lessonIndex = guide?.index ?? 0;
  const lesson = lessons[lessonIndex];
  const currentView = guidance ? lesson.view : view;
  const isMulti = currentView === "cycle" || currentView === "crediting";
  const advanced = currentView === "allocation" || isMulti;
  const state = guide?.assumptions ?? workspace;
  const advisor = guidance ? adjusting : settings;
  const { terms, investment, market, comparison, portfolio } = state;
  const outcome = useMemo(
    () => calculateEducationalOutcome(terms, market, investment),
    [terms, market, investment],
  );

  function patch(values: Partial<typeof defaults>) {
    if (guide)
      setGuide(
        (previous) =>
          previous && {
            ...previous,
            assumptions: { ...previous.assumptions, ...values },
          },
      );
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

  function patchAllocation(values: Partial<SingleAllocationAssumptions>) {
    patch({ singleAllocation: { ...state.singleAllocation, ...values } });
  }

  function patchMarketCycle(values: Partial<MarketCycleAssumptions>) {
    patch({ marketCycle: { ...state.marketCycle, ...values } });
  }

  function selectView(next: View) {
    setView(next);
    window.scrollTo(0, 0);
  }

  function toggleAdvisor() {
    setSettings(!settings);
    if (!settings) {
      if (focusFrame.current !== undefined) cancelAnimationFrame(focusFrame.current);
      focusFrame.current = requestAnimationFrame(() => {
        const panel = document.querySelector<HTMLElement>(
          advanced ? "#tool-advisor > summary" : ".advisor-workspace",
        );
        panel?.focus({ preventScroll: true });
        panel?.scrollIntoView({ block: "start" });
      });
    }
  }

  const focusAfterRender = useCallback(
    (ref: { current: HTMLElement | null }) => {
      if (focusFrame.current !== undefined)
        cancelAnimationFrame(focusFrame.current);
      focusFrame.current = requestAnimationFrame(() =>
        ref.current?.focus({ preventScroll: true }),
      );
    },
    [],
  );

  function openLesson(index: number) {
    const next = lessons[index];
    if (!next) return;
    setGuide({ index, assumptions: { ...defaults, market: next.market } });
    setAdjusting(false);
    setFullscreenMessage("");
    setResetKey((key) => key + 1);
    window.scrollTo(0, 0);
    focusAfterRender(headingRef);
  }

  async function toggleFullscreen() {
    setFullscreenMessage("");
    try {
      if (document.fullscreenElement) await leaveFullscreen();
      else {
        if (typeof document.documentElement.requestFullscreen !== "function")
          throw new Error("Fullscreen unavailable");
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setFullscreenMessage(
        "Full screen is unavailable in this browser. You can continue in this window.",
      );
    }
  }

  const exitImmersive = useCallback(
    (mode: "guide" | "focus") => {
      if (
        document.fullscreenElement &&
        typeof document.exitFullscreen === "function"
      ) {
        void leaveFullscreen().catch(() => {});
      }
      if (mode === "focus") setFocus(false);
      else setGuide(null);
      setFullscreenMessage("");
      window.scrollTo(0, 0);
      focusAfterRender(mode === "focus" ? focusButton : presentButton);
    },
    [focusAfterRender],
  );

  function openFocus() {
    setFocus(true);
    setFullscreenMessage("");
    window.scrollTo(0, 0);
    focusAfterRender(headingRef);
  }

  useEffect(() => {
    function changed() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || document.fullscreenElement) return;
      if (focus) exitImmersive("focus");
      else if (
        guidance &&
        !(
          event.target instanceof HTMLElement &&
          event.target.matches("input, select, textarea")
        )
      )
        exitImmersive("guide");
    }
    changed();
    document.addEventListener("fullscreenchange", changed);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      window.removeEventListener("keydown", escape);
    };
  }, [exitImmersive, focus, guidance]);

  useEffect(
    () => () => {
      if (focusFrame.current !== undefined)
        cancelAnimationFrame(focusFrame.current);
    },
    [],
  );

  function exitGuide() {
    exitImmersive("guide");
  }

  const title = guidance
    ? lesson.title
    : advanced
      ? toolTitles[currentView as keyof typeof toolTitles]
      : currentView === "lock" ? "Lock & get back in"
      : currentView === "compare"
      ? "Compare strategies"
      : currentView === "portfolio"
        ? "Portfolio mix"
        : currentView === "timing"
          ? "Crediting periods & liquidity"
          : terms.upside.kind === "dualDirection" ? "How Dual Direction works"
          : terms.upside.kind === "trigger" && terms.upside.condition === "withinBuffer" ? "How Dual Precision works"
          : terms.protection.kind === "floor"
            ? "How a RILA floor works"
            : terms.protection.kind === "indexProtection"
              ? "Explore index-linked crediting"
              : "How a RILA buffer works";
  const meeting = !guidance && !focus;
  const showQuickTerms = meeting && currentView === "explore" && !settings;

  return (
    <main
      className={`education-app ${meeting ? "meeting" : ""} ${focus ? "focus-app" : ""} ${guidance ? "guided-app" : ""} ${currentView === "explore" ? "explore-app" : currentView === "compare" ? "compare-app" : ""} ${advanced ? "tool-app" : ""}`}
      data-testid="app-root"
    >
      <a className="skip-link" href="#interactive-explanation">
        Skip to interactive explanation
      </a>
      <div className="navigation">
        <button type="button" className="app-brand" aria-label="RILA Education home"
          onClick={() => {
            if (guidance) exitGuide();
            if (focus) exitImmersive("focus");
            selectView("explore");
          }}>
          <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <path key={i} d={`M3 ${37 - i * 4} Q${35 - i * 4} ${35 - i * 4} ${37 - i * 4} 3`} stroke="currentColor" strokeWidth="1.35" />
            ))}
          </svg>
          <span>RILA <small>Education</small></span>
        </button>
        {meeting && (
          <nav className="chapters" aria-label="Education tools">
            {[false, true].map((multi) => (
              <div className="chapter" key={String(multi)} data-active={multi === isMulti}>
                <button className="chapter-title" type="button" aria-current={multi === isMulti || undefined}
                  aria-label={multi ? "Multi-Year RILA" : "Single-Year RILA"}
                  onClick={() => { if (multi !== isMulti) selectView(multi ? "cycle" : "explore"); }}>
                  {multi ? "Multi-year" : "Single-year"}
                </button>
                <div className="chapter-links">
                  {views.filter(({ id }) => (id === "cycle" || id === "crediting") === multi)
                    .map(({ id, name, icon: Icon, short }) => (
                      <button type="button" key={id} aria-label={name}
                        aria-current={view === id ? "page" : undefined} onClick={() => selectView(id)}>
                        <Icon size={18} strokeWidth={1.55} aria-hidden="true" />{short}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </nav>
        )}
      </div>
      <header className="app-header">
        {meeting && <h1 id="interactive-explanation" tabIndex={-1}>{title}</h1>}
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
          {guidance || focus ? (
            <>
              {focus && (
                <button
                  type="button"
                  className="quiet-button"
                  aria-expanded={settings}
                  onClick={toggleAdvisor}
                >
                  <Settings2 size={17} /> Advisor settings
                </button>
              )}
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
                onClick={() => exitImmersive(focus ? "focus" : "guide")}
              >
                <X size={17} />{" "}
                {focus ? "Exit chart focus" : "Exit presentation"}
              </button>
            </>
          ) : (
            <>
              {view !== "lock" && (
                <button type="button" className="quiet-button" aria-label="Advisor settings"
                  aria-expanded={settings} onClick={toggleAdvisor}>
                  <Settings2 size={17} /> Settings
                </button>
              )}
              {(view === "explore" || view === "compare" || advanced) && (
                <button
                  type="button"
                  className="secondary-button"
                  aria-label="Chart focus"
                  ref={focusButton}
                  onClick={openFocus}
                >
                  <Maximize size={16} /> Focus
                </button>
              )}
              <button
                type="button"
                className="primary-button"
                aria-label="Presentation view"
                ref={presentButton}
                onClick={() => openLesson(0)}
              >
                <Monitor size={17} /> Present
              </button>
            </>
          )}
        </div>
      </header>

      <section className="intro" id={meeting ? undefined : "interactive-explanation"}>
        <div className="intro-topline">
          {guidance && (
            <div className="intro-tag">
              <span></span>
              Lesson {lessonIndex + 1} of {lessons.length}
            </div>
          )}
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
            {!meeting && <h1 ref={headingRef} tabIndex={-1}>
              {focus
                ? advanced
                  ? title
                  : currentView === "compare"
                  ? "Compare strategy outcomes"
                  : "Explore the return"
                : title}
            </h1>}
            {showQuickTerms && <QuickTerms terms={terms} onChange={changeTerms} />}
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

      {advisor && !advanced && currentView !== "lock" && (
        <section
          className="advisor-workspace"
          tabIndex={-1}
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
              focus={focus}
            />
            {!guidance && !focus && (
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
            focus={focus}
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
        {currentView === "lock" && <LockWalkthrough standalone />}
        {currentView === "timing" && (
          <Timing
            terms={terms}
            outcome={outcome}
            initialStage={guidance ? 1 : 0}
          />
        )}
        {currentView === "allocation" && (
          <SingleYearAllocation state={state.singleAllocation} onChange={patchAllocation} advisor={advisor} onAdvisorChange={guidance ? setAdjusting : setSettings} focus={focus} />
        )}
        {currentView === "cycle" && (
          <MarketCycleSimulator state={state.marketCycle} terms={state.cycleTerms} renewals={state.cycleRenewals}
            onMarketChange={patchMarketCycle} onTermsChange={(cycleTerms) => patch({ cycleTerms })}
            onRenewalChange={(cycleRenewals) => patch({ cycleRenewals })} advisor={advisor} onAdvisorChange={guidance ? setAdjusting : setSettings} focus={focus} />
        )}
        {currentView === "crediting" && (
          <CreditingTermComparison state={state.marketCycle} slices={state.termSlices} onMarketChange={patchMarketCycle}
            onSlicesChange={(termSlices) => patch({ termSlices })} advisor={advisor} onAdvisorChange={guidance ? setAdjusting : setSettings} focus={focus} />
        )}
      </div>

      <Disclosures />
    </main>
  );
}
