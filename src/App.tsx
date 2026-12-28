import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowUpRight, Compass, Crosshair, Info, Map as MapIcon, MapPin, MousePointer2, Search, Trees, X, ZoomIn, ZoomOut } from "lucide-react";
import type { SceneSelection, TravelTarget } from "./components/WorldScene";
import AimReticle from "./components/AimReticle";
import WorldFallback from "./components/WorldFallback";
import { MAP_HEIGHT, MAP_WIDTH, WORLD_PLACES, mapToWorld, worldToMap, type WorldPlace } from "./worldData";
import "./App.css";

const WorldScene = lazy(() => import("./components/WorldScene").then((module) => ({ default: module.WorldScene })));

interface AtlasView {
  x: number;
  y: number;
  width: number;
  height: number;
}

const FULL_VIEW: AtlasView = { x: 0, y: 0, width: MAP_WIDTH, height: MAP_HEIGHT };

function canCreateWebGLContext() {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function getSectionLabel(x: number, z: number) {
  if (x > -8 && x < 31 && z > -21 && z < 21) return "Great Jura Forest";
  if (x < -27) return "Western Continent";
  if (x > 34 && z > 15) return "Eastern highlands";
  if (z > 27) return "Northern reaches";
  if (z < -20) return "Southern lands";
  return "Jura region";
}

function AtlasMap({ onChoose, onClose, playerPosition, selectedMapId }: { onChoose: (selection: SceneSelection, travel: boolean) => void; onClose: () => void; playerPosition: { x: number; z: number }; selectedMapId: string | null }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState(FULL_VIEW);
  const drag = useRef<{ x: number; y: number; view: AtlasView; moved: boolean; markerId: string | null } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const visiblePlaces = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return WORLD_PLACES;
    return WORLD_PLACES.filter((place) => `${place.name} ${place.region} ${place.kind}`.toLowerCase().includes(normalized));
  }, [query]);

  const zoom = (factor: number, centerX = view.x + view.width / 2, centerY = view.y + view.height / 2) => {
    setView((current) => {
      const width = Math.max(390, Math.min(MAP_WIDTH, current.width * factor));
      const height = width * MAP_HEIGHT / MAP_WIDTH;
      const ratioX = (centerX - current.x) / current.width;
      const ratioY = (centerY - current.y) / current.height;
      return {
        x: Math.max(0, Math.min(MAP_WIDTH - width, centerX - ratioX * width)),
        y: Math.max(0, Math.min(MAP_HEIGHT - height, centerY - ratioY * height)),
        width,
        height,
      };
    });
  };

  const pointerToMap = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = event.currentTarget.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const matrix = event.currentTarget.getScreenCTM();
    if (matrix) {
      const local = point.matrixTransform(matrix.inverse());
      return { x: local.x, y: local.y };
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: view.x + ((event.clientX - bounds.left) / bounds.width) * view.width,
      y: view.y + ((event.clientY - bounds.top) / bounds.height) * view.height,
    };
  };

  const beginDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const markerId = (event.target as Element).closest<SVGGElement>("[data-map-marker]")?.dataset.placeId ?? null;
    drag.current = { x: event.clientX, y: event.clientY, view, moved: false, markerId };
  };
  const moveDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    const start = drag.current;
    if (!start) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) start.moved = true;
    if (start.moved) {
      setView({
        ...start.view,
        x: Math.max(0, Math.min(MAP_WIDTH - start.view.width, start.view.x - dx / bounds.width * start.view.width)),
        y: Math.max(0, Math.min(MAP_HEIGHT - start.view.height, start.view.y - dy / bounds.height * start.view.height)),
      });
    }
  };
  const finishDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    const start = drag.current;
    drag.current = null;
    if (!start || start.moved) return;
    if (start.markerId) {
      const place = WORLD_PLACES.find((candidate) => candidate.id === start.markerId);
      if (place) choosePlace(place);
      return;
    }
    const point = pointerToMap(event);
    const world = mapToWorld(point.x, point.y);
    const name = getSectionLabel(world.x, world.z);
    onChoose({
      kind: "terrain",
      id: `atlas-${Math.round(point.x)}-${Math.round(point.y)}`,
      name: `${name} clearing`,
      region: name,
      blurb: "A point selected from the atlas. The scene places you at this map coordinate so you can explore the terrain on foot.",
      x: world.x,
      z: world.z,
      facts: ["Open terrain", `Atlas coordinate ${Math.round(point.x)}, ${Math.round(point.y)}`, "Selected directly from the map"],
    }, true);
  };

  const choosePlace = (place: WorldPlace) => {
    onChoose({
      kind: "place", id: place.id, name: place.name, region: place.region, blurb: place.blurb, x: place.x, z: place.z,
      facts: [place.kind === "capital" ? "Capital" : place.kind === "settlement" ? "Settlement" : "Landmark", place.region, "Reference-map marker"],
    }, true);
  };

  const marker = worldToMap(playerPosition.x, playerPosition.z);
  return <div className="atlas-backdrop" role="dialog" aria-modal="true" aria-labelledby="atlas-title">
    <div className="atlas-shell">
      <header className="atlas-header">
        <div><span className="eyebrow">REGIONAL ATLAS · 3D WORLD</span><h2 id="atlas-title">Choose where to explore</h2></div>
        <button className="icon-button" aria-label="Close atlas" onClick={onClose}><X size={19} /></button>
      </header>
      <div className="atlas-layout">
        <section className="atlas-viewport" aria-label="Interactive map. Click any area to spawn there, or drag to pan.">
          <svg
            ref={svgRef}
            className="atlas-svg"
            viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
            preserveAspectRatio="xMidYMid meet"
            onPointerDown={beginDrag}
            onPointerMove={moveDrag}
            onPointerUp={finishDrag}
            onWheel={(event) => {
              event.preventDefault();
              const bounds = event.currentTarget.getBoundingClientRect();
              const px = view.x + ((event.clientX - bounds.left) / bounds.width) * view.width;
              const py = view.y + ((event.clientY - bounds.top) / bounds.height) * view.height;
              zoom(event.deltaY < 0 ? 0.84 : 1.19, px, py);
            }}
          >
            <defs>
              <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#173e4a" /><stop offset="1" stopColor="#245b63" /></linearGradient>
              <linearGradient id="land" x1="0" y1="0" x2="0.85" y2="1"><stop stopColor="#a3b47a" /><stop offset="1" stopColor="#67845e" /></linearGradient>
              <pattern id="atlas-grid" width="130" height="130" patternUnits="userSpaceOnUse"><path d="M 130 0 L 0 0 0 130" fill="none" stroke="#b8d0be" strokeOpacity=".12" strokeWidth="3" /></pattern>
              <filter id="soft-shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="14" stdDeviation="15" floodColor="#10292a" floodOpacity=".24" /></filter>
            </defs>
            <rect data-map-click x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#sea)" />
            <path data-map-click d="M 295 864 C 354 722 475 659 610 682 C 684 541 824 505 972 555 C 1090 464 1214 479 1353 554 C 1480 476 1585 497 1656 585 C 1775 530 1875 580 1941 653 C 2072 602 2209 645 2290 729 C 2397 751 2477 840 2445 938 C 2502 1051 2399 1131 2321 1166 C 2339 1282 2228 1371 2111 1388 C 2000 1490 1842 1457 1738 1536 C 1644 1650 1498 1672 1360 1597 C 1218 1749 1044 1740 930 1655 C 800 1748 628 1674 589 1538 C 454 1496 406 1342 467 1220 C 350 1131 275 1011 295 864 Z" fill="url(#land)" stroke="#d0caa3" strokeWidth="18" filter="url(#soft-shadow)" />
            <path data-map-click d="M 1026 180 C 1180 122 1410 150 1553 245 C 1662 308 1744 403 1704 498 C 1597 532 1497 490 1390 515 C 1240 535 1125 453 1042 367 C 977 304 963 238 1026 180 Z" fill="#bbd0cb" stroke="#e3dfc6" strokeWidth="12" />
            <path data-map-click d="M 260 730 C 360 637 462 645 535 728 C 591 825 546 908 563 1001 C 578 1118 484 1221 349 1174 C 270 1081 234 871 260 730 Z" fill="#967e59" stroke="#d0caa3" strokeWidth="10" opacity=".82" />
            <path data-map-click d="M 459 1396 C 559 1292 748 1313 881 1399 C 970 1481 979 1620 884 1698 C 749 1753 571 1702 488 1614 C 419 1541 405 1454 459 1396 Z" fill="#c4a260" stroke="#d7cca3" strokeWidth="11" />
            <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#atlas-grid)" pointerEvents="none" />
            <path d={`M ${marker.x - 30} ${marker.y} L ${marker.x + 30} ${marker.y} M ${marker.x} ${marker.y - 30} L ${marker.x} ${marker.y + 30}`} stroke="#94e4e6" strokeWidth="9" opacity=".9" pointerEvents="none" />
            <circle cx={marker.x} cy={marker.y} r="24" fill="#2bd0d1" fillOpacity=".2" stroke="#c4ffff" strokeWidth="9" pointerEvents="none" />
            {WORLD_PLACES.map((place) => {
              const mapPoint = worldToMap(place.x, place.z);
              const mapX = mapPoint.x;
              const mapY = mapPoint.y;
              const isSelected = place.id === selectedMapId;
              return <g key={place.id}>
                <g data-map-marker="true" data-place-id={place.id} className={`atlas-marker atlas-marker-${place.kind} ${isSelected ? "atlas-marker-selected" : ""}`} role="button" tabIndex={0} aria-label={`${place.name}, ${place.kind}, ${place.region}. Select and spawn here.`} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choosePlace(place); } }}>
                  <circle className="marker-halo" cx={mapX} cy={mapY} r={isSelected ? 49 : 37} />
                  <circle className="marker-core" cx={mapX} cy={mapY} r={place.kind === "capital" ? 26 : 20} />
                </g>
                {(place.id === "rimuru-city" || place.id === "lake-siss" || place.id === "sealed-cave" || isSelected) && <text className="marker-label" x={mapX + 34} y={mapY - 31} pointerEvents="none">{place.name}</text>}
              </g>;
            })}
          </svg>
          <div className="atlas-map-tools">
            <button className="map-tool" aria-label="Zoom in" onClick={() => zoom(0.78)}><ZoomIn size={17} /></button>
            <button className="map-tool" aria-label="Zoom out" onClick={() => zoom(1.28)}><ZoomOut size={17} /></button>
            <button className="map-tool" aria-label="Reset map view" onClick={() => setView(FULL_VIEW)}><Crosshair size={16} /></button>
          </div>
          <div className="atlas-legend"><span><i className="legend-capital" />Capital</span><span><i className="legend-settlement" />Settlement</span><span><i className="legend-landmark" />Landmark</span><small>Click open map to spawn anywhere · drag to pan · wheel to zoom</small></div>
          <span className="map-coordinate-caption">Marker positions follow the community reference atlas</span>
        </section>
        <aside className="atlas-list">
          <label className="atlas-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a place or region" aria-label="Search map locations" /></label>
          <div className="atlas-place-list">
            {visiblePlaces.map((place) => <button key={place.id} className="atlas-place-row" onClick={() => choosePlace(place)}>
              <span className={`atlas-place-symbol atlas-symbol-${place.kind}`}><MapPin size={15} /></span>
              <span><strong>{place.name}</strong><small>{place.region}</small></span>
              <ArrowUpRight size={15} className="row-arrow" />
            </button>)}
            {visiblePlaces.length === 0 && <p className="empty-search">No locations match that search.</p>}
          </div>
          <div className="atlas-note"><Info size={15} /><span>Known map anchors keep their source positions. Coastline and terrain detail are a 3D interpretation.</span></div>
        </aside>
      </div>
    </div>
  </div>;
}

function App() {
  const [selection, setSelection] = useState<SceneSelection | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [target, setTarget] = useState<TravelTarget | null>(null);
  const [position, setPosition] = useState(() => mapToWorld(1670, 1120));
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [is3D, setIs3D] = useState(false);
  const [webglAvailable] = useState(canCreateWebGLContext);
  const [mouseLocked, setMouseLocked] = useState(false);
  const [hasEnteredWorld, setHasEnteredWorld] = useState(false);
  const [reticlePressed, setReticlePressed] = useState(false);
  const token = useRef(0);

  const setPlayerPosition = useCallback((x: number, z: number) => {
    setPosition((current) => Math.abs(current.x - x) + Math.abs(current.z - z) > 0.25 ? { x, z } : current);
  }, []);
  const onSceneSelect = useCallback((next: SceneSelection) => setSelection(next), []);
  const onCanvasReady = useCallback((element: HTMLCanvasElement) => setCanvas(element), []);
  const onRendererMode = useCallback((active: boolean) => setIs3D(active), []);
  const enterWorld = useCallback(() => {
    setHasEnteredWorld(true);
    if (!canvas) return;
    try {
      const lockRequest = canvas.requestPointerLock();
      if (lockRequest && typeof lockRequest.catch === "function") void lockRequest.catch(() => {});
    } catch {
      // The game stays playable with WASD if the browser declines pointer lock.
    }
  }, [canvas]);
  const travelTo = useCallback((next: SceneSelection) => {
    setSelection(next);
    setTarget({ x: next.x, z: next.z, token: ++token.current });
    setPlayerPosition(next.x, next.z);
    setMapOpen(false);
  }, [setPlayerPosition]);
  const chooseMapSection = useCallback((next: SceneSelection, travel: boolean) => {
    setSelection(next);
    if (travel) {
      setTarget({ x: next.x, z: next.z, token: ++token.current });
      setPlayerPosition(next.x, next.z);
      setMapOpen(false);
    }
  }, [setPlayerPosition]);

  useEffect(() => {
    const handleLock = () => {
      const locked = Boolean(canvas && document.pointerLockElement === canvas);
      setMouseLocked(locked);
      if (!locked) setReticlePressed(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "m" && !(event.target instanceof HTMLInputElement)) setMapOpen((open) => !open);
      if (event.key === "Escape" && mapOpen) setMapOpen(false);
    };
    document.addEventListener("pointerlockchange", handleLock);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerlockchange", handleLock);
      window.removeEventListener("keydown", onKey);
    };
  }, [canvas, mapOpen]);
  useEffect(() => {
    if (mapOpen && canvas && document.pointerLockElement === canvas) document.exitPointerLock();
  }, [canvas, mapOpen]);
  useEffect(() => {
    if (!mouseLocked) return;
    const press = () => setReticlePressed(true);
    const release = () => setReticlePressed(false);
    window.addEventListener("mousedown", press);
    window.addEventListener("mouseup", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("mousedown", press);
      window.removeEventListener("mouseup", release);
      window.removeEventListener("blur", release);
    };
  }, [mouseLocked]);

  const currentTitle = selection?.name ?? "Rimuru City";
  const selectedMapId = selection?.kind === "place" ? selection.id : null;
  const currentLocationLabel = selection?.region ?? "Jura-Tempest Federation";
  const section = getSectionLabel(position.x, position.z);

  return <main className="explorer-app">
    <header className="topbar">
      <div className="brand-lockup"><span className="brand-mark"><Trees size={19} /></span><span><strong>TEMPEST</strong><small>WORLD EXPLORER</small></span></div>
      <div className="top-location"><span className="live-dot" /><span><small>EXPLORING</small><strong>{currentTitle}</strong></span><i /> <span className="region-name">{currentLocationLabel}</span></div>
      <div className="top-actions">
        <button className="top-button atlas-button" onClick={() => setMapOpen(true)}><MapIcon size={16} /> <span>Atlas</span><kbd>M</kbd></button>
        <button className={`top-button look-button ${mouseLocked ? "is-locked" : ""}`} onClick={() => mouseLocked ? document.exitPointerLock() : enterWorld()} disabled={!canvas || !is3D} title={!is3D ? "Mouse camera needs WebGL" : ""}>
          <MousePointer2 size={15} /><span>{mouseLocked ? "Release camera" : hasEnteredWorld ? "Lock camera" : "Enter world"}</span>
        </button>
      </div>
    </header>
    <section className="world-frame" aria-label="Three dimensional Tempest world">
      {webglAvailable ? <Suspense fallback={<div className="scene-loading"><span className="loading-ring" /><strong>Building the Jura landscape</strong><small>Preparing terrain, forest, river, and city</small></div>}>
        <WorldScene selectedId={selectedMapId} target={target} onSelect={onSceneSelect} onPosition={setPlayerPosition} onCanvasReady={onCanvasReady} onRendererMode={onRendererMode} controlsEnabled={!mapOpen && hasEnteredWorld} />
      </Suspense> : <WorldFallback onSelect={onSceneSelect} />}
      <div className="world-badge"><span className="badge-icon"><Compass size={16} /></span><div><small>CURRENT AREA</small><strong>{section}</strong></div></div>
      {is3D && hasEnteredWorld && <div className="explore-hint" aria-label="W A S D move, mouse orbit camera, scroll to zoom, arrow keys adjust the camera">
        <span className="keycap">W</span><span className="keycap">A</span><span className="keycap">S</span><span className="keycap">D</span><span className="hint-label">move</span>
        <b /> <span className="hint-label">Mouse: orbit</span>
        <b /> <span className="hint-label">↑↓: tilt</span>
        <b /> <span className="hint-label">Wheel: zoom</span>
      </div>}
      {is3D && !hasEnteredWorld && <div className="enter-world-overlay">
        <div className="enter-world-card">
          <span className="enter-world-eyebrow">JURA · TEMPEST</span>
          <h1>Step into the forest</h1>
          <p>Explore from behind your traveler. Your mouse will lock to the camera when you enter.</p>
          <button className="enter-world-button" onClick={enterWorld}><MousePointer2 size={17} /> Enter world</button>
          <small>Click to capture the camera · Esc releases it</small>
        </div>
      </div>}
      {mouseLocked && <AimReticle pressed={reticlePressed} />}
      <div className="mini-coordinates"><Crosshair size={13} /><span>{Math.round(position.x * 10) / 10}, {Math.round(position.z * 10) / 10}</span></div>
      <button className="open-atlas-fab" aria-label="Open regional atlas" onClick={() => setMapOpen(true)}><MapIcon size={18} /><span>OPEN ATLAS</span></button>

      {selection && <aside className="inspect-card" aria-live="polite">
        <button className="inspect-close" aria-label="Close information card" onClick={() => setSelection(null)}><X size={16} /></button>
        <div className="inspect-eyebrow"><span className={`inspect-dot inspect-${selection.kind}`} />{selection.kind === "place" ? "MAP LOCATION" : selection.kind === "building" ? "CITY BUILDING" : selection.kind === "npc" ? "CITY RESIDENT" : "LANDSCAPE"}</div>
        <h2>{selection.name}</h2>
        {selection.region && <p className="inspect-region">{selection.region}</p>}
        <p className="inspect-copy">{selection.blurb}</p>
        {selection.facts && <div className="inspect-facts">{selection.facts.map((fact) => <span key={fact}>{fact}</span>)}</div>}
        <button className="inspect-travel" onClick={() => travelTo(selection)}><Crosshair size={15} /> {is3D ? "Focus here in 3D" : "Set as current map location"}</button>
      </aside>}
      {mouseLocked && <div className="locked-toast">Camera locked <span>Esc to release</span></div>}
    </section>
    <footer className="bottom-bar">
      <span className="footer-brand">JURA · TEMPEST</span>
      <span className="footer-separator" />
      <span className="footer-copy">{is3D ? "A walkable, source-informed 3D reconstruction of the Tempest region." : "Interactive atlas and illustrated fallback; 3D requires browser WebGL."}</span>
      <span className="footer-spacer" />
      <span className="footer-tip"><MapPin size={14} /> {is3D ? "Select a glowing marker or use the atlas to travel" : "Use the atlas to choose a map position"}</span>
    </footer>
    {mapOpen && <AtlasMap onChoose={chooseMapSection} onClose={() => setMapOpen(false)} playerPosition={position} selectedMapId={selectedMapId} />}
  </main>;
}

export default App;
