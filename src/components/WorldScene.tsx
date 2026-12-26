import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { MapControls as ThreeMapControls } from "three/examples/jsm/controls/MapControls.js";
import type { ColonyBuilding, ColonyNpc, EntityRef, ViewMode } from "../domain/game";
import { LANDMASSES, terrainProps, toWorldPoint, WORLD_PLACES, type SeedId, type WorldPlace } from "../domain/world";

interface WorldSceneProps {
  seedId: SeedId;
  viewMode: ViewMode;
  discoveredPlaceIds: string[];
  selected: EntityRef | null;
  currentLocationId: string;
  waypointId: string | null;
  buildings: ColonyBuilding[];
  npcs: ColonyNpc[];
  onSelect: (selection: EntityRef | null) => void;
}

function LandmassMesh({ points, tint }: { points: Array<[number, number]>; tint: string }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    points.forEach(([mapX, mapY], index) => {
      const [x, z] = toWorldPoint([mapX, mapY]);
      if (index === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();
    const result = new THREE.ExtrudeGeometry(shape, { depth: 0.38, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.06, bevelThickness: 0.08 });
    result.rotateX(-Math.PI / 2);
    result.computeVertexNormals();
    return result;
  }, [points]);

  return (
    <mesh geometry={geometry} position={[0, 0, 0]} receiveShadow>
      <meshStandardMaterial attach="material-0" color={tint} roughness={0.94} flatShading />
      <meshStandardMaterial attach="material-1" color="#456d48" roughness={1} flatShading />
    </mesh>
  );
}

function Tree({ x, z, scale, tone }: { x: number; z: number; scale: number; tone: string }) {
  return (
    <group position={[x, 0.42, z]} scale={scale}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.11, 0.5, 5]} />
        <meshStandardMaterial color="#76533d" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <coneGeometry args={[0.48, 1, 5]} />
        <meshStandardMaterial color={tone} roughness={1} flatShading />
      </mesh>
      <mesh position={[0.12, 1.02, -0.04]} castShadow>
        <coneGeometry args={[0.3, 0.68, 5]} />
        <meshStandardMaterial color={tone === "#468457" ? "#6fa75e" : "#3e7b54"} roughness={1} flatShading />
      </mesh>
    </group>
  );
}

function Mountains() {
  const peaks = [
    [-5.5, 2.2, 1.4], [-4.4, 2.8, 1.9], [-3.4, 2.3, 1.2], [-2.5, 2.9, 2.1], [-1.1, 2.6, 1.4],
    [0, 2.8, 2], [1.2, 2.4, 1.25], [2.1, 2.6, 1.8], [3.3, 2.3, 1.15], [4.4, 2.6, 1.7],
  ] as const;
  return (
    <group>
      {peaks.map(([x, z, height], index) => (
        <mesh key={index} position={[x, 0.48 + height / 2, z]} castShadow>
          <coneGeometry args={[height * 0.62, height, 5 + index % 3]} />
          <meshStandardMaterial color={index % 3 === 0 ? "#899386" : "#79836f"} flatShading roughness={1} />
        </mesh>
      ))}
      {peaks.filter((_, index) => index % 2 === 0).map(([x, z, height], index) => (
        <mesh key={`snow-${index}`} position={[x, 0.49 + height * 0.78, z]} castShadow>
          <coneGeometry args={[height * 0.24, height * 0.4, 5]} />
          <meshStandardMaterial color="#e7e8d9" flatShading roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function MapMarker({
  place,
  known,
  isSelected,
  isCurrent,
  isWaypoint,
  onSelect,
}: {
  place: WorldPlace;
  known: boolean;
  isSelected: boolean;
  isCurrent: boolean;
  isWaypoint: boolean;
  onSelect: () => void;
}) {
  return (
    <group position={[place.x, 0.5, place.z]} onClick={(event) => { event.stopPropagation(); onSelect(); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "default"; }}>
      {!known && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.82, 24]} />
        <meshBasicMaterial color="#82908a" transparent opacity={0.56} depthWrite={false} />
      </mesh>}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <ringGeometry args={[isSelected ? 0.45 : 0.32, isSelected ? 0.58 : 0.4, 28]} />
        <meshBasicMaterial color={isWaypoint ? "#f3c56c" : isSelected ? "#e7cf93" : known ? place.color : "#aab2ae"} transparent opacity={isSelected || isWaypoint ? 0.95 : 0.72} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow>
        {place.kind === "settlement" && known ? <dodecahedronGeometry args={[0.28, 0]} /> : <sphereGeometry args={[known ? 0.19 : 0.14, 8, 6]} />}
        <meshStandardMaterial color={known ? place.color : "#aeb7b2"} emissive={isWaypoint ? "#c58b35" : "#000000"} emissiveIntensity={isWaypoint ? 0.4 : 0} roughness={0.82} flatShading />
      </mesh>
      {isCurrent && <mesh position={[0, 0.65, 0]}>
        <coneGeometry args={[0.16, 0.36, 5]} />
        <meshStandardMaterial color="#f2e8d4" emissive="#d4ad63" emissiveIntensity={0.25} flatShading />
      </mesh>}
      {isWaypoint && <mesh position={[0, 0.9, 0]}>
        <coneGeometry args={[0.12, 0.32, 5]} />
        <meshStandardMaterial color="#f1bd57" emissive="#b37923" emissiveIntensity={0.3} flatShading />
      </mesh>}
      {(known || isSelected) && <LabelSprite label={known ? place.name : "Unknown"} position={[0, 0.92, 0]} selected={isSelected} />}
    </group>
  );
}

function LabelSprite({ label, position, selected = false }: { label: string; position: [number, number, number]; selected?: boolean }) {
  const spriteData = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;
    const context = canvas.getContext("2d");
    if (context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = selected ? "rgba(242, 217, 144, .97)" : "rgba(244, 239, 219, .94)";
      context.strokeStyle = selected ? "rgba(132, 93, 38, .82)" : "rgba(46, 61, 46, .42)";
      context.lineWidth = 3;
      context.beginPath();
      context.roundRect(10, 11, 492, 74, 13);
      context.fill();
      context.stroke();
      context.font = "700 30px Arial, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#294233";
      context.fillText(label, 256, 48, 460);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, sizeAttenuation: true });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(Math.min(4.2, Math.max(2.05, label.length * 0.12)), 0.56, 1);
    return { sprite, texture, material };
  }, [label, selected]);

  useEffect(() => () => {
    spriteData.texture.dispose();
    spriteData.material.dispose();
  }, [spriteData]);

  return <primitive object={spriteData.sprite} position={position} />;
}

function WorldMap({ props }: { props: WorldSceneProps }) {
  const trees = useMemo(() => terrainProps(props.seedId), [props.seedId]);
  return (
    <group onPointerMissed={(event) => { if (event.type === "click") props.onSelect(null); }}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]} receiveShadow>
        <planeGeometry args={[34, 22, 1, 1]} />
        <meshStandardMaterial color="#54b9c5" roughness={0.48} metalness={0.04} />
      </mesh>
      {LANDMASSES.map((land) => <LandmassMesh key={land.id} points={land.points} tint={land.tint} />)}
      <Mountains />
      {trees.map((tree) => <Tree key={tree.id} {...tree} />)}
      {WORLD_PLACES.map((place) => (
        <MapMarker
          key={place.id}
          place={place}
          known={props.discoveredPlaceIds.includes(place.id)}
          isSelected={props.selected?.kind === "place" && props.selected.id === place.id}
          isCurrent={props.currentLocationId === place.id}
          isWaypoint={props.waypointId === place.id}
          onSelect={() => props.onSelect({ kind: "place", id: place.id })}
        />
      ))}
      {props.waypointId && (() => {
        const destination = WORLD_PLACES.find((place) => place.id === props.waypointId);
        const current = WORLD_PLACES.find((place) => place.id === props.currentLocationId);
        if (!destination || !current) return null;
        const points = [new THREE.Vector3(current.x, 0.68, current.z), new THREE.Vector3(destination.x, 0.68, destination.z)];
        const curve = new THREE.QuadraticBezierCurve3(points[0], new THREE.Vector3((current.x + destination.x) / 2, 0.86, (current.z + destination.z) / 2), points[1]);
        return <mesh position={[0, 0, 0]}>
          <tubeGeometry args={[curve, 32, 0.035, 5, false]} />
          <meshBasicMaterial color="#f4ca72" transparent opacity={0.86} />
        </mesh>;
      })()}
    </group>
  );
}

function BuildingModel({ building, onSelect, selected }: { building: ColonyBuilding; onSelect: () => void; selected: boolean }) {
  const [hovered, setHovered] = useState(false);
  const tone = building.type === "Gathering" ? "#82a968" : building.type === "Production" ? "#bc8a58" : "#d1a465";
  return (
    <group position={[building.x, 0.2, building.z]} onClick={(event) => { event.stopPropagation(); onSelect(); }} onPointerOver={() => { setHovered(true); document.body.style.cursor = "pointer"; }} onPointerOut={() => { setHovered(false); document.body.style.cursor = "default"; }}>
      <mesh position={[0, 0.26, 0]} castShadow>
        <boxGeometry args={[1.32, 0.62, 1.12]} />
        <meshStandardMaterial color={tone} roughness={0.92} flatShading />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow>
        <coneGeometry args={[0.95, 0.65, 4]} />
        <meshStandardMaterial color="#8b5f49" roughness={1} flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[selected ? 0.72 : 0.58, selected ? 0.83 : 0.67, 28]} />
        <meshBasicMaterial color={selected ? "#e9bd67" : "#667a5b"} transparent opacity={0.88} />
      </mesh>
      {(selected || hovered) && <LabelSprite label={building.name} position={[0, 1.18, 0]} selected={selected} />}
    </group>
  );
}

function PersonModel({ npc, onSelect, selected }: { npc: ColonyNpc; onSelect: () => void; selected: boolean }) {
  const [hovered, setHovered] = useState(false);
  return (
    <group position={[npc.x, 0.25, npc.z]} onClick={(event) => { event.stopPropagation(); onSelect(); }} onPointerOver={() => { setHovered(true); document.body.style.cursor = "pointer"; }} onPointerOut={() => { setHovered(false); document.body.style.cursor = "default"; }}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.45, 3, 6]} />
        <meshStandardMaterial color={npc.portraitTone} roughness={0.84} flatShading />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow>
        <sphereGeometry args={[0.18, 8, 6]} />
        <meshStandardMaterial color={npc.race === "Goblin" ? "#91a978" : "#e1bd9b"} roughness={0.86} flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[selected ? 0.4 : 0.31, selected ? 0.49 : 0.38, 20]} />
        <meshBasicMaterial color={selected ? "#e9bd67" : "#e8e4d8"} transparent opacity={0.9} />
      </mesh>
      {(selected || hovered) && <LabelSprite label={npc.name} position={[0, 1.2, 0]} selected={selected} />}
    </group>
  );
}

function SettlementScene({ props }: { props: WorldSceneProps }) {
  return (
    <group onPointerMissed={(event) => { if (event.type === "click") props.onSelect(null); }}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[15, 11]} />
        <meshStandardMaterial color="#76a75f" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[4.5, 4.68, 48]} />
        <meshStandardMaterial color="#d3b36c" roughness={0.9} />
      </mesh>
      {[-5.4, 5.4].map((x, index) => <mesh key={index} position={[x, 0.65, index % 2 ? -1.2 : 1.2]} castShadow>
        <coneGeometry args={[1, 1.3, 5]} />
        <meshStandardMaterial color="#597b55" roughness={1} flatShading />
      </mesh>)}
      {props.buildings.map((building) => (
        <BuildingModel key={building.id} building={building} selected={props.selected?.kind === "building" && props.selected.id === building.id} onSelect={() => props.onSelect({ kind: "building", id: building.id })} />
      ))}
      {props.npcs.map((npc) => (
        <PersonModel key={npc.id} npc={npc} selected={props.selected?.kind === "npc" && props.selected.id === npc.id} onSelect={() => props.onSelect({ kind: "npc", id: npc.id })} />
      ))}
      <LabelSprite label="JURA · TEMPEST" position={[-0.15, 0.08, -4.3]} selected />
    </group>
  );
}

function CameraController({ viewMode }: { viewMode: ViewMode }) {
  const { camera, gl, invalidate } = useThree();
  const controls = useRef<ThreeMapControls | null>(null);

  useEffect(() => {
    const mapControls = new ThreeMapControls(camera, gl.domElement);
    mapControls.enableRotate = false;
    mapControls.enablePan = true;
    mapControls.enableZoom = true;
    mapControls.enableDamping = true;
    mapControls.dampingFactor = 0.075;
    mapControls.screenSpacePanning = true;
    mapControls.minZoom = viewMode === "world" ? 14 : 30;
    mapControls.maxZoom = viewMode === "world" ? 42 : 68;
    mapControls.target.set(0, 0, 0);
    const onChange = () => invalidate();
    mapControls.addEventListener("change", onChange);
    mapControls.update();
    controls.current = mapControls;
    return () => {
      mapControls.removeEventListener("change", onChange);
      mapControls.dispose();
      controls.current = null;
    };
  }, [camera, gl, invalidate, viewMode]);

  useFrame(() => controls.current?.update());
  return null;
}

function WorldSceneView(props: WorldSceneProps) {
  const [webglAvailable] = useState(() => canCreateWebGLContext());
  return (
    <div className="world-canvas" aria-label={props.viewMode === "world" ? "Interactive world map" : "Interactive Tempest settlement"}>
      {webglAvailable ? <WorldSceneBoundary key={props.viewMode} fallback={<FallbackScene props={props} />}>
          <Canvas
            frameloop="demand"
            orthographic
            camera={{ position: [0, 17, 14], zoom: props.viewMode === "world" ? 26 : 56, near: 0.1, far: 100 }}
            dpr={[1, 1.25]}
            gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
            onCreated={({ gl }) => { gl.setClearColor("#63bdc2"); }}
          >
            <color attach="background" args={[props.viewMode === "world" ? "#68c0c0" : "#b7d9b4"]} />
            <ambientLight intensity={1.7} />
            <directionalLight position={[-7, 14, 8]} intensity={2.2} color="#fff0d2" />
            <hemisphereLight color="#e7f4e9" groundColor="#4d654b" intensity={0.8} />
            {props.viewMode === "world" ? <WorldMap props={props} /> : <SettlementScene props={props} />}
            <CameraController viewMode={props.viewMode} />
          </Canvas>
        </WorldSceneBoundary> : <FallbackScene props={props} />}
      <div className="map-instructions" aria-hidden="true"><span>DRAG TO MOVE</span><i /> <span>SCROLL TO ZOOM</span><i /> <span>SELECT A MARKER</span></div>
    </div>
  );
}

export const WorldScene = memo(WorldSceneView);

function canCreateWebGLContext() {
  try {
    const probe = document.createElement("canvas");
    const context = probe.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ?? probe.getContext("webgl", { failIfMajorPerformanceCaveat: true });
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

class WorldSceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.warn("3D map unavailable; using the interactive map fallback.", error.message);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function FallbackScene({ props }: { props: WorldSceneProps }) {
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 });
  const drag = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null);
  const trees = useMemo(() => terrainProps(props.seedId), [props.seedId]);
  const toScreen = (x: number, y: number) => ({ x: 500 + x * 900, y: 310 + y * 620 });
  const activate = (event: React.KeyboardEvent<SVGGElement>, callback: () => void) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      callback();
    }
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: viewport.x, originY: viewport.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setViewport((current) => ({
      ...current,
      x: drag.current!.originX + ((event.clientX - drag.current!.startX) / rect.width) * 1000,
      y: drag.current!.originY + ((event.clientY - drag.current!.startY) / rect.height) * 620,
    }));
  };

  const onWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    setViewport((current) => ({ ...current, zoom: Math.max(0.82, Math.min(2.25, current.zoom * (event.deltaY < 0 ? 1.1 : 0.91))) }));
  };

  if (props.viewMode === "settlement") {
    return (
      <div className="scene-fallback settlement-fallback" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onWheel={onWheel}>
        <svg viewBox="0 0 1000 620" role="group" aria-label="Settlement map. Select a resident or building to inspect it.">
          <defs><linearGradient id="settlement-ground" x2="0" y2="1"><stop stopColor="#b8d8b0" /><stop offset="1" stopColor="#73a865" /></linearGradient></defs>
          <rect width="1000" height="620" fill="url(#settlement-ground)" />
          <g transform={`translate(${viewport.x} ${viewport.y}) translate(500 310) scale(${viewport.zoom}) translate(-500 -310)`}>
            <path d="M155 350 Q230 145 475 162 Q738 168 845 340 Q754 480 485 494 Q249 486 155 350Z" fill="#579064" opacity=".38" />
            <path d="M180 332 Q243 156 476 175 Q718 179 821 334 Q741 462 492 476 Q267 469 180 332Z" fill="#91bd73" stroke="#527a51" strokeWidth="9" />
            <path d="M218 323 Q280 204 477 213 Q681 215 784 328 Q710 418 494 427 Q304 425 218 323Z" fill="#d4bb80" stroke="#eadba4" strokeWidth="5" />
            <path d="M253 321 Q312 238 487 242 Q660 245 744 324 Q670 387 497 389 Q337 389 253 321Z" fill="#88b76c" stroke="#668e58" strokeWidth="3" />
            {[0, 1, 2, 3].map((index) => <g key={`tree-${index}`} transform={`translate(${280 + index * 135} ${192 + (index % 2) * 20})`}><path d="M-19 21 0 -20 19 21Z" fill="#39784e" /><path d="M-14 5 0 -27 14 5Z" fill="#76a65f" /><rect x="-3" y="19" width="6" height="12" fill="#77563b" /></g>)}
            {props.buildings.map((building) => {
              const point = toScreen(building.x / 25, -building.z / 20);
              const selected = props.selected?.kind === "building" && props.selected.id === building.id;
              return <g key={building.id} className="fallback-selectable" role="button" tabIndex={0} aria-label={`${building.name}, ${building.type}, level ${building.level}, ${building.workers} workers, ${building.condition}% condition`} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); props.onSelect({ kind: "building", id: building.id }); }} onKeyDown={(event) => activate(event, () => props.onSelect({ kind: "building", id: building.id }))}>
                <ellipse cx={point.x} cy={point.y + 34} rx="48" ry="14" fill={selected ? "#f2cb72" : "#658551"} opacity=".75" />
                <rect x={point.x - 37} y={point.y - 34} width="74" height="62" rx="4" fill={building.type === "Gathering" ? "#9a704b" : "#c18b57"} stroke={selected ? "#f4d178" : "#654f3c"} strokeWidth={selected ? 5 : 3} />
                <path d={`M${point.x - 46} ${point.y - 33} L${point.x} ${point.y - 67} L${point.x + 46} ${point.y - 33}Z`} fill="#855643" stroke="#634638" strokeWidth="3" />
                <rect x={point.x - 8} y={point.y - 6} width="16" height="34" fill="#e4c789" />
                <text x={point.x} y={point.y + 52} textAnchor="middle" className={`fallback-label fallback-dynamic-label ${selected ? "fallback-label-visible" : ""}`}>{building.name}</text>
              </g>;
            })}
            {props.npcs.map((npc) => {
              const point = toScreen(npc.x / 25, -npc.z / 20);
              const selected = props.selected?.kind === "npc" && props.selected.id === npc.id;
              return <g key={npc.id} className="fallback-selectable" role="button" tabIndex={0} aria-label={`${npc.name}, ${npc.race}, ${npc.role}, trust ${npc.trust}`} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); props.onSelect({ kind: "npc", id: npc.id }); }} onKeyDown={(event) => activate(event, () => props.onSelect({ kind: "npc", id: npc.id }))}>
                <circle cx={point.x} cy={point.y + 26} r={selected ? 28 : 22} fill={selected ? "#f2cb72" : "#e9eadb"} opacity=".72" />
                <circle cx={point.x} cy={point.y} r="16" fill={npc.portraitTone} stroke="#f1ead7" strokeWidth="4" />
                <circle cx={point.x} cy={point.y - 21} r="10" fill={npc.race === "Goblin" ? "#93ac79" : "#e4c5a6"} stroke="#f1ead7" strokeWidth="3" />
                <text x={point.x} y={point.y + 49} textAnchor="middle" className={`fallback-label fallback-dynamic-label ${selected ? "fallback-label-visible" : ""}`}>{npc.name}</text>
              </g>;
            })}
            <text x="500" y="522" textAnchor="middle" className="settlement-title">JURA · TEMPEST</text>
          </g>
        </svg>
        <div className="fallback-mode-pill">Illustrated map view</div>
      </div>
    );
  }

  return (
    <div className="scene-fallback world-fallback" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onWheel={onWheel}>
      <svg viewBox="0 0 1000 620" role="group" aria-label="Regional map. Select a location to inspect it or set a route.">
        <defs>
          <linearGradient id="map-water" x2="1" y2="1"><stop stopColor="#a6d5cb" /><stop offset="1" stopColor="#54b9c5" /></linearGradient>
          <pattern id="map-grain" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 30 Q12 22 26 28" fill="none" stroke="#e8eed3" strokeOpacity=".2" strokeWidth="1" /></pattern>
        </defs>
        <rect width="1000" height="620" fill="url(#map-water)" />
        <rect width="1000" height="620" fill="url(#map-grain)" />
        <g transform={`translate(${viewport.x} ${viewport.y}) translate(500 310) scale(${viewport.zoom}) translate(-500 -310)`}>
          {LANDMASSES.map((land) => {
            const points = land.points.map(([x, y]) => `${x * 1000},${y * 620}`).join(" ");
            return <g key={land.id}><polygon points={points} transform="translate(5 8)" fill="#456a4c" opacity=".22" /><polygon points={points} fill={land.tint} stroke="#577d50" strokeWidth="4" strokeLinejoin="round" /><polygon points={points} fill="none" stroke="#d6d2a1" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="8 8" /></g>;
          })}
          {trees.map((tree) => {
            const point = toScreen(tree.x / 26, -tree.z / 17);
            const radius = 5 + tree.scale * 3;
            return <g key={tree.id} opacity=".9"><circle cx={point.x} cy={point.y + 3} r={radius} fill="#47794e" /><circle cx={point.x - 2} cy={point.y} r={radius * .7} fill={tree.tone} /></g>;
          })}
          {props.waypointId && (() => {
            const destination = WORLD_PLACES.find((place) => place.id === props.waypointId);
            const current = WORLD_PLACES.find((place) => place.id === props.currentLocationId);
            if (!destination || !current) return null;
            const start = toScreen(current.x / 26, -current.z / 17);
            const end = toScreen(destination.x / 26, -destination.z / 17);
            return <path d={`M${start.x} ${start.y} Q${(start.x + end.x) / 2} ${(start.y + end.y) / 2 - 36} ${end.x} ${end.y}`} fill="none" stroke="#f4c66d" strokeWidth="5" strokeDasharray="11 8" strokeLinecap="round" />;
          })()}
          {WORLD_PLACES.map((place) => {
            const point = toScreen(place.x / 26, -place.z / 17);
            const known = props.discoveredPlaceIds.includes(place.id);
            const selected = props.selected?.kind === "place" && props.selected.id === place.id;
            const current = props.currentLocationId === place.id;
            const waypoint = props.waypointId === place.id;
            return <g key={place.id} className="fallback-selectable" role="button" tabIndex={0} aria-label={known ? `${place.name}, ${place.kind}` : "Unknown territory"} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); props.onSelect({ kind: "place", id: place.id }); }} onKeyDown={(event) => activate(event, () => props.onSelect({ kind: "place", id: place.id }))}>
              {!known && <circle cx={point.x} cy={point.y} r="33" fill="#87918c" opacity=".42" />}
              {(selected || waypoint || current) && <circle cx={point.x} cy={point.y} r="28" fill="none" stroke={waypoint ? "#f4c66d" : "#f1e6b5"} strokeWidth="4" />}
              <circle cx={point.x} cy={point.y} r={place.kind === "settlement" ? 16 : 12} fill={known ? place.color : "#aeb7b2"} stroke="#f4ecd2" strokeWidth="4" />
              {current && <path d={`M${point.x - 7} ${point.y - 24} L${point.x} ${point.y - 43} L${point.x + 7} ${point.y - 24}Z`} fill="#f4d58e" stroke="#735e3c" strokeWidth="2" />}
              {waypoint && <path d={`M${point.x - 10} ${point.y - 34} L${point.x} ${point.y - 57} L${point.x + 10} ${point.y - 34}Z`} fill="#f2bd57" stroke="#745625" strokeWidth="2" />}
              {(known || selected) && <text x={point.x} y={point.y + 34} textAnchor="middle" className={`fallback-label ${selected ? "fallback-label-selected" : ""}`}>{known ? place.name : "Unknown"}</text>}
            </g>;
          })}
        </g>
      </svg>
      <div className="fallback-mode-pill">Illustrated map view</div>
    </div>
  );
}
