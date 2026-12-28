import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";
import { MAP_HEIGHT, MAP_WIDTH, WORLD_PLACES, heightAt, mapToWorld, type WorldPlace } from "../worldData";
import WorldFallback from "./WorldFallback";

export interface TravelTarget {
  x: number;
  z: number;
  token: number;
}

export interface SceneSelection {
  kind: "place" | "building" | "npc" | "terrain";
  id: string;
  name: string;
  region?: string;
  blurb: string;
  x: number;
  z: number;
  facts?: string[];
}

export interface WorldSceneProps {
  selectedId: string | null;
  target: TravelTarget | null;
  onSelect: (selection: SceneSelection) => void;
  onPosition: (x: number, z: number) => void;
  onCanvasReady: (canvas: HTMLCanvasElement) => void;
  onRendererMode: (is3D: boolean) => void;
  controlsEnabled: boolean;
}

const START = mapToWorld(1670, 1120);
const CITY = START;
const LAKE = mapToWorld(1835, 1100);
const WORLD_HALF_X = MAP_WIDTH * 0.5 * 0.045;
const WORLD_HALF_Z = MAP_HEIGHT * 0.5 * 0.045;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Terrain() {
  const geometry = useMemo(() => {
    const cols = 142;
    const rows = 112;
    const width = WORLD_HALF_X * 2.1;
    const depth = WORLD_HALF_Z * 2.1;
    const positions = new Float32Array((cols + 1) * (rows + 1) * 3);
    const colors = new Float32Array((cols + 1) * (rows + 1) * 3);
    const indices: number[] = [];
    const c = new THREE.Color();
    for (let row = 0; row <= rows; row += 1) {
      for (let col = 0; col <= cols; col += 1) {
        const x = -width / 2 + (col / cols) * width;
        const z = depth / 2 - (row / rows) * depth;
        const y = heightAt(x, z);
        const index = row * (cols + 1) + col;
        positions[index * 3] = x;
        positions[index * 3 + 1] = y;
        positions[index * 3 + 2] = z;
        const forest = x > -8 && x < 31 && z > -21 && z < 21;
        const barren = x < -27 && z > -26 && z < 20;
        const snowy = z > 29 || (x > 34 && z > 15);
        c.set(snowy ? "#a9c2bd" : barren ? "#a68d69" : forest ? "#557a4b" : "#84a868");
        const variation = 0.94 + 0.05 * Math.sin(x * 0.7 + z * 0.31);
        colors[index * 3] = c.r * variation;
        colors[index * 3 + 1] = c.g * variation;
        colors[index * 3 + 2] = c.b * variation;
        if (col < cols && row < rows) {
          indices.push(index, index + 1, index + cols + 1, index + 1, index + cols + 2, index + cols + 1);
        }
      }
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    result.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    result.setIndex(indices);
    result.computeVertexNormals();
    return result;
  }, []);
  return <mesh geometry={geometry} receiveShadow={false}><meshStandardMaterial vertexColors flatShading roughness={1} /></mesh>;
}

function riverGeometry() {
  const line = [
    mapToWorld(1470, 430), mapToWorld(1510, 610), mapToWorld(1560, 790),
    mapToWorld(1635, 930), mapToWorld(1740, 1035), mapToWorld(1835, 1100),
    mapToWorld(1910, 1215), mapToWorld(2010, 1370), mapToWorld(2110, 1530),
  ];
  const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  const sampled = curve.getPoints(110);
  const left: number[] = [];
  const right: number[] = [];
  for (let i = 0; i < sampled.length; i += 1) {
    const before = sampled[Math.max(0, i - 1)];
    const after = sampled[Math.min(sampled.length - 1, i + 1)];
    const tangent = new THREE.Vector2(after.x - before.x, after.z - before.z).normalize();
    const normal = new THREE.Vector2(-tangent.y, tangent.x);
    const taper = Math.min(1, 0.38 + Math.min(i, sampled.length - 1 - i) / 18);
    const half = 0.72 * taper;
    const center = sampled[i];
    const aX = center.x + normal.x * half;
    const aZ = center.z + normal.y * half;
    const bX = center.x - normal.x * half;
    const bZ = center.z - normal.y * half;
    left.push(aX, heightAt(aX, aZ) + 0.12, aZ);
    right.push(bX, heightAt(bX, bZ) + 0.12, bZ);
  }
  const positions = new Float32Array((sampled.length * 2) * 3);
  const indices: number[] = [];
  for (let i = 0; i < sampled.length; i += 1) {
    positions.set(left.slice(i * 3, i * 3 + 3), i * 6);
    positions.set(right.slice(i * 3, i * 3 + 3), i * 6 + 3);
    if (i < sampled.length - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function Waterways() {
  const river = useMemo(() => riverGeometry(), []);
  const lakeGeometry = useMemo(() => {
    const shape = new THREE.CircleGeometry(4.35, 56);
    shape.rotateX(-Math.PI / 2);
    return shape;
  }, []);
  const lakeY = heightAt(LAKE.x, LAKE.z) + 0.12;
  return <group>
    <mesh geometry={river}><meshStandardMaterial color="#43b8c5" roughness={0.28} metalness={0.08} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={lakeGeometry} position={[LAKE.x, lakeY, LAKE.z]} receiveShadow={false}>
      <meshStandardMaterial color="#46c5d0" roughness={0.2} metalness={0.08} transparent opacity={0.9} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LAKE.x, lakeY - 0.04, LAKE.z]}>
      <ringGeometry args={[4.2, 4.8, 56]} />
      <meshStandardMaterial color="#8f9e72" roughness={1} side={THREE.DoubleSide} />
    </mesh>
  </group>;
}

function Forest() {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const treeData = useMemo(() => {
    const random = seeded(801243);
    const trees: Array<{ x: number; z: number; scale: number; color: string }> = [];
    let attempts = 0;
    while (trees.length < 910 && attempts < 5000) {
      attempts += 1;
      const x = -4 + (random() - 0.5) * 51;
      const z = -1 + (random() - 0.5) * 44;
      const cityDistance = Math.hypot(x - CITY.x, z - CITY.z);
      const lakeDistance = Math.hypot(x - LAKE.x, z - LAKE.z);
      if (cityDistance < 7.2 || lakeDistance < 5.8) continue;
      if (x < -24 && random() < 0.86) continue;
      if (z > 20 && random() < 0.5) continue;
      if (Math.hypot(x - 14, z + 8) < 4.7) continue;
      const scale = 0.7 + random() * 0.7;
      const tones = ["#4e8655", "#578f5b", "#6c9e5e", "#47794f", "#83aa64"];
      trees.push({ x, z, scale, color: tones[Math.floor(random() * tones.length)] });
    }
    return trees;
  }, []);
  const trunkGeometry = useMemo(() => new THREE.CylinderGeometry(0.075, 0.12, 0.86, 5), []);
  const crownGeometry = useMemo(() => new THREE.DodecahedronGeometry(0.65, 0), []);

  useEffect(() => {
    if (!trunk.current || !crown.current) return;
    const object = new THREE.Object3D();
    treeData.forEach((tree, index) => {
      const ground = heightAt(tree.x, tree.z);
      object.position.set(tree.x, ground + 0.42 * tree.scale, tree.z);
      object.rotation.set(0, 0, 0);
      object.scale.set(tree.scale, tree.scale, tree.scale);
      object.updateMatrix();
      trunk.current?.setMatrixAt(index, object.matrix);
      object.position.set(tree.x, ground + 1.22 * tree.scale, tree.z);
      object.scale.set(tree.scale * 1.08, tree.scale * 1.18, tree.scale * 1.08);
      object.rotation.set(0, (index % 5) * 0.4, 0);
      object.updateMatrix();
      crown.current?.setMatrixAt(index, object.matrix);
      crown.current?.setColorAt(index, new THREE.Color(tree.color));
    });
    trunk.current.instanceMatrix.needsUpdate = true;
    crown.current.instanceMatrix.needsUpdate = true;
    if (crown.current.instanceColor) crown.current.instanceColor.needsUpdate = true;
  }, [treeData]);

  return <group>
    <instancedMesh ref={trunk} args={[trunkGeometry, new THREE.MeshStandardMaterial({ color: "#78543a", roughness: 1, flatShading: true }), treeData.length]} />
    <instancedMesh ref={crown} args={[crownGeometry, new THREE.MeshStandardMaterial({ color: "#5c945a", roughness: 1, flatShading: true }), treeData.length]} />
  </group>;
}

function MountainRange({ center, count, radius, height, color }: { center: [number, number]; count: number; radius: number; height: number; color: string }) {
  const peaks = useMemo(() => {
    const random = seeded(Math.round((center[0] + 90) * 782 + (center[1] + 90) * 151));
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const x = center[0] + Math.cos(angle) * radius * (0.46 + random() * 0.54);
      const z = center[1] + Math.sin(angle) * radius * (0.42 + random() * 0.58);
      return { x, z, h: height * (0.66 + random() * 0.8), r: height * (0.36 + random() * 0.2), sides: 5 + Math.floor(random() * 3) };
    });
  }, [center, count, height, radius]);
  return <group>{peaks.map((peak, index) => <group key={index} position={[peak.x, heightAt(peak.x, peak.z) - 0.1, peak.z]}>
    <mesh position={[0, peak.h * 0.34, 0]} castShadow={false}>
      <coneGeometry args={[peak.r, peak.h, peak.sides]} />
      <meshStandardMaterial color={index % 3 === 0 ? "#879080" : color} flatShading roughness={1} />
    </mesh>
    {peak.h > height * 0.85 && <mesh position={[0, peak.h * 0.74, 0]}>
      <coneGeometry args={[peak.r * 0.32, peak.h * 0.35, peak.sides]} />
      <meshStandardMaterial color="#e6e5d6" flatShading roughness={1} />
    </mesh>}
  </group>)}</group>;
}

interface BuildingRecord {
  id: string;
  name: string;
  type: string;
  description: string;
  offset: [number, number];
  size: [number, number];
  color: string;
  roof: string;
  height: number;
}

const CITY_BUILDINGS: BuildingRecord[] = [
  { id: "meeting-hall", name: "Federation Hall", type: "Civic hall", description: "The timber-and-stone hall at the heart of the capital, used for public gatherings and administration.", offset: [0, 0.2], size: [2.7, 2.2], color: "#d9c7a4", roof: "#56766b", height: 2.6 },
  { id: "smithy", name: "Dwarf Smithy", type: "Workshop", description: "A broad forge building with a tall chimney and a yard for metalwork.", offset: [-3.5, 1.2], size: [2.1, 1.8], color: "#847667", roof: "#5b6661", height: 1.8 },
  { id: "market", name: "Central Market", type: "Market", description: "A timber market square with open stalls along the main footpath.", offset: [3.2, 1.7], size: [2.5, 1.6], color: "#e0c58b", roof: "#b65f46", height: 1.5 },
  { id: "guesthouse", name: "Forest Gate Inn", type: "Inn", description: "A welcoming roadside inn overlooking the central green.", offset: [-3.2, -2.5], size: [1.9, 1.7], color: "#dec9a1", roof: "#a25341", height: 1.9 },
  { id: "archive", name: "Town Archive", type: "Library", description: "A quiet stone-and-timber archive beside the civic plaza.", offset: [2.9, -2.8], size: [1.8, 1.7], color: "#ceb78e", roof: "#617c71", height: 2.1 },
  { id: "east-gate", name: "Eastern Gatehouse", type: "Gatehouse", description: "A small timber gate and watch post on the road toward Lake Siss.", offset: [5.5, 0.2], size: [1.6, 1.3], color: "#d7bd8d", roof: "#865340", height: 2.3 },
];

function CityHouse({ item, index, onClick }: { item: BuildingRecord; index: number; onClick?: () => void }) {
  const [x, z] = item.offset;
  const [width, depth] = item.size;
  const position: [number, number, number] = [CITY.x + x, heightAt(CITY.x + x, CITY.z + z), CITY.z + z];
  return <group position={position} onClick={onClick} onPointerOver={() => { document.body.style.cursor = onClick ? "pointer" : "default"; }} onPointerOut={() => { document.body.style.cursor = "default"; }}>
    <mesh position={[0, item.height / 2, 0]} castShadow={false}>
      <boxGeometry args={[width, item.height, depth]} />
      <meshStandardMaterial color={item.color} roughness={0.9} flatShading />
    </mesh>
    <mesh position={[0, item.height + 0.35, 0]} rotation={[0, Math.PI / 4 + index * 0.1, 0]} castShadow={false}>
      <coneGeometry args={[Math.max(width, depth) * 0.75, 0.72, 4]} />
      <meshStandardMaterial color={item.roof} roughness={0.87} flatShading />
    </mesh>
    {item.id === "meeting-hall" && <mesh position={[0.92, item.height + 0.45, -0.62]}>
      <boxGeometry args={[0.42, 1.6, 0.42]} />
      <meshStandardMaterial color="#6a5144" roughness={1} />
    </mesh>}
    {item.id === "smithy" && <mesh position={[0.48, item.height + 0.58, -0.4]}>
      <cylinderGeometry args={[0.21, 0.25, 1.1, 6]} />
      <meshStandardMaterial color="#504d4a" roughness={1} />
    </mesh>}
    <mesh position={[0, 0.05, depth / 2 + 0.04]}>
      <boxGeometry args={[width * 0.52, 0.08, 0.08]} />
      <meshStandardMaterial color="#a8824c" roughness={1} />
    </mesh>
  </group>;
}

function City({ onSelect }: { onSelect: (selection: SceneSelection) => void }) {
  const trees = useMemo(() => [
    [-6.5, -2.4], [-6.1, 3.2], [6.8, 3.1], [6.2, -3.3], [-1.3, 6.5], [2.2, -6.2],
  ] as const, []);
  const paths = useMemo(() => [
    { x: 0, z: 0.1, w: 0.58, d: 12.8, rot: 0 },
    { x: 0, z: 0.1, w: 12.6, d: 0.58, rot: 0 },
    { x: -2.1, z: 0.1, w: 0.48, d: 11, rot: 0.65 },
    { x: 2.3, z: 0.1, w: 0.48, d: 11, rot: -0.62 },
  ], []);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CITY.x, heightAt(CITY.x, CITY.z) + 0.03, CITY.z]} receiveShadow={false}>
      <circleGeometry args={[8.3, 48]} />
      <meshStandardMaterial color="#72995c" roughness={1} />
    </mesh>
    {paths.map((path, index) => <mesh key={index} position={[CITY.x + path.x, heightAt(CITY.x + path.x, CITY.z + path.z) + 0.08, CITY.z + path.z]} rotation={[-Math.PI / 2, 0, path.rot]}>
      <planeGeometry args={[path.w, path.d]} />
      <meshStandardMaterial color="#b5a27d" roughness={1} />
    </mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CITY.x, heightAt(CITY.x, CITY.z) + 0.09, CITY.z]}>
      <ringGeometry args={[6.2, 6.42, 64]} />
      <meshStandardMaterial color="#9c8b69" roughness={1} side={THREE.DoubleSide} />
    </mesh>
    {CITY_BUILDINGS.map((building, index) => <CityHouse key={building.id} item={building} index={index} onClick={() => onSelect({
      kind: "building", id: building.id, name: building.name, region: building.type,
      blurb: building.description, x: CITY.x + building.offset[0], z: CITY.z + building.offset[1],
      facts: [building.type, "Rimuru City", "Tap the atlas to travel elsewhere"],
    })} />)}
    {Array.from({ length: 21 }, (_, index) => {
      const angle = index * 2.399;
      const radius = 4.4 + (index % 4) * 0.6;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const id = `home-${index}`;
      const item: BuildingRecord = { id, name: `Riverside Home ${String(index + 1).padStart(2, "0")}`, type: "Residence", description: "A compact timber home in the growing capital of Tempest.", offset: [x, z], size: [1 + (index % 3) * 0.15, 0.9 + (index % 2) * 0.2], color: index % 2 ? "#d6c29a" : "#c7b28a", roof: index % 3 ? "#956046" : "#5f7868", height: 1.05 + (index % 3) * 0.18 };
      return <CityHouse key={id} item={item} index={index} />;
    })}
    {trees.map(([x, z], index) => <SimpleTree key={index} x={CITY.x + x} z={CITY.z + z} scale={0.9 + (index % 3) * 0.16} />)}
    <CityNpc x={CITY.x - 1.6} z={CITY.z + 2.7} color="#567d53" onClick={() => onSelect({ kind: "npc", id: "rigurd", name: "Rigurd", region: "Goblin chief", blurb: "One of Tempest's early community leaders, helping organize the goblin settlement as it grows into a city.", x: CITY.x - 1.6, z: CITY.z + 2.7, facts: ["Hobgoblin", "Community leader", "Jura-Tempest"] })} />
    <CityNpc x={CITY.x + 1.2} z={CITY.z + 3.2} color="#bd7784" onClick={() => onSelect({ kind: "npc", id: "shuna", name: "Shuna", region: "Ogre princess", blurb: "A skilled craftswoman and member of Rimuru's early inner circle, often associated with the city's domestic arts and design.", x: CITY.x + 1.2, z: CITY.z + 3.2, facts: ["Ogre / kijin", "Craft and civic life", "Jura-Tempest"] })} />
    <CityNpc x={CITY.x + 3.9} z={CITY.z - 0.8} color="#8d7657" onClick={() => onSelect({ kind: "npc", id: "kaijin", name: "Kaijin", region: "Dwarf artisan", blurb: "A veteran dwarf craftsman whose technical knowledge helps establish workshops and skilled trades in Tempest.", x: CITY.x + 3.9, z: CITY.z - 0.8, facts: ["Dwarf", "Smith and artisan", "Jura-Tempest"] })} />
  </group>;
}

function SimpleTree({ x, z, scale }: { x: number; z: number; scale: number }) {
  const ground = heightAt(x, z);
  return <group position={[x, ground, z]} scale={scale}>
    <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.11, 0.16, 0.9, 5]} /><meshStandardMaterial color="#77523c" roughness={1} /></mesh>
    <mesh position={[0, 1.15, 0]}><dodecahedronGeometry args={[0.75, 0]} /><meshStandardMaterial color="#558451" flatShading roughness={1} /></mesh>
  </group>;
}

function CityNpc({ x, z, color, onClick }: { x: number; z: number; color: string; onClick: () => void }) {
  const y = heightAt(x, z);
  return <group position={[x, y, z]} onClick={(event) => { event.stopPropagation(); onClick(); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "default"; }}>
    <mesh position={[0, 0.72, 0]}><capsuleGeometry args={[0.25, 0.64, 4, 7]} /><meshStandardMaterial color={color} roughness={0.9} flatShading /></mesh>
    <mesh position={[0, 1.28, 0]}><sphereGeometry args={[0.24, 8, 7]} /><meshStandardMaterial color="#e0b89b" roughness={0.9} flatShading /></mesh>
    <mesh position={[0, 1.58, 0]}><coneGeometry args={[0.08, 0.24, 5]} /><meshStandardMaterial color="#f1d98c" emissive="#b78728" emissiveIntensity={0.12} /></mesh>
  </group>;
}

function PlaceMarker({ place, selected, onClick }: { place: WorldPlace; selected: boolean; onClick: () => void }) {
  const color = place.kind === "capital" ? "#e6bd63" : place.kind === "settlement" ? "#8bd7bd" : "#67cad5";
  const y = heightAt(place.x, place.z);
  return <group position={[place.x, y, place.z]} onClick={(event) => { event.stopPropagation(); onClick(); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "default"; }}>
    <mesh position={[0, 0.19, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[selected ? 0.48 : 0.33, selected ? 0.6 : 0.42, 18]} />
      <meshBasicMaterial color={color} transparent opacity={selected ? 0.95 : 0.62} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.55, 0]}>
      {place.kind === "capital" ? <dodecahedronGeometry args={[0.19, 0]} /> : <sphereGeometry args={[0.15, 8, 6]} />}
      <meshStandardMaterial color={color} emissive={selected ? color : "#000000"} emissiveIntensity={selected ? 0.5 : 0} flatShading roughness={0.7} />
    </mesh>
    {selected && <mesh position={[0, 0.95, 0]}><coneGeometry args={[0.13, 0.33, 5]} /><meshStandardMaterial color="#f3dfa6" emissive="#c89a4a" emissiveIntensity={0.25} /></mesh>}
  </group>;
}

function PlayerControls({ target, onPosition, enabled }: { target: TravelTarget | null; onPosition: (x: number, z: number) => void; enabled: boolean }) {
  const { camera } = useThree();
  const keys = useRef(new Set<string>());
  const lastPositionReport = useRef(0);
  const targetToken = useRef(0);
  const pitch = useRef(-0.08);
  useEffect(() => {
    camera.position.set(START.x, heightAt(START.x, START.z) + 1.72, START.z - 3.2);
    // oxlint-disable-next-line react/immutability -- R3F camera transforms are mutable engine state controlled by this component.
    camera.rotation.order = "YXZ";
    camera.rotation.set(pitch.current, 0, 0);
  }, [camera]);
  useEffect(() => {
    if (!enabled) keys.current.clear();
    const down = (event: KeyboardEvent) => {
      if (!enabled || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.isContentEditable)) return;
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"].includes(key)) {
        event.preventDefault();
        keys.current.add(key);
      }
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [enabled]);
  useEffect(() => {
    const onMouse = (event: MouseEvent) => {
      if (document.pointerLockElement !== document.querySelector("canvas")) return;
      camera.rotation.y -= event.movementX * 0.0022;
      pitch.current = THREE.MathUtils.clamp(pitch.current - event.movementY * 0.002, -1.25, 1.25);
      camera.rotation.x = pitch.current;
    };
    window.addEventListener("mousemove", onMouse);
    return () => window.removeEventListener("mousemove", onMouse);
  }, [camera]);
  useEffect(() => {
    if (!target || target.token === targetToken.current) return;
    targetToken.current = target.token;
    camera.position.set(target.x, heightAt(target.x, target.z) + 1.72, target.z);
    pitch.current = -0.08;
    // oxlint-disable-next-line react/immutability -- R3F camera transforms are mutable engine state controlled by this component.
    camera.rotation.order = "YXZ";
    camera.rotation.set(pitch.current, 0, 0);
    onPosition(target.x, target.z);
  }, [camera, onPosition, target]);
  useFrame((_, delta) => {
    const pressed = keys.current;
    let forward = Number(pressed.has("w") || pressed.has("arrowup")) - Number(pressed.has("s") || pressed.has("arrowdown"));
    let right = Number(pressed.has("d") || pressed.has("arrowright")) - Number(pressed.has("a") || pressed.has("arrowleft"));
    if (!enabled || (forward === 0 && right === 0)) return;
    const magnitude = Math.hypot(forward, right) || 1;
    forward /= magnitude;
    right /= magnitude;
    const speed = 7.4;
    const yaw = camera.rotation.y;
    const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * right) * speed * Math.min(delta, 0.05);
    const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * speed * Math.min(delta, 0.05);
    const nextX = THREE.MathUtils.clamp(camera.position.x + dx, -WORLD_HALF_X * 0.98, WORLD_HALF_X * 0.98);
    const nextZ = THREE.MathUtils.clamp(camera.position.z + dz, -WORLD_HALF_Z * 0.98, WORLD_HALF_Z * 0.98);
    // oxlint-disable-next-line react/immutability -- camera movement is the intended first-person control loop.
    camera.position.x = nextX;
    camera.position.z = nextZ;
    camera.position.y = heightAt(nextX, nextZ) + 1.72;
    const now = performance.now();
    if (now - lastPositionReport.current > 350) {
      lastPositionReport.current = now;
      onPosition(nextX, nextZ);
    }
  });
  return null;
}

function SceneContents({ props, canvasRef }: { props: WorldSceneProps; canvasRef: MutableRefObject<HTMLCanvasElement | null> }) {
  const { gl } = useThree();
  const { onCanvasReady } = props;
  useEffect(() => {
    canvasRef.current = gl.domElement;
    onCanvasReady(gl.domElement);
    return () => { canvasRef.current = null; };
  }, [canvasRef, gl, onCanvasReady]);
  return <>
    <color attach="background" args={["#8ec7cf"]} />
    <fog attach="fog" args={["#a2c8c2", 78, 158]} />
    <hemisphereLight args={["#e9f6eb", "#657b50", 1.45]} />
    <directionalLight position={[-35, 48, 22]} intensity={2.0} color="#fff0d2" />
    <Terrain />
    <Waterways />
    <Forest />
    <MountainRange center={[12.6, -7.3]} count={19} radius={8.1} height={4.6} color="#737a6b" />
    <MountainRange center={[38.5, 17.1]} count={22} radius={11} height={7.2} color="#788274" />
    <MountainRange center={[18, 24]} count={28} radius={18} height={5.0} color="#77816f" />
    <City onSelect={props.onSelect} />
    {WORLD_PLACES.map((place) => <PlaceMarker key={place.id} place={place} selected={place.id === props.selectedId} onClick={() => props.onSelect({
      kind: "place", id: place.id, name: place.name, region: place.region, blurb: place.blurb, x: place.x, z: place.z,
      facts: [place.kind === "capital" ? "Capital" : place.kind === "settlement" ? "Settlement" : "Landmark", place.region, "Marker follows the reference atlas"],
    })} />)}
    <PlayerControls target={props.target} onPosition={props.onPosition} enabled={props.controlsEnabled} />
  </>;
}

class WebGLErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function WorldScene(props: WorldSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { onRendererMode } = props;
  const failed = useCallback(() => onRendererMode(false), [onRendererMode]);
  const fallback = useMemo(() => <WorldFallback onSelect={props.onSelect} />, [props.onSelect]);
  return <WebGLErrorBoundary fallback={fallback} onFail={failed}>
    <Canvas
      camera={{ position: [START.x, 2.2, START.z - 3.2], fov: 68, near: 0.1, far: 220 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => { props.onCanvasReady(gl.domElement); props.onRendererMode(true); }}
    >
      <Suspense fallback={null}>
        <SceneContents props={props} canvasRef={canvasRef} />
      </Suspense>
    </Canvas>
  </WebGLErrorBoundary>;
}
