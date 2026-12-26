import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  CircleHelp,
  Compass,
  Hammer,
  HeartHandshake,
  Home,
  Map,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Save,
  Shield,
  Sparkles,
  Trees,
  Users,
  X,
} from "lucide-react";
import { BUILDING_TEMPLATES, GAME_DAY_MS, type ColonyBuilding, type ColonyNpc, type EntityRef, type GameState } from "./domain/game";
import { SEEDS, WORLD_PLACES, locationById, type SeedId } from "./domain/world";
import { useGameStore } from "./store/gameStore";
import "./App.css";

const WorldScene = lazy(() => import("./components/WorldScene").then((module) => ({ default: module.WorldScene })));

declare global {
  interface Window {
    render_game_to_text?: () => string;
    advanceTime?: (ms: number) => void;
  }
}

const SKILLS = [
  { id: "forest-sense", name: "Forest Sense", key: "Q", color: "#78a987", description: "Read tracks and nearby resources." },
  { id: "spark-bolt", name: "Spark Bolt", key: "E", color: "#9d86dc", description: "A small, focused burst of magic." },
];

function resourceIcon(key: string) {
  const className = "resource-glyph";
  if (key === "food") return <Trees className={className} />;
  if (key === "timber") return <span className={`${className} resource-wood`}>▰</span>;
  if (key === "stone") return <span className={`${className} resource-stone`}>⬡</span>;
  if (key === "money") return <span className={`${className} resource-coin`}>◉</span>;
  return <Sparkles className={className} />;
}

function ResourceChip({ label, value, delta, kind }: { label: string; value: number; delta: string; kind: string }) {
  return (
    <div className="resource-chip" title={`${label}: ${value} (${delta})`}>
      <span className={`resource-icon ${kind}`}>{resourceIcon(kind)}</span>
      <span className="resource-label">{label}</span>
      <strong>{Math.floor(value).toLocaleString()}</strong>
      <small>{delta}</small>
    </div>
  );
}

function SeedPicker({ onChoose, onClose, replacing }: { onChoose: (id: SeedId) => void; onClose?: () => void; replacing: boolean }) {
  const [pending, setPending] = useState<SeedId | null>(null);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="seed-title">
      <div className="seed-modal">
        {onClose && <button className="icon-button modal-close" aria-label="Close new world panel" onClick={onClose}><X size={18} /></button>}
        <div className="eyebrow"><Sparkles size={14} /> THE VOICE IS LISTENING</div>
        <h1 id="seed-title">Choose the world's first breath</h1>
        <p className="modal-lede">The great lands stay where they are. Each seed changes the local forests, resources, and small details waiting to be found.</p>
        <div className="seed-grid">
          {SEEDS.map((seed, index) => (
            <button key={seed.id} className={`seed-card ${pending === seed.id ? "seed-card-selected" : ""}`} onClick={() => setPending(seed.id)}>
              <span className={`seed-art seed-art-${index + 1}`}><span /><i /><b /></span>
              <span className="seed-number">SEED {seed.number} · {seed.focus}</span>
              <strong>{seed.name}</strong>
              <small>{seed.description}</small>
              {pending === seed.id && <span className="seed-check"><Check size={14} /></span>}
            </button>
          ))}
        </div>
        {replacing && <p className="replace-note">Starting a new world replaces this browser's current autosave.</p>}
        <button className="primary-button seed-start" disabled={!pending} onClick={() => pending && onChoose(pending)}>
          Begin reincarnation <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

function PlaceCard({ state, placeId }: { state: GameState; placeId: string }) {
  const place = locationById(placeId);
  const travel = useGameStore((store) => store.travel);
  const setWaypoint = useGameStore((store) => store.setWaypoint);
  if (!place) return null;
  const known = state.discoveredPlaceIds.includes(placeId);
  const current = state.currentLocationId === placeId;
  const selectedWaypoint = state.waypointId === placeId;

  if (!known) {
    return (
      <div className="context-card-content">
        <div className="unknown-banner"><CircleHelp size={21} /><span>UNCARTED LAND</span><small>Map detail withheld</small></div>
        <h2>Unknown territory</h2>
        <p className="context-copy">The Voice has no verified record of this place. Scout the route to reveal what lies beyond the fog.</p>
        <div className="card-facts"><span>Route estimate</span><strong>{place.routeDays} days</strong></div>
        <button className={`primary-button full-button ${selectedWaypoint ? "button-confirm" : ""}`} onClick={() => selectedWaypoint ? travel(placeId) : setWaypoint(placeId)}>
          {selectedWaypoint ? <><Compass size={16} /> Begin scouting route</> : <><MapPin size={16} /> Set scouting waypoint</>}
        </button>
        {selectedWaypoint && <small className="waypoint-note">A gold pointer and route line mark this destination.</small>}
      </div>
    );
  }

  return (
    <div className="context-card-content">
      <div className="card-kicker"><span className={`place-kind-dot place-kind-${place.kind}`} />{place.kind.toUpperCase()} · {current ? "YOUR LOCATION" : "KNOWN PLACE"}</div>
      <h2>{place.name}</h2>
      <p className="context-copy">{place.summary}</p>
      <div className="faction-plaque"><span className="faction-seal">{place.faction.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><span><small>KNOWN FACTION</small><strong>{place.faction}</strong></span><span className="faction-status">{current ? "HERE" : "DISCOVERED"}</span></div>
      <div className="card-facts"><span>Travel estimate</span><strong>{current ? "Current location" : `${Math.max(1, Math.ceil(place.routeDays / 2))} days by known route`}</strong></div>
      {!current && <button className={`primary-button full-button ${selectedWaypoint ? "button-confirm" : ""}`} onClick={() => selectedWaypoint ? travel(placeId) : setWaypoint(placeId)}>
        {selectedWaypoint ? <><Compass size={16} /> Travel to {place.name}</> : <><MapPin size={16} /> Set waypoint</>}
      </button>}
    </div>
  );
}

function NpcCard({ state, npc }: { state: GameState; npc: ColonyNpc }) {
  const talk = useGameStore((store) => store.talk);
  const hasTalked = state.trustTalkedTo.includes(npc.id);
  return (
    <div className="context-card-content">
      <div className="npc-hero">
        <div className="npc-portrait">
          <img src={npc.portraitPath} alt={`${npc.name}, ${npc.race} ${npc.role}`} />
        </div>
        <div><div className="card-kicker">SETTLEMENT RESIDENT</div><h2>{npc.name}</h2><p>{npc.race} · {npc.role}</p></div>
      </div>
      <div className="npc-tags"><span>{npc.origin === "Reincarnated" ? <Sparkles size={12} /> : <Trees size={12} />}{npc.origin}</span><span><Shield size={12} />{npc.faction}</span></div>
      <p className="context-copy">{npc.summary}</p>
      <div className="trust-row"><div><span>Trust</span><strong>{npc.trust}</strong></div><div className="trust-track"><span style={{ width: `${npc.trust}%` }} /></div></div>
      {hasTalked && <div className="known-detail"><span className="detail-label">WHAT YOU LEARNED</span><p>{npc.privateDetail}</p></div>}
      <button className="primary-button full-button" onClick={() => talk(npc.id)}><HeartHandshake size={16} />{hasTalked ? "Talk again" : "Start a conversation"}</button>
    </div>
  );
}

function BuildingCard({ building }: { building: ColonyBuilding }) {
  const repair = useGameStore((store) => store.repair);
  const assignWorker = useGameStore((store) => store.assignWorker);
  const state = useGameStore((store) => store.state);
  if (!state) return null;
  return (
    <div className="context-card-content">
      <div className="building-card-icon"><Building2 size={23} /></div>
      <div className="card-kicker">SETTLEMENT BUILDING · LEVEL {building.level}</div>
      <h2>{building.name}</h2>
      <p className="context-copy">{building.type} structure. {building.output}.</p>
      <div className="condition-row"><span>Condition</span><strong>{building.condition}%</strong></div>
      <div className="condition-track"><span style={{ width: `${building.condition}%` }} /></div>
      <div className="building-metrics"><div><small>WORKERS</small><strong>{building.workers}<em> / {building.capacity}</em></strong></div><div><small>OUTPUT</small><strong className="output-value">{building.output.split(" /")[0]}</strong></div></div>
      <div className="card-actions-stack">
        {building.workers < building.capacity && <button className="secondary-button full-button" onClick={() => assignWorker(building.id)}><Users size={15} /> Assign one worker</button>}
        {building.condition < 100 && <button className="secondary-button full-button" disabled={state.resources.timber < 4} onClick={() => repair(building.id)}><Hammer size={15} /> Repair · 4 timber</button>}
        {building.condition >= 100 && building.workers >= building.capacity && <div className="ready-note"><Check size={14} /> Running at full capacity</div>}
      </div>
    </div>
  );
}

function BuildCard() {
  const state = useGameStore((store) => store.state);
  const build = useGameStore((store) => store.build);
  if (!state) return null;
  return (
    <div className="context-card-content build-content">
      <div className="card-kicker">SETTLEMENT WORKS</div>
      <h2>Choose a project</h2>
      <p className="context-copy">Each new structure takes materials from the local stores. Workers can be assigned after construction.</p>
      {BUILDING_TEMPLATES.map((template) => {
        const canBuild = state.resources.timber >= template.cost.timber && state.resources.stone >= template.cost.stone;
        return <button className="project-card" key={template.id} disabled={!canBuild} onClick={() => build(template.id)}>
          <span className="project-icon"><Building2 size={18} /></span>
          <span className="project-copy"><strong>{template.name}</strong><small>{template.output}</small><small className="project-cost">{template.cost.timber} timber · {template.cost.stone} stone</small></span>
          <ChevronRight size={16} />
        </button>;
      })}
      <div className="card-facts build-note"><span>Local storage</span><strong>Materials stay in Tempest</strong></div>
    </div>
  );
}

function OverviewCard({ state }: { state: GameState }) {
  const currentPlace = locationById(state.currentLocationId);
  return (
    <div className="context-card-content">
      <div className="card-kicker">CURRENT EXPEDITION</div>
      <h2>{currentPlace?.name ?? "Jura-Tempest"}</h2>
      <p className="context-copy">A new civilization starts with small decisions: keep the stores healthy, learn who stands with you, and choose where to explore next.</p>
      <div className="overview-stats"><div><span>Settlers</span><strong>{state.npcs.length}</strong></div><div><span>Buildings</span><strong>{state.buildings.length}</strong></div><div><span>Known places</span><strong>{state.discoveredPlaceIds.length}</strong></div></div>
      <div className="world-note"><span className="world-note-icon"><Sparkles size={16} /></span><p>{state.lastEvent}</p></div>
      <div className="card-facts"><span>Seed</span><strong>{SEEDS.find((seed) => seed.id === state.seedId)?.name}</strong></div>
    </div>
  );
}

function ContextCard({ state, buildMode }: { state: GameState; buildMode: boolean }) {
  const selected = state.selected;
  const select = useGameStore((store) => store.select);
  const title = buildMode ? "Construction" : selected?.kind === "npc" ? "Resident" : selected?.kind === "building" ? "Building" : selected?.kind === "place" ? "Map location" : "Expedition";
  const npc = selected?.kind === "npc" ? state.npcs.find((person) => person.id === selected.id) : undefined;
  const building = selected?.kind === "building" ? state.buildings.find((item) => item.id === selected.id) : undefined;
  return (
    <aside className="inspector-panel" aria-label="Selected place details">
      <div className="inspector-heading"><span>{buildMode ? <Hammer size={15} /> : <MapPin size={15} />}{title}</span><button className="icon-button close-inspector" aria-label="Close details" onClick={() => select(null)}><X size={17} /></button></div>
      {buildMode ? <BuildCard /> : npc ? <NpcCard state={state} npc={npc} /> : building ? <BuildingCard building={building} /> : selected?.kind === "place" ? <PlaceCard state={state} placeId={selected.id} /> : <OverviewCard state={state} />}
      <div className="inspector-foot"><span className="live-dot" />Local world state saved in this browser</div>
    </aside>
  );
}

function NewWorldModal({ onClose, onStart }: { onClose: () => void; onStart: (seedId: SeedId) => void }) {
  return <SeedPicker onChoose={onStart} onClose={onClose} replacing />;
}

function StartScreen({ onChooseWorld, error }: { onChooseWorld: () => void; error: string | null }) {
  return (
    <main className="start-screen">
      <div className="start-mark"><span className="mark-glyph">✦</span><span>TEMPEST</span><small>A COLONY CHRONICLE</small></div>
      <div className="start-content">
        <span className="eyebrow"><span className="eyebrow-rule" /> THE WORLD HAS NOTICED YOU</span>
        <h1>One life ends.<br /><i>A world begins.</i></h1>
        <p>Build a place worth returning to.</p>
        <div className="start-meta"><span>01 · REINCARNATION</span><span>02 · EXPLORATION</span><span>03 · TEMPEST</span></div>
        <button className="primary-button start-button" onClick={onChooseWorld}>Choose your world <ChevronRight size={17} /></button>
        {error && <p className="error-message">{error}</p>}
      </div>
      <div className="start-art" aria-hidden="true"><div className="sun-disc" /><div className="art-island art-island-back" /><div className="art-mountain art-mountain-one" /><div className="art-mountain art-mountain-two" /><div className="art-island art-island-front" /><div className="art-city"><span /><i /><b /></div><div className="art-tree art-tree-one" /><div className="art-tree art-tree-two" /><div className="art-tree art-tree-three" /><div className="art-water" /></div>
      <div className="start-footer"><span>THE VOICE OF THE WORLD · LISTENING</span><span>LOCAL SAVE · SINGLE PLAYER</span></div>
    </main>
  );
}

function LoadingScreen() {
  return <main className="loading-screen"><div className="loading-seal">✦</div><p>Reading the world state…</p></main>;
}

function App() {
  const state = useGameStore((store) => store.state);
  const loading = useGameStore((store) => store.loading);
  const saveError = useGameStore((store) => store.saveError);
  const load = useGameStore((store) => store.load);
  const start = useGameStore((store) => store.start);
  const advance = useGameStore((store) => store.advance);
  const save = useGameStore((store) => store.save);
  const togglePause = useGameStore((store) => store.togglePause);
  const setView = useGameStore((store) => store.setView);
  const select = useGameStore((store) => store.select);
  const castSkill = useGameStore((store) => store.castSkill);
  const [seedPickerOpen, setSeedPickerOpen] = useState(false);
  const [buildMode, setBuildMode] = useState(false);
  const [showSkills, setShowSkills] = useState(false);

  useEffect(() => { void load(); }, [load]);

  const isRunning = !!state && !state.paused;

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") advance(1000);
    }, 1000);
    const autosave = window.setInterval(() => { void save(); }, 15000);
    return () => { window.clearInterval(timer); window.clearInterval(autosave); };
  }, [isRunning, state?.seedId, advance, save]);

  useEffect(() => {
    let hiddenAt: number | null = null;
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        void save();
        return;
      }
      if (hiddenAt !== null) {
        advance(Date.now() - hiddenAt);
        hiddenAt = null;
        void save();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [advance, save]);

  useEffect(() => {
    window.render_game_to_text = () => JSON.stringify({
      mode: !state ? "menu" : state.paused ? "paused" : "playing",
      seed: state?.seedId ?? null,
      day: state?.day ?? 0,
      currentLocationId: state?.currentLocationId ?? null,
      discoveredPlaceIds: state?.discoveredPlaceIds ?? [],
      waypointId: state?.waypointId ?? null,
      selected: state?.selected ?? null,
      resources: state?.resources ?? null,
      buildings: state?.buildings.map((building) => ({ id: building.id, name: building.name, workers: building.workers, condition: building.condition })) ?? [],
      npcs: state?.npcs.map((npc) => ({ id: npc.id, trust: npc.trust })) ?? [],
    });
    window.advanceTime = (ms: number) => advance(ms, true);
    return () => { delete window.render_game_to_text; delete window.advanceTime; };
  }, [state, advance]);

  const selectedPlaceName = useMemo(() => {
    if (!state) return "";
    const place = locationById(state.currentLocationId);
    return place?.name ?? "Great Jura Forest";
  }, [state]);

  const handleStartWorld = (seedId: SeedId) => {
    start(seedId);
    setSeedPickerOpen(false);
    setBuildMode(false);
    setShowSkills(false);
  };

  if (loading) return <LoadingScreen />;
  if (!state) return <>
    <StartScreen onChooseWorld={() => setSeedPickerOpen(true)} error={saveError} />
    {seedPickerOpen && <SeedPicker onChoose={handleStartWorld} onClose={() => setSeedPickerOpen(false)} replacing={false} />}
  </>;

  const seed = SEEDS.find((entry) => entry.id === state.seedId) ?? SEEDS[0];
  const dayProgress = Math.min(100, (state.dayProgressMs / GAME_DAY_MS) * 100);
  const discovered = state.discoveredPlaceIds.length;
  const selectedPlace = state.selected?.kind === "place" ? locationById(state.selected.id) : null;

  const handleView = (view: "world" | "settlement") => {
    setView(view);
    setBuildMode(false);
    setShowSkills(false);
    if (view === "settlement") select(null);
    else if (state.selected?.kind === "npc" || state.selected?.kind === "building") select({ kind: "place", id: state.currentLocationId });
  };

  return (
    <main className="game-app">
      <header className="topbar">
        <button className="brand-block" aria-label="Tempest Colony home" onClick={() => { setView("world"); select({ kind: "place", id: state.currentLocationId }); }}>
          <span className="brand-symbol">✦</span><span className="brand-word">TEMPEST<small>COLONY CHRONICLE</small></span>
        </button>
        <div className="time-block"><span className="season-mark">☀</span><span><small>DAY</small><strong>{String(state.day).padStart(2, "0")}</strong></span><span className="date-divider" /><span><small>SEASON</small><strong>EARLY GREEN</strong></span><span className="day-progress"><i style={{ width: `${dayProgress}%` }} /></span></div>
        <div className="resource-row">
          <ResourceChip kind="food" label="FOOD" value={state.resources.food} delta="+6 / d" />
          <ResourceChip kind="timber" label="TIMBER" value={state.resources.timber} delta="+3 / d" />
          <ResourceChip kind="stone" label="STONE" value={state.resources.stone} delta="stock" />
          <ResourceChip kind="money" label="COIN" value={state.resources.money} delta="+1 / d" />
          <ResourceChip kind="magic" label="MAGICULES" value={state.resources.magicules} delta="stored" />
        </div>
        <div className="top-actions">
          <button className={`pause-button ${state.paused ? "is-paused" : ""}`} onClick={togglePause} aria-label={state.paused ? "Resume game" : "Pause game"}>{state.paused ? <Play size={15} /> : <Pause size={15} />}<span>{state.paused ? "RESUME" : "PAUSE"}</span></button>
          <button className="icon-button save-button" aria-label="Save world" title="Save locally" onClick={() => { void save(); }}><Save size={17} /></button>
          <button className="icon-button new-world-button" aria-label="Start a new world" title="New world" onClick={() => setSeedPickerOpen(true)}><RefreshCw size={16} /></button>
        </div>
      </header>

      <div className="main-layout">
        <nav className="nav-rail" aria-label="Game navigation">
          <div className="nav-section-label">WORLD</div>
          <button className={`nav-item ${state.viewMode === "world" ? "nav-active" : ""}`} onClick={() => handleView("world")} title="World map"><Map size={19} /><span>Map</span></button>
          <button className={`nav-item ${state.viewMode === "settlement" ? "nav-active" : ""}`} onClick={() => handleView("settlement")} title="Settlement"><Home size={19} /><span>Colony</span></button>
          <button className={`nav-item ${showSkills ? "nav-active" : ""}`} onClick={() => { setShowSkills((value) => !value); setBuildMode(false); }} title="Skills"><BookOpen size={19} /><span>Skills</span></button>
          <div className="nav-separator" />
          <button className={`nav-item ${buildMode ? "nav-active" : ""}`} onClick={() => { setView("settlement"); setBuildMode((value) => !value); setShowSkills(false); }} title="Build"><Hammer size={19} /><span>Build</span></button>
          <button className="nav-item" onClick={() => setSeedPickerOpen(true)} title="World seed"><Compass size={19} /><span>Seeds</span></button>
          <div className="nav-spacer" />
          <div className="nav-avatar" title="Your reincarnated character"><span>R</span><i /></div>
        </nav>

        <section className="play-area" aria-label="World map and colony">
          <div className="map-topline">
            <div className="map-location-heading"><span className="map-heading-icon"><MapPin size={16} /></span><div><small>{state.viewMode === "world" ? "CENTRAL WORLD · CURRENT REGION" : "SETTLEMENT · LOCAL VIEW"}</small><strong>{state.viewMode === "world" ? selectedPlace?.name ?? selectedPlaceName : "Jura-Tempest"}</strong></div></div>
            <div className="map-status"><span className="map-status-dot" />{discovered} / {WORLD_PLACES.length} places charted <span className="map-status-divider" />{seed.name} seed</div>
            <div className="map-top-controls"><button className="mini-map-control" onClick={() => handleView("world")}><Map size={14} /> World</button><button className="mini-map-control" onClick={() => handleView("settlement")}><Home size={14} /> Tempest</button></div>
          </div>
          <Suspense fallback={<div className="world-loading"><span className="loading-seal">✦</span><strong>Assembling the world…</strong></div>}>
            <WorldScene
              seedId={state.seedId}
              viewMode={state.viewMode}
              discoveredPlaceIds={state.discoveredPlaceIds}
              selected={state.selected}
              currentLocationId={state.currentLocationId}
              waypointId={state.waypointId}
              buildings={state.buildings}
              npcs={state.npcs}
              onSelect={(selection: EntityRef | null) => { select(selection); setBuildMode(false); setShowSkills(false); }}
            />
          </Suspense>
          <div className="map-bottom-left"><span className="compass-rose">N</span><div className="mini-scale"><span /><small>REGIONAL VIEW</small></div></div>
          <div className="map-bottom-right"><span className="map-hint-key">? </span>Click a place to learn what is known</div>
          {state.waypointId && <div className="route-banner"><MapPin size={15} /><span>ROUTE SET</span><strong>{locationById(state.waypointId)?.name ?? "Unknown territory"}</strong><button onClick={() => useGameStore.getState().setWaypoint(null)}>Clear route</button></div>}
        </section>

        <ContextCard state={state} buildMode={buildMode} />
      </div>

      <footer className="bottom-bar">
        <div className="avatar-status"><div className="avatar-token"><span>R</span></div><div className="avatar-copy"><small>REINCARNATED · SLIME</small><strong>New Soul <span>LV. 1</span></strong></div><div className="stamina-bar"><i style={{ width: `${state.stamina}%` }} /></div><span className="stamina-label">{Math.floor(state.stamina)} STA</span></div>
        <div className="skill-actions">
          {SKILLS.map((skill) => {
            const cooldown = state.skillCooldowns[skill.id] ?? 0;
            return <button key={skill.id} className="skill-action" disabled={cooldown > 0 || state.stamina < 15} onClick={() => castSkill(skill.id)} title={`${skill.name}: ${skill.description}`}>
              <span className="skill-key">{skill.key}</span><span className="skill-icon" style={{ "--skill-color": skill.color } as CSSProperties}><Sparkles size={16} /></span><span className="skill-copy"><strong>{skill.name}</strong><small>{cooldown > 0 ? `${Math.ceil(cooldown)}s cooldown` : skill.description}</small></span>{cooldown > 0 && <span className="cooldown-badge">{Math.ceil(cooldown)}</span>}
            </button>;
          })}
        </div>
        <div className="event-strip"><span className="event-spark"><Sparkles size={15} /></span><div><small>WORLD VOICE</small><strong>{state.lastEvent}</strong></div></div>
        <div className="save-indicator"><span className="live-dot" />{saveError ? <span className="save-error">Save issue</span> : "LOCAL SAVE"}</div>
      </footer>

      {showSkills && <div className="skill-library-popover">
        <div className="popover-title"><BookOpen size={16} /> Skill book <button className="icon-button" onClick={() => setShowSkills(false)} aria-label="Close skill book"><X size={15} /></button></div>
        <div className="skill-book-row"><span className="skill-book-symbol"><Sparkles size={15} /></span><div><strong>Forest Sense</strong><small>Extra skill · Mastery 1 · Forest perception</small></div><button className="tiny-action" onClick={() => castSkill("forest-sense")}>Use</button></div>
        <div className="skill-book-row"><span className="skill-book-symbol violet"><Sparkles size={15} /></span><div><strong>Spark Bolt</strong><small>Common skill · Mastery 1 · Minor magic attack</small></div><button className="tiny-action" onClick={() => castSkill("spark-bolt")}>Use</button></div>
      </div>}

      {seedPickerOpen && <NewWorldModal onClose={() => setSeedPickerOpen(false)} onStart={handleStartWorld} />}
    </main>
  );
}

export default App;
