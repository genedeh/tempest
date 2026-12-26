import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ArrowUp,
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  Clock3,
  CircleHelp,
  Compass,
  Hammer,
  HeartHandshake,
  Home,
  Map,
  MapPin,
  Mountain,
  Pause,
  Play,
  RefreshCw,
  Save,
  Shield,
  Sparkles,
  Swords,
  Trees,
  Users,
  X,
} from "lucide-react";
import { BUILDING_TEMPLATES, buildingOutput, colonyProductionPerDay, GAME_DAY_MS, MAX_BUILDING_LEVEL, type BattleDoctrine, type BattleOrderId, type BattleTimerSeconds, type ColonyBuilding, type ColonyNpc, type EntityRef, type GameState } from "./domain/game";
import { SEEDS, WORLD_PLACES, locationById, type SeedId } from "./domain/world";
import { useGameStore } from "./store/gameStore";
import { REBIRTH_INTENTS, rollReincarnation, type RebirthIntentId } from "./domain/rebirth";
import { SAVE_SLOT_IDS, type SaveSlotId } from "./storage/database";
import { decodeSaveFile, encodeSaveFile } from "./storage/saveFile";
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

const THOUGHT_CARD_ART = [
  { icon: Shield, type: "VOW", caption: "Keep someone safe", tone: "protect" },
  { icon: BookOpen, type: "INSIGHT", caption: "Learn what waits ahead", tone: "understand" },
  { icon: Mountain, type: "TRIAL", caption: "Outlast the hard days", tone: "endure" },
  { icon: Users, type: "KINSHIP", caption: "Find a place to belong", tone: "belong" },
  { icon: Hammer, type: "LEGACY", caption: "Make something that lasts", tone: "build" },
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
            <button key={seed.id} className={`seed-card ${pending === seed.id ? "seed-card-selected" : ""}`} aria-pressed={pending === seed.id} onClick={() => setPending(seed.id)}>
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

function RebirthFlow({ seedId, replacing, onFinish, onCancel }: { seedId: SeedId; replacing: boolean; onFinish: (thoughts: RebirthIntentId[]) => void; onCancel: () => void }) {
  const [thoughts, setThoughts] = useState<RebirthIntentId[]>([]);
  const [revealed, setRevealed] = useState(false);
  const result = useMemo(() => rollReincarnation(seedId, thoughts), [seedId, thoughts]);
  const toggleThought = (id: RebirthIntentId) => {
    setRevealed(false);
    setThoughts((current) => current.includes(id) ? current.filter((thought) => thought !== id) : current.length < 3 ? [...current, id] : current);
  };
  return (
    <div className="modal-backdrop rebirth-backdrop" role="dialog" aria-modal="true" aria-labelledby="rebirth-title">
      <div className="rebirth-modal">
        <button className="icon-button modal-close" aria-label="Return to seed choice" onClick={onCancel}><X size={18} /></button>
        <div className="eyebrow"><Sparkles size={14} /> BETWEEN WORLDS</div>
        <h1 id="rebirth-title">Choose the world's first breath</h1>
        <p className="modal-lede">Choose three words to hold onto. They gently tilt a hidden race and starting-profile roll; they do not let you pick a race or skill. No quick tapping is required.</p>
        <div className="thought-grid">
          {REBIRTH_INTENTS.map((intent, index) => {
            const selected = thoughts.includes(intent.id);
            const cardArt = THOUGHT_CARD_ART[index];
            const ThoughtIcon = cardArt.icon;
            const locked = thoughts.length === 3 && !selected;
            return <button key={intent.id} className={`thought-card thought-card-${cardArt.tone} ${selected ? "thought-card-selected" : ""} ${locked ? "thought-card-locked" : ""}`} aria-pressed={selected} aria-label={`${intent.label}: ${intent.thought}${selected ? ", selected" : locked ? ", selection limit reached" : ""}`} disabled={locked} onClick={() => toggleThought(intent.id)}>
              <span className="thought-art" aria-hidden="true">
                <span className="thought-index">{cardArt.type}</span>
                <ThoughtIcon className="thought-symbol" strokeWidth={1.4} />
                {selected && <span className="thought-check"><Check size={17} /></span>}
              </span>
              <span className="thought-copy"><strong>{intent.label}</strong><small>{cardArt.caption}</small><em>{intent.thought}</em></span>
            </button>;
          })}
        </div>
        <div className="rebirth-actions">
          <span className="thought-count"><span className="thought-count-number">{thoughts.length}</span> / 3 thoughts held</span>
          {!revealed ? <button className="primary-button" disabled={thoughts.length !== 3} onClick={() => setRevealed(true)}>Listen to the Voice <ChevronRight size={17} /></button> : <button className="primary-button" onClick={() => onFinish(thoughts)}>Wake in {result.race} form <ChevronRight size={17} /></button>}
        </div>
        {revealed && <div className="rebirth-result" aria-live="polite">
          <div><span>THE VOICE ANSWERS</span><strong>{result.race} · {result.role}</strong><small>Race passive: {result.passive}</small></div>
          <p>Your first skills are rolled from your new profile. {result.uniqueSkills.length ? `A rare unique skill stirs: ${result.uniqueSkills.join(", ")}.` : "No unique skill manifested at birth; skill growth remains open."}</p>
        </div>}
        {replacing && <p className="replace-note">Awakening replaces the current world in this browser save.</p>}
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
  const upgrade = useGameStore((store) => store.upgrade);
  const assignWorker = useGameStore((store) => store.assignWorker);
  const state = useGameStore((store) => store.state);
  if (!state) return null;
  const output = buildingOutput(building);
  const timberCost = 18 * building.level;
  const stoneCost = 8 * building.level;
  const canUpgrade = building.level < MAX_BUILDING_LEVEL && state.resources.timber >= timberCost && state.resources.stone >= stoneCost;
  return (
    <div className="context-card-content">
      <div className="building-card-icon"><Building2 size={23} /></div>
      <div className="card-kicker">SETTLEMENT BUILDING · LEVEL {building.level}</div>
      <h2>{building.name}</h2>
      <p className="context-copy">{building.type} structure. {output}.</p>
      <div className="condition-row"><span>Condition</span><strong>{building.condition}%</strong></div>
      <div className="condition-track"><span style={{ width: `${building.condition}%` }} /></div>
      <div className="building-metrics"><div><small>WORKERS</small><strong>{building.workers}<em> / {building.capacity}</em></strong></div><div><small>OUTPUT</small><strong className="output-value">{output.replace(" / day", "")}</strong></div></div>
      <div className="card-actions-stack">
        {building.workers < building.capacity && <button className="secondary-button full-button" onClick={() => assignWorker(building.id)}><Users size={15} /> Assign one worker</button>}
        {building.condition < 100 && <button className="secondary-button full-button" disabled={state.resources.timber < 4} onClick={() => repair(building.id)}><Hammer size={15} /> Repair · 4 timber</button>}
        {building.level < MAX_BUILDING_LEVEL && <button className="secondary-button full-button" disabled={!canUpgrade} onClick={() => upgrade(building.id)}><ArrowUp size={15} /> Upgrade to level {building.level + 1} · {timberCost} timber · {stoneCost} stone</button>}
        {building.level >= MAX_BUILDING_LEVEL && <div className="ready-note"><Check size={14} /> Maximum prototype level reached</div>}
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

function EncounterPanel({ state, onClose }: { state: GameState; onClose: () => void }) {
  const fightSkill = useGameStore((store) => store.fightSkill);
  const beginEncounter = useGameStore((store) => store.beginEncounter);
  const clearEncounter = useGameStore((store) => store.clearEncounter);
  const withdrawEncounter = useGameStore((store) => store.withdrawEncounter);
  const encounter = state.encounter;
  if (!encounter) return null;
  const leaveEncounter = () => {
    if (encounter.result === "active") withdrawEncounter();
    else clearEncounter();
    onClose();
  };
  const skills = [
    { id: "forest-sense", name: "Forest Sense", damage: 14, tone: "green" },
    { id: "spark-bolt", name: "Spark Bolt", damage: 24, tone: "violet" },
    ...(state.player.uniqueSkills.includes("Unusual Adaptation") ? [{ id: "unusual-adaptation", name: "Unusual Adaptation", damage: 20, tone: "violet" }] : []),
  ];
  return <div className="modal-backdrop encounter-backdrop" role="dialog" aria-modal="true" aria-labelledby="encounter-title">
    <section className="encounter-modal">
      <button className="icon-button modal-close" aria-label={encounter.result === "active" ? "Withdraw from encounter" : "Close encounter"} onClick={leaveEncounter}><X size={18} /></button>
      <div className="eyebrow"><Swords size={14} /> PERSONAL ENCOUNTER · ROUND {encounter.rounds + 1}</div>
      <h1 id="encounter-title">{encounter.result === "active" ? encounter.enemyName : encounter.result === "victory" ? "The trail is clear" : "You wake at Tempest"}</h1>
      <p className="modal-lede">Your troops are away on their own doctrine. This is a personal encounter: skills, cooldowns, stamina, and the creature's counterattack all matter.</p>
      <div className="encounter-bars">
        <div className="encounter-unit"><span>YOU · {state.player.race}</span><strong>{state.player.health} / {state.player.maxHealth} HP</strong><div className="encounter-track"><i className="health-player" style={{ width: `${Math.max(0, state.player.health / state.player.maxHealth * 100)}%` }} /></div></div>
        <div className="encounter-unit"><span>{encounter.enemyKind.toUpperCase()}</span><strong>{encounter.health} / {encounter.maxHealth} HP</strong><div className="encounter-track"><i className="health-enemy" style={{ width: `${Math.max(0, encounter.health / encounter.maxHealth * 100)}%` }} /></div></div>
      </div>
      {encounter.result === "active" ? <div className="encounter-skills">
        {skills.map((skill) => {
          const cooldown = state.skillCooldowns[skill.id] ?? 0;
          return <button key={skill.id} className={`encounter-skill encounter-skill-${skill.tone}`} disabled={cooldown > 0 || state.stamina < 15} onClick={() => fightSkill(skill.id)}>
            <span><Sparkles size={17} /></span><strong>{skill.name}</strong><small>{cooldown > 0 ? `${Math.ceil(cooldown)}s cooldown` : `~${skill.damage} base damage · 15 stamina`}</small>
          </button>;
        })}
      </div> : <div className="encounter-outcome" aria-live="polite">{encounter.result === "victory" ? "You earned 28 experience, 8 coin, and 3 magicules. Skill mastery rose." : state.lastEvent}</div>}
      <div className="encounter-log" aria-live="polite">{encounter.log.slice(-4).map((line, index) => <p key={`${index}-${line}`}>{line}</p>)}</div>
      <div className="encounter-footer">
        <span>{state.player.memoryFragments} memory fragment{state.player.memoryFragments === 1 ? "" : "s"} · {state.player.deaths} return{state.player.deaths === 1 ? "" : "s"}</span>
        {encounter.result === "active" ? <button className="secondary-button" onClick={leaveEncounter}>Withdraw and regroup</button> : <button className="primary-button" onClick={() => { if (encounter.result === "defeat") beginEncounter(); else clearEncounter(); if (encounter.result === "victory") onClose(); }}> {encounter.result === "defeat" ? "Try again" : "Return to the colony"}</button>}
      </div>
    </section>
  </div>;
}

function MerchantDecisionCard({ state }: { state: GameState }) {
  const resolve = useGameStore((store) => store.resolveMerchantCard);
  const card = state.pendingDecision;
  if (!card) return null;
  return <div className="modal-backdrop decision-backdrop" role="dialog" aria-modal="true" aria-labelledby="decision-title">
    <section className="decision-modal">
      <div className="eyebrow"><HeartHandshake size={14} /> WORLD VOICE · DAY {card.createdDay}</div>
      <div className="decision-signal"><span className="decision-avatar">M</span><span><small>DECISION FROM</small><strong>{card.speaker}</strong></span></div>
      <h1 id="decision-title">{card.title}</h1>
      <p className="modal-lede">{card.body}</p>
      {state.offlineReport && <OfflineReportSummary report={state.offlineReport} />}
      <div className="decision-options">
        <button className="decision-option" disabled={state.resources.money < 12} onClick={() => resolve("buy-supplies")}>
          <span className="decision-option-mark">+</span><span><strong>Buy food and stone</strong><small>Pay 12 coin · gain 8 food and 4 stone</small></span><ChevronRight size={16} />
        </button>
        <button className="decision-option" disabled={state.resources.timber < 18} onClick={() => resolve("sell-timber")}>
          <span className="decision-option-mark">↗</span><span><strong>Sell timber</strong><small>Send 18 timber · gain 20 coin</small></span><ChevronRight size={16} />
        </button>
        <button className="decision-option decision-decline" onClick={() => resolve("decline")}>
          <span className="decision-option-mark">—</span><span><strong>Decline for now</strong><small>Keep your current stock and let the caravan leave</small></span><ChevronRight size={16} />
        </button>
      </div>
      <div className="decision-paused"><Pause size={13} /> Time waits here. Later offline days resume after your choice.</div>
    </section>
  </div>;
}

function OfflineReportSummary({ report }: { report: NonNullable<GameState["offlineReport"]> }) {
  return <div className="offline-report-summary">
    <div><span>WORLD REPORT · {report.days} GAME DAYS</span><strong>While you were away</strong></div>
    <p>+{report.foodGained} food · +{report.timberGained} timber · +{report.moneyGained} coin</p>
    <small>{report.stoppedForDecision ? "Catch-up stopped at a decision. Later days wait for your answer." : "Production and daily income continued."}</small>
  </div>;
}

function OfflineReportCard({ report }: { report: NonNullable<GameState["offlineReport"]> }) {
  const clearOfflineReport = useGameStore((store) => store.clearOfflineReport);
  return <div className="modal-backdrop offline-report-backdrop" role="dialog" aria-modal="true" aria-labelledby="offline-report-title">
    <section className="offline-report-modal">
      <button className="icon-button modal-close" aria-label="Close world report" onClick={clearOfflineReport}><X size={18} /></button>
      <div className="eyebrow"><Clock3 size={14} /> WORLD REPORT · DAY {report.startDay} → {report.startDay + report.days}</div>
      <h1 id="offline-report-title">The colony kept moving</h1>
      <p className="modal-lede">{report.days} in-game day{report.days === 1 ? "" : "s"} passed since your last visit.</p>
      <OfflineReportSummary report={report} />
      <button className="primary-button campaign-start" onClick={clearOfflineReport}>Return to the world <ChevronRight size={16} /></button>
    </section>
  </div>;
}

function CampaignPanel({ state, onClose, onJoin }: { state: GameState; onClose: () => void; onJoin: () => void }) {
  const startBattle = useGameStore((store) => store.startBattle);
  const orderBattle = useGameStore((store) => store.orderBattle);
  const clearBattle = useGameStore((store) => store.clearBattle);
  const [doctrine, setDoctrine] = useState<BattleDoctrine>("Hold ground");
  const [timerSeconds, setTimerSeconds] = useState<BattleTimerSeconds>(10);
  const battle = state.battle;
  const canClose = !battle || battle.status !== "active" || !battle.currentObjective;
  const doctrines: Array<{ value: BattleDoctrine; detail: string }> = [
    { value: "Hold ground", detail: "Keep the line steady. Favors resolve and defensive strength." },
    { value: "Screen the road", detail: "Use scouts to watch the flanks and control routes." },
    { value: "Protect supplies", detail: "Keep merchants and provisions behind the line." },
  ];
  const orders: Array<{ id: BattleOrderId; label: string; detail: string }> = [
    { id: "hold", label: "Hold the causeway", detail: "Stability · resolve and strength" },
    { id: "flank", label: "Send scouts through the trees", detail: "Pressure · focus and strength" },
    { id: "escort", label: "Escort supply wagons", detail: "Logistics · empathy and resolve" },
  ];
  return <div className="modal-backdrop campaign-backdrop" role="dialog" aria-modal="true" aria-labelledby="campaign-title">
    <section className="campaign-modal">
      <button className="icon-button modal-close" aria-label={canClose ? "Close campaign panel" : "Choose an objective before leaving"} disabled={!canClose} onClick={onClose}><X size={18} /></button>
      <div className="eyebrow"><Shield size={14} /> BORDER CAMPAIGN · JURA ROAD</div>
      {!battle ? <>
        <h1 id="campaign-title">Set the army's doctrine</h1>
        <p className="modal-lede">Leaders move the troops automatically. You set the standing rule, then answer only the important objective cards.</p>
        <div className="doctrine-list">{doctrines.map((item) => <button key={item.value} className={`doctrine-card ${doctrine === item.value ? "doctrine-selected" : ""}`} aria-pressed={doctrine === item.value} onClick={() => setDoctrine(item.value)}><strong>{item.value}</strong><small>{item.detail}</small></button>)}</div>
        <div className="battle-timer-setting" role="group" aria-label="Objective card timer"><span>OBJECTIVE TIMER</span><div>
          <button aria-pressed={timerSeconds === 10} className={timerSeconds === 10 ? "timer-selected" : ""} onClick={() => setTimerSeconds(10)}>10 seconds</button>
          <button aria-pressed={timerSeconds === 30} className={timerSeconds === 30 ? "timer-selected" : ""} onClick={() => setTimerSeconds(30)}>30 seconds</button>
          <button aria-pressed={timerSeconds === null} className={timerSeconds === null ? "timer-selected" : ""} onClick={() => setTimerSeconds(null)}>No timer</button>
        </div></div>
        <button className="primary-button campaign-start" onClick={() => startBattle(doctrine, timerSeconds)}>Begin the border skirmish <ChevronRight size={16} /></button>
      </> : <>
        <h1 id="campaign-title">{battle.status === "active" ? `Skirmish · round ${battle.round} of 3` : battle.status === "victory" ? "The column holds" : "The army regroups"}</h1>
        <p className="modal-lede">Doctrine: <strong>{battle.doctrine}</strong>. Objective cards pause the colony clock. {battle.timerSeconds === null ? "This battle waits for your order." : "If the timer expires, doctrine and commander stats choose an order."}</p>
        <div className="army-readout"><div><span>ALLIED STRENGTH</span><strong>{battle.alliedStrength}</strong></div><div><span>ENEMY PRESSURE</span><strong>{battle.enemyStrength}</strong></div><div><span>SUPPLIES</span><strong>{battle.supplies}</strong></div></div>
        {battle.status === "active" && battle.currentObjective ? <>
          <div className="objective-card"><div className="objective-heading"><span>{battle.currentObjective.remainingSeconds === null ? "OBJECTIVE CARD · NO TIMER" : `OBJECTIVE CARD · ${battle.currentObjective.remainingSeconds}s`}</span>{battle.currentObjective.remainingSeconds !== null && <span className="objective-countdown" aria-label={`${battle.currentObjective.remainingSeconds} seconds remaining`}><i style={{ width: `${(battle.currentObjective.remainingSeconds / battle.timerSeconds!) * 100}%` }} /></span>}</div><h2>{battle.currentObjective.title}</h2><p>{battle.currentObjective.body}</p>
            <div className="objective-options">{orders.map((order) => <button key={order.id} onClick={() => orderBattle(order.id)}><strong>{order.label}</strong><small>{order.detail}</small></button>)}</div>
          </div>
          <button className="campaign-join" onClick={onJoin}><Swords size={15} /> Join the front personally · skill cooldowns apply</button>
        </> : <div className={`campaign-result campaign-result-${battle.status}`} aria-live="polite">{battle.status === "victory" ? "You won the skirmish. The troops return with light losses and a small coin reward." : "The army pulled back to regroup. No territory changed while you were away."}</div>}
        <div className="campaign-log">{battle.log.slice(-4).map((line, index) => <p key={`${index}-${line}`}>{line}</p>)}</div>
        {battle.status !== "active" && <button className="primary-button campaign-start" onClick={() => { clearBattle(); onClose(); }}>Return to the colony</button>}
      </>}
    </section>
  </div>;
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

function StartScreen({ onChooseWorld, onOpenSaves, hasSaves, error }: { onChooseWorld: () => void; onOpenSaves: () => void; hasSaves: boolean; error: string | null }) {
  return (
    <main className="start-screen">
      <div className="start-art" aria-hidden="true" />
      <div className="start-mark"><span className="mark-glyph">✦</span><span className="start-brand-name">TEMPEST<small>COLONY CHRONICLE</small></span></div>
      <div className="start-layout">
        <section className="start-content">
          <span className="eyebrow"><span className="eyebrow-rule" /> THE VOICE IS LISTENING</span>
          <h1>One life ends.<br /><i>A world begins.</i></h1>
          <p className="start-quote">“The last thought fades.<br />The Voice remembers.”</p>
          <div className="start-meta"><span>REINCARNATION</span><i /> <span>EXPLORATION</span><i /> <span>TEMPEST</span></div>
        </section>
        <nav className="start-menu" aria-label="Chronicle menu">
          <div className="start-menu-heading"><span>YOUR NEXT CHAPTER</span><h2>Enter the world</h2><p>Choose a seed, leave your last thoughts with the Voice, and begin again.</p></div>
          <button className="start-menu-option start-menu-option-active" onClick={onChooseWorld}>
            <ChevronRight size={17} />
            <span><strong>Begin reincarnation</strong><small>Start a new chronicle</small></span>
            <span className="menu-key">ENTER</span>
          </button>
          {hasSaves && <button className="start-menu-option" onClick={onOpenSaves}><Save size={17} /><span><strong>Open saved worlds</strong><small>Continue a local chronicle</small></span><ChevronRight className="menu-arrow" size={16} /></button>}
          <div className="start-menu-note"><span className="live-dot" /> WORLD STATE SAVES LOCALLY</div>
          {error && <p className="error-message">{error}</p>}
        </nav>
      </div>
      <div className="start-footer"><span>THE VOICE OF THE WORLD · LISTENING</span><span>SINGLE-PLAYER CHRONICLE</span></div>
    </main>
  );
}

function LoadingScreen() {
  return <main className="loading-screen"><div className="loading-seal">✦</div><p>Reading the world state…</p></main>;
}

function SaveManager({ state, onClose }: { state: GameState | null; onClose: () => void }) {
  const activeSlotId = useGameStore((store) => store.activeSlotId);
  const slotRecords = useGameStore((store) => store.slotRecords);
  const refreshSlots = useGameStore((store) => store.refreshSlots);
  const saveToSlot = useGameStore((store) => store.saveToSlot);
  const loadSlot = useGameStore((store) => store.loadSlot);
  const importToSlot = useGameStore((store) => store.importToSlot);
  const [selectedSlot, setSelectedSlot] = useState<SaveSlotId>(activeSlotId);
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState(false);
  useEffect(() => { void refreshSlots(); }, [refreshSlots]);
  const selectedIndex = SAVE_SLOT_IDS.indexOf(selectedSlot);
  const selectedRecord = slotRecords[selectedIndex];

  const exportWorld = () => {
    if (!state) return;
    const blobUrl = URL.createObjectURL(new Blob([encodeSaveFile(state)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = `tempest-${state.seedId}-day-${state.day}.json`;
    anchor.click();
    URL.revokeObjectURL(blobUrl);
    setMessage("World exported as a local JSON file.");
  };

  const importWorld = async (file: File | undefined) => {
    if (!file) return;
    setWorking(true);
    try {
      const decoded = decodeSaveFile(await file.text());
      await importToSlot(selectedSlot, decoded);
      setMessage(`Imported into ${selectedSlot}.`);
      await refreshSlots();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That save could not be imported.");
    } finally {
      setWorking(false);
    }
  };

  return <div className="modal-backdrop save-backdrop" role="dialog" aria-modal="true" aria-labelledby="save-title">
    <section className="save-manager">
      <button className="icon-button modal-close" aria-label="Close save manager" onClick={onClose}><X size={18} /></button>
      <div className="eyebrow"><Save size={14} /> LOCAL WORLD ARCHIVE</div>
      <h1 id="save-title">Save slots</h1>
      <p className="modal-lede">Worlds stay in this browser. Export a JSON file to move or back up a save.</p>
      <div className="save-slot-list">
        {SAVE_SLOT_IDS.map((slotId, index) => {
          const record = slotRecords[index];
          return <button key={slotId} className={`save-slot-card ${selectedSlot === slotId ? "save-slot-selected" : ""}`} aria-pressed={selectedSlot === slotId} onClick={() => setSelectedSlot(slotId)}>
            <span className="slot-number">SLOT {String(index + 1).padStart(2, "0")}</span>
            <strong>{record ? `${record.state.player?.race ?? "Awakened"} · Day ${record.state.day}` : "Empty world"}</strong>
            <small>{record ? `${SEEDS.find((seed) => seed.id === record.state.seedId)?.name ?? record.state.seedId} · ${new Date(record.updatedAt).toLocaleString()}` : "Ready for a new world or imported save"}</small>
            {slotId === activeSlotId && <span className="slot-active">ACTIVE</span>}
          </button>;
        })}
      </div>
      <div className="save-actions">
        <button className="primary-button" disabled={!state || working} onClick={() => void saveToSlot(selectedSlot)}>Save current world here</button>
        <button className="secondary-button" disabled={!selectedRecord || working} onClick={() => { void loadSlot(selectedSlot); onClose(); }}>Load selected slot</button>
        <button className="secondary-button" disabled={!state || working} onClick={exportWorld}>Export JSON</button>
        <label className={`secondary-button save-import ${working ? "save-import-disabled" : ""}`}>
          Import JSON
          <input type="file" accept=".json,application/json" disabled={working} onChange={(event) => { void importWorld(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
        </label>
      </div>
      {message && <p className="save-message" aria-live="polite">{message}</p>}
    </section>
  </div>;
}

function App() {
  const state = useGameStore((store) => store.state);
  const loading = useGameStore((store) => store.loading);
  const saveError = useGameStore((store) => store.saveError);
  const slotRecords = useGameStore((store) => store.slotRecords);
  const load = useGameStore((store) => store.load);
  const start = useGameStore((store) => store.start);
  const advance = useGameStore((store) => store.advance);
  const save = useGameStore((store) => store.save);
  const togglePause = useGameStore((store) => store.togglePause);
  const setView = useGameStore((store) => store.setView);
  const select = useGameStore((store) => store.select);
  const castSkill = useGameStore((store) => store.castSkill);
  const beginEncounter = useGameStore((store) => store.beginEncounter);
  const fightSkill = useGameStore((store) => store.fightSkill);
  const tickBattle = useGameStore((store) => store.tickBattle);
  const [seedPickerOpen, setSeedPickerOpen] = useState(false);
  const [showSaveManager, setShowSaveManager] = useState(false);
  const [rebirthSeed, setRebirthSeed] = useState<SeedId | null>(null);
  const [buildMode, setBuildMode] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [showEncounter, setShowEncounter] = useState(false);
  const [showCampaign, setShowCampaign] = useState(false);

  useEffect(() => { void load(); }, [load]);

  const battleId = state?.battle?.id;
  const battleStatus = state?.battle?.status;
  const campaignNeedsOrder = state?.battle?.status === "active" && !!state.battle.currentObjective && state.encounter?.result !== "active";
  const isRunning = !!state && !state.paused && !state.pendingDecision && !campaignNeedsOrder;

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") advance(1000);
    }, 1000);
    const autosave = window.setInterval(() => { void save(); }, 15000);
    return () => { window.clearInterval(timer); window.clearInterval(autosave); };
  }, [isRunning, state?.seedId, advance, save]);

  useEffect(() => {
    if (!battleId || battleStatus !== "active" || state?.paused || state?.encounter || showSaveManager) return;
    const timer = window.setInterval(() => tickBattle(), 1000);
    return () => window.clearInterval(timer);
  }, [battleId, battleStatus, state?.paused, state?.encounter, showSaveManager, tickBattle]);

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
      player: state?.player ?? null,
      encounter: state?.encounter ?? null,
      pendingDecision: state?.pendingDecision ?? null,
      offlineReport: state?.offlineReport ?? null,
      battle: state?.battle ?? null,
    });
    window.advanceTime = (ms: number) => advance(ms, true);
    return () => { delete window.render_game_to_text; delete window.advanceTime; };
  }, [state, advance]);

  const selectedPlaceName = useMemo(() => {
    if (!state) return "";
    const place = locationById(state.currentLocationId);
    return place?.name ?? "Great Jura Forest";
  }, [state]);

  const handleSeedSelected = (seedId: SeedId) => {
    setSeedPickerOpen(false);
    setRebirthSeed(seedId);
  };

  const handleStartWorld = (seedId: SeedId, thoughts: RebirthIntentId[]) => {
    start(seedId, thoughts);
    setRebirthSeed(null);
    setBuildMode(false);
    setShowSkills(false);
    setShowEncounter(false);
  };

  const handleMapSelect = useCallback((selection: EntityRef | null) => {
    select(selection);
    setBuildMode(false);
    setShowSkills(false);
  }, [select]);

  if (loading) return <LoadingScreen />;
  if (!state) return <>
    <StartScreen onChooseWorld={() => setSeedPickerOpen(true)} onOpenSaves={() => setShowSaveManager(true)} hasSaves={slotRecords.some(Boolean)} error={saveError} />
    {seedPickerOpen && <SeedPicker onChoose={handleSeedSelected} onClose={() => setSeedPickerOpen(false)} replacing={false} />}
    {rebirthSeed && <RebirthFlow seedId={rebirthSeed} replacing={false} onCancel={() => setRebirthSeed(null)} onFinish={(thoughts) => handleStartWorld(rebirthSeed, thoughts)} />}
    {showSaveManager && <SaveManager state={null} onClose={() => setShowSaveManager(false)} />}
  </>;

  const seed = SEEDS.find((entry) => entry.id === state.seedId) ?? SEEDS[0];
  const dayProgress = Math.min(100, (state.dayProgressMs / GAME_DAY_MS) * 100);
  const discovered = state.discoveredPlaceIds.length;
  const production = colonyProductionPerDay(state.buildings);
  const campaignNeedsDecision = state.battle?.status === "active" && !!state.battle.currentObjective;
  const selectedPlace = state.selected?.kind === "place" ? locationById(state.selected.id) : null;
  const availableSkills = [
    ...SKILLS,
    ...(state.player.uniqueSkills.includes("Unusual Adaptation") ? [{ id: "unusual-adaptation", name: "Unusual Adaptation", key: "R", color: "#bc8fdc", description: "A rare adaptive response." }] : []),
  ];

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
          <ResourceChip kind="food" label="FOOD" value={state.resources.food} delta={`+${production.food} / d`} />
          <ResourceChip kind="timber" label="TIMBER" value={state.resources.timber} delta={`+${production.timber} / d`} />
          <ResourceChip kind="stone" label="STONE" value={state.resources.stone} delta="stock" />
          <ResourceChip kind="money" label="COIN" value={state.resources.money} delta="+1 / d" />
          <ResourceChip kind="magic" label="MAGICULES" value={state.resources.magicules} delta="stored" />
        </div>
        <div className="top-actions">
          <button className={`pause-button ${state.paused ? "is-paused" : ""}`} onClick={togglePause} aria-label={state.paused ? "Resume game" : "Pause game"}>{state.paused ? <Play size={15} /> : <Pause size={15} />}<span>{state.paused ? "RESUME" : "PAUSE"}</span></button>
          <button className="icon-button save-button" aria-label="Save world" title="Save locally" onClick={() => setShowSaveManager(true)}><Save size={17} /></button>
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
          <button className={`nav-item ${showEncounter ? "nav-active" : ""}`} onClick={() => { if (!state.encounter || state.encounter.result !== "active") beginEncounter(); setShowEncounter(true); setShowSkills(false); setBuildMode(false); }} title="Personal encounter"><Swords size={19} /><span>Encounter</span></button>
          <button className={`nav-item ${showCampaign ? "nav-active" : ""}`} onClick={() => { setShowCampaign(true); setShowEncounter(false); setShowSkills(false); setBuildMode(false); }} title="Army campaign"><Shield size={19} /><span>Campaign</span></button>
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
              onSelect={handleMapSelect}
            />
          </Suspense>
          <div className="map-bottom-left"><span className="compass-rose">N</span><div className="mini-scale"><span /><small>REGIONAL VIEW</small></div></div>
          <div className="map-bottom-right"><span className="map-hint-key">? </span>Click a place to learn what is known</div>
          {state.waypointId && <div className="route-banner"><MapPin size={15} /><span>ROUTE SET</span><strong>{locationById(state.waypointId)?.name ?? "Unknown territory"}</strong><button onClick={() => useGameStore.getState().setWaypoint(null)}>Clear route</button></div>}
        </section>

        <ContextCard state={state} buildMode={buildMode} />
      </div>

      <footer className="bottom-bar">
        <div className="avatar-status"><div className="avatar-token"><span>{state.player.race.slice(0, 1)}</span></div><div className="avatar-copy"><small>REINCARNATED · {state.player.race.toUpperCase()}</small><strong>{state.player.role} <span>LV. {state.player.level}</span></strong></div><div className="stamina-bar"><i style={{ width: `${state.stamina}%` }} /></div><span className="stamina-label">{Math.floor(state.stamina)} STA</span></div>
        <div className="skill-actions">
          {availableSkills.map((skill) => {
            const cooldown = state.skillCooldowns[skill.id] ?? 0;
            return <button key={skill.id} className="skill-action" disabled={cooldown > 0 || state.stamina < 15} onClick={() => state.encounter?.result === "active" ? fightSkill(skill.id) : castSkill(skill.id)} title={`${skill.name}: ${skill.description}`}>
              <span className="skill-key">{skill.key}</span><span className="skill-icon" style={{ "--skill-color": skill.color } as CSSProperties}><Sparkles size={16} /></span><span className="skill-copy"><strong>{skill.name} · M{state.skillMastery[skill.id] ?? 1}</strong><small>{cooldown > 0 ? `${Math.ceil(cooldown)}s cooldown` : state.encounter?.result === "active" ? "Use against the current foe" : skill.description}</small></span>{cooldown > 0 && <span className="cooldown-badge">{Math.ceil(cooldown)}</span>}
            </button>;
          })}
        </div>
        <div className="event-strip"><span className="event-spark"><Sparkles size={15} /></span><div><small>WORLD VOICE</small><strong>{state.lastEvent}</strong></div></div>
        <div className="save-indicator"><span className="live-dot" />{saveError ? <span className="save-error">Save issue</span> : "LOCAL SAVE"}</div>
      </footer>

      {showSkills && <div className="skill-library-popover">
        <div className="popover-title"><BookOpen size={16} /> Skill book <button className="icon-button" onClick={() => setShowSkills(false)} aria-label="Close skill book"><X size={15} /></button></div>
        <div className="skill-passive-line"><span>RACE PASSIVE · RANK {state.player.passiveRank}</span><strong>{state.player.passive}</strong><small>{state.player.race} · fixed to your current race and grows at evolution milestones</small></div>
        <div className="skill-book-row"><span className="skill-book-symbol"><Sparkles size={15} /></span><div><strong>Forest Sense</strong><small>Extra skill · Mastery {state.skillMastery["forest-sense"] ?? 1}/5 · Forest perception</small></div><button className="tiny-action" onClick={() => state.encounter?.result === "active" ? fightSkill("forest-sense") : castSkill("forest-sense")}>Use</button></div>
        <div className="skill-book-row"><span className="skill-book-symbol violet"><Sparkles size={15} /></span><div><strong>Spark Bolt</strong><small>Common skill · Mastery {state.skillMastery["spark-bolt"] ?? 1}/5 · Minor magic attack</small></div><button className="tiny-action" onClick={() => state.encounter?.result === "active" ? fightSkill("spark-bolt") : castSkill("spark-bolt")}>Use</button></div>
        {state.player.uniqueSkills.map((skill) => <div className="skill-book-row" key={skill}><span className="skill-book-symbol violet"><Sparkles size={15} /></span><div><strong>{skill}</strong><small>Unique skill · Rare awakening at birth · Mastery {state.skillMastery["unusual-adaptation"] ?? 1}/5</small></div><button className="tiny-action" onClick={() => state.encounter?.result === "active" ? fightSkill("unusual-adaptation") : castSkill("unusual-adaptation")}>Use</button></div>)}
        <div className="skill-passive-line"><span>ULTIMATE SKILLS</span><strong>{state.player.ultimateSkills.length} / {state.player.maxUltimateSkills}</strong><small>No Ultimate Skill is granted at birth.</small></div>
      </div>}

      {seedPickerOpen && <NewWorldModal onClose={() => setSeedPickerOpen(false)} onStart={handleSeedSelected} />}
      {rebirthSeed && <RebirthFlow seedId={rebirthSeed} replacing onCancel={() => setRebirthSeed(null)} onFinish={(thoughts) => handleStartWorld(rebirthSeed, thoughts)} />}
      {showEncounter && state.encounter && <EncounterPanel state={state} onClose={() => setShowEncounter(false)} />}
      {(showCampaign || campaignNeedsDecision) && <CampaignPanel state={state} onClose={() => setShowCampaign(false)} onJoin={() => { if (!state.encounter || state.encounter.result !== "active") beginEncounter(); setShowEncounter(true); }} />}
      {state.pendingDecision && <MerchantDecisionCard state={state} />}
      {state.offlineReport && !state.pendingDecision && <OfflineReportCard report={state.offlineReport} />}
      {showSaveManager && <SaveManager state={state} onClose={() => setShowSaveManager(false)} />}
    </main>
  );
}

export default App;
