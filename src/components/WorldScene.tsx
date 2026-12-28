import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";
import { MAP_HEIGHT, MAP_WIDTH, WORLD_PLACES, WORLD_SCALE, heightAt, mapToWorld, type WorldPlace } from "../worldData";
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
const WORLD_UNIT_SCALE = WORLD_SCALE / 0.045;
const WORLD_HALF_X = MAP_WIDTH * 0.5 * WORLD_SCALE;
const WORLD_HALF_Z = MAP_HEIGHT * 0.5 * WORLD_SCALE;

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
    const cols = 256;
    const rows = 208;
    const width = WORLD_HALF_X * 2.1;
    const depth = WORLD_HALF_Z * 2.1;
    const positions = new Float32Array((cols + 1) * (rows + 1) * 3);
    const colors = new Float32Array((cols + 1) * (rows + 1) * 3);
    const uvs = new Float32Array((cols + 1) * (rows + 1) * 2);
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
        uvs[index * 2] = (col / cols) * 28;
        uvs[index * 2 + 1] = (row / rows) * 22;
        const forest = x > -8 * WORLD_UNIT_SCALE && x < 31 * WORLD_UNIT_SCALE && z > -21 * WORLD_UNIT_SCALE && z < 21 * WORLD_UNIT_SCALE;
        const barren = x < -27 * WORLD_UNIT_SCALE && z > -26 * WORLD_UNIT_SCALE && z < 20 * WORLD_UNIT_SCALE;
        const snowy = z > 29 * WORLD_UNIT_SCALE || (x > 34 * WORLD_UNIT_SCALE && z > 15 * WORLD_UNIT_SCALE);
        c.set(snowy ? "#a9c2bd" : barren ? "#a68d69" : forest ? "#557a4b" : "#84a868");
        const variation = 0.94 + 0.05 * Math.sin(x * 0.22 + z * 0.11);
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
    result.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    result.setIndex(indices);
    result.computeVertexNormals();
    const normal = result.getAttribute("normal");
    const color = result.getAttribute("color");
    const rock = new THREE.Color("#77766e");
    const snow = new THREE.Color("#d7ddd2");
    for (let index = 0; index < normal.count; index += 1) {
      const steepness = THREE.MathUtils.clamp((0.83 - normal.getY(index)) * 2.3, 0, 0.8);
      c.fromBufferAttribute(color, index).lerp(rock, steepness);
      const elevation = positions[index * 3 + 1];
      if (elevation > 16) c.lerp(snow, THREE.MathUtils.clamp((elevation - 16) * 0.16, 0, 0.82));
      color.setXYZ(index, c.r, c.g, c.b);
    }
    color.needsUpdate = true;
    return result;
  }, []);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const pixels = context.createImageData(256, 256);
    let state = 0x4f1bbcdc;
    for (let index = 0; index < pixels.data.length; index += 4) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const grain = 204 + (state & 31) + ((state >>> 8) & 7);
      pixels.data[index] = grain;
      pixels.data[index + 1] = grain;
      pixels.data[index + 2] = grain;
      pixels.data[index + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
    const result = new THREE.CanvasTexture(canvas);
    result.wrapS = THREE.RepeatWrapping;
    result.wrapT = THREE.RepeatWrapping;
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  }, []);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial map={texture ?? undefined} vertexColors roughness={0.96} /></mesh>;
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
    const half = 0.72 * WORLD_UNIT_SCALE * taper;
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
    const shape = new THREE.CircleGeometry(4.35 * WORLD_UNIT_SCALE, 56);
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
      <ringGeometry args={[4.2 * WORLD_UNIT_SCALE, 4.8 * WORLD_UNIT_SCALE, 56]} />
      <meshStandardMaterial color="#8f9e72" roughness={1} side={THREE.DoubleSide} />
    </mesh>
  </group>;
}

function Forest() {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const crownLeft = useRef<THREE.InstancedMesh>(null);
  const crownRight = useRef<THREE.InstancedMesh>(null);
  const treeData = useMemo(() => {
    const random = seeded(801243);
    const trees: Array<{ x: number; z: number; scale: number; color: string }> = [];
    let attempts = 0;
    while (trees.length < 1550 && attempts < 9000) {
      attempts += 1;
      const x = (-4 + (random() - 0.5) * 51) * WORLD_UNIT_SCALE;
      const z = (-1 + (random() - 0.5) * 44) * WORLD_UNIT_SCALE;
      const cityDistance = Math.hypot(x - CITY.x, z - CITY.z);
      const lakeDistance = Math.hypot(x - LAKE.x, z - LAKE.z);
      if (cityDistance < 7.2 * WORLD_UNIT_SCALE || lakeDistance < 5.8 * WORLD_UNIT_SCALE) continue;
      if (x < -24 * WORLD_UNIT_SCALE && random() < 0.86) continue;
      if (z > 20 * WORLD_UNIT_SCALE && random() < 0.5) continue;
      if (Math.hypot(x - 28, z + 16) < 9.4) continue;
      const scale = 0.8 + random() * 0.62;
      const tones = ["#4e8655", "#578f5b", "#6c9e5e", "#47794f", "#83aa64"];
      trees.push({ x, z, scale, color: tones[Math.floor(random() * tones.length)] });
    }
    return trees;
  }, []);
  const trunkGeometry = useMemo(() => new THREE.CylinderGeometry(0.18, 0.32, 3.3, 8), []);
  const crownGeometry = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);

  useEffect(() => {
    if (!trunk.current || !crown.current || !crownLeft.current || !crownRight.current) return;
    const object = new THREE.Object3D();
    treeData.forEach((tree, index) => {
      const ground = heightAt(tree.x, tree.z);
      object.position.set(tree.x, ground + 1.65 * tree.scale, tree.z);
      object.rotation.set(0, 0, 0);
      object.scale.set(tree.scale, tree.scale, tree.scale);
      object.updateMatrix();
      trunk.current?.setMatrixAt(index, object.matrix);
      object.position.set(tree.x, ground + 4.55 * tree.scale, tree.z);
      object.scale.set(tree.scale * 1.55, tree.scale * 2.2, tree.scale * 1.55);
      object.rotation.set(0, (index % 5) * 0.4, (index % 3 - 1) * 0.08);
      object.updateMatrix();
      crown.current?.setMatrixAt(index, object.matrix);
      crown.current?.setColorAt(index, new THREE.Color(tree.color));
      object.position.set(tree.x - 0.95 * tree.scale, ground + 4.3 * tree.scale, tree.z + 0.12 * tree.scale);
      object.scale.set(tree.scale * 1.08, tree.scale * 1.55, tree.scale * 1.1);
      object.rotation.set(0, (index % 4) * 0.6, 0.04);
      object.updateMatrix();
      crownLeft.current?.setMatrixAt(index, object.matrix);
      crownLeft.current?.setColorAt(index, new THREE.Color(tree.color).multiplyScalar(0.92));
      object.position.set(tree.x + 0.94 * tree.scale, ground + 4.4 * tree.scale, tree.z - 0.1 * tree.scale);
      object.scale.set(tree.scale * 1.12, tree.scale * 1.6, tree.scale * 1.12);
      object.rotation.set(0, (index % 3) * 0.45, -0.06);
      object.updateMatrix();
      crownRight.current?.setMatrixAt(index, object.matrix);
      crownRight.current?.setColorAt(index, new THREE.Color(tree.color).multiplyScalar(1.06));
    });
    trunk.current.instanceMatrix.needsUpdate = true;
    crown.current.instanceMatrix.needsUpdate = true;
    crownLeft.current.instanceMatrix.needsUpdate = true;
    crownRight.current.instanceMatrix.needsUpdate = true;
    if (crown.current.instanceColor) crown.current.instanceColor.needsUpdate = true;
    if (crownLeft.current.instanceColor) crownLeft.current.instanceColor.needsUpdate = true;
    if (crownRight.current.instanceColor) crownRight.current.instanceColor.needsUpdate = true;
  }, [treeData]);

  return <group>
    <instancedMesh ref={trunk} args={[trunkGeometry, new THREE.MeshStandardMaterial({ color: "#69513a", roughness: 0.95 }), treeData.length]} castShadow receiveShadow />
    <instancedMesh ref={crown} args={[crownGeometry, new THREE.MeshStandardMaterial({ color: "#5c945a", roughness: 0.9 }), treeData.length]} castShadow receiveShadow />
    <instancedMesh ref={crownLeft} args={[crownGeometry, new THREE.MeshStandardMaterial({ color: "#5c945a", roughness: 0.9 }), treeData.length]} castShadow receiveShadow />
    <instancedMesh ref={crownRight} args={[crownGeometry, new THREE.MeshStandardMaterial({ color: "#5c945a", roughness: 0.9 }), treeData.length]} castShadow receiveShadow />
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
  const width = item.size[0] * WORLD_UNIT_SCALE;
  const depth = item.size[1] * WORLD_UNIT_SCALE;
  const height = item.height * WORLD_UNIT_SCALE;
  const placeX = CITY.x + x * WORLD_UNIT_SCALE;
  const placeZ = CITY.z + z * WORLD_UNIT_SCALE;
  const position: [number, number, number] = [placeX, heightAt(placeX, placeZ), placeZ];
  return <group position={position} onClick={onClick} onPointerOver={() => { document.body.style.cursor = onClick ? "pointer" : "default"; }} onPointerOut={() => { document.body.style.cursor = "default"; }}>
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={item.color} roughness={0.9} />
    </mesh>
    <mesh position={[0, height + 0.35 * WORLD_UNIT_SCALE, 0]} rotation={[0, Math.PI / 4 + index * 0.1, 0]} castShadow receiveShadow>
      <coneGeometry args={[Math.max(width, depth) * 0.75, 0.72 * WORLD_UNIT_SCALE, 4]} />
      <meshStandardMaterial color={item.roof} roughness={0.87} />
    </mesh>
    {item.id === "meeting-hall" && <mesh position={[0.92 * WORLD_UNIT_SCALE, height + 0.45 * WORLD_UNIT_SCALE, -0.62 * WORLD_UNIT_SCALE]}>
      <boxGeometry args={[0.42 * WORLD_UNIT_SCALE, 1.6 * WORLD_UNIT_SCALE, 0.42 * WORLD_UNIT_SCALE]} />
      <meshStandardMaterial color="#6a5144" roughness={1} />
    </mesh>}
    {item.id === "smithy" && <mesh position={[0.48 * WORLD_UNIT_SCALE, height + 0.58 * WORLD_UNIT_SCALE, -0.4 * WORLD_UNIT_SCALE]}>
      <cylinderGeometry args={[0.21 * WORLD_UNIT_SCALE, 0.25 * WORLD_UNIT_SCALE, 1.1 * WORLD_UNIT_SCALE, 6]} />
      <meshStandardMaterial color="#504d4a" roughness={1} />
    </mesh>}
    <mesh position={[0, 0.05 * WORLD_UNIT_SCALE, depth / 2 + 0.04 * WORLD_UNIT_SCALE]}>
      <boxGeometry args={[width * 0.52, 0.08 * WORLD_UNIT_SCALE, 0.08 * WORLD_UNIT_SCALE]} />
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
  const cityGround = heightAt(CITY.x, CITY.z);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CITY.x, cityGround + 0.03, CITY.z]} receiveShadow>
      <circleGeometry args={[8.3 * WORLD_UNIT_SCALE, 48]} />
      <meshStandardMaterial color="#72995c" roughness={1} />
    </mesh>
    {paths.map((path, index) => <mesh key={index} position={[CITY.x + path.x * WORLD_UNIT_SCALE, heightAt(CITY.x + path.x * WORLD_UNIT_SCALE, CITY.z + path.z * WORLD_UNIT_SCALE) + 0.08, CITY.z + path.z * WORLD_UNIT_SCALE]} rotation={[-Math.PI / 2, 0, path.rot]} receiveShadow>
      <planeGeometry args={[path.w * WORLD_UNIT_SCALE, path.d * WORLD_UNIT_SCALE]} />
      <meshStandardMaterial color="#b5a27d" roughness={1} />
    </mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CITY.x, heightAt(CITY.x, CITY.z) + 0.09, CITY.z]}>
      <ringGeometry args={[6.2 * WORLD_UNIT_SCALE, 6.42 * WORLD_UNIT_SCALE, 64]} />
      <meshStandardMaterial color="#9c8b69" roughness={1} side={THREE.DoubleSide} />
    </mesh>
    {CITY_BUILDINGS.map((building, index) => <CityHouse key={building.id} item={building} index={index} onClick={() => onSelect({
      kind: "building", id: building.id, name: building.name, region: building.type,
      blurb: building.description, x: CITY.x + building.offset[0] * WORLD_UNIT_SCALE, z: CITY.z + building.offset[1] * WORLD_UNIT_SCALE,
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
    {trees.map(([x, z], index) => <SimpleTree key={index} x={CITY.x + x * WORLD_UNIT_SCALE} z={CITY.z + z * WORLD_UNIT_SCALE} scale={0.92 + (index % 3) * 0.17} />)}
    <CityNpc x={CITY.x - 1.6 * WORLD_UNIT_SCALE} z={CITY.z + 2.7 * WORLD_UNIT_SCALE} color="#567d53" onClick={() => onSelect({ kind: "npc", id: "rigurd", name: "Rigurd", region: "Goblin chief", blurb: "One of Tempest's early community leaders, helping organize the goblin settlement as it grows into a city.", x: CITY.x - 1.6 * WORLD_UNIT_SCALE, z: CITY.z + 2.7 * WORLD_UNIT_SCALE, facts: ["Hobgoblin", "Community leader", "Jura-Tempest"] })} />
    <CityNpc x={CITY.x + 1.2 * WORLD_UNIT_SCALE} z={CITY.z + 3.2 * WORLD_UNIT_SCALE} color="#bd7784" onClick={() => onSelect({ kind: "npc", id: "shuna", name: "Shuna", region: "Ogre princess", blurb: "A skilled craftswoman and member of Rimuru's early inner circle, often associated with the city's domestic arts and design.", x: CITY.x + 1.2 * WORLD_UNIT_SCALE, z: CITY.z + 3.2 * WORLD_UNIT_SCALE, facts: ["Ogre / kijin", "Craft and civic life", "Jura-Tempest"] })} />
    <CityNpc x={CITY.x + 3.9 * WORLD_UNIT_SCALE} z={CITY.z - 0.8 * WORLD_UNIT_SCALE} color="#8d7657" onClick={() => onSelect({ kind: "npc", id: "kaijin", name: "Kaijin", region: "Dwarf artisan", blurb: "A veteran dwarf craftsman whose technical knowledge helps establish workshops and skilled trades in Tempest.", x: CITY.x + 3.9 * WORLD_UNIT_SCALE, z: CITY.z - 0.8 * WORLD_UNIT_SCALE, facts: ["Dwarf", "Smith and artisan", "Jura-Tempest"] })} />
  </group>;
}

function SimpleTree({ x, z, scale }: { x: number; z: number; scale: number }) {
  const ground = heightAt(x, z);
  return <group position={[x, ground, z]} scale={scale}>
    <mesh position={[0, 1.65, 0]} castShadow receiveShadow><cylinderGeometry args={[0.18, 0.31, 3.3, 8]} /><meshStandardMaterial color="#69513a" roughness={0.95} /></mesh>
    <mesh position={[-0.72, 4.25, 0]} castShadow receiveShadow><icosahedronGeometry args={[1.2, 1]} /><meshStandardMaterial color="#4f8250" roughness={0.9} /></mesh>
    <mesh position={[0.78, 4.32, -0.12]} castShadow receiveShadow><icosahedronGeometry args={[1.25, 1]} /><meshStandardMaterial color="#609357" roughness={0.9} /></mesh>
    <mesh position={[0, 4.65, 0.1]} castShadow receiveShadow><icosahedronGeometry args={[1.45, 1]} /><meshStandardMaterial color="#568b50" roughness={0.9} /></mesh>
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

function PlayerRig({ target, onPosition, enabled }: { target: TravelTarget | null; onPosition: (x: number, z: number) => void; enabled: boolean }) {
  const { camera, gl } = useThree();
  const avatar = useRef<THREE.Group>(null);
  const keys = useRef(new Set<string>());
  const lastPositionReport = useRef(0);
  const targetToken = useRef<number | null>(null);
  const position = useRef(new THREE.Vector3(START.x, 0, START.z));
  const desiredCamera = useRef(new THREE.Vector3());
  const focusPoint = useRef(new THREE.Vector3());
  const yaw = useRef(0);
  const pitch = useRef(0.64);
  const distance = useRef(15.5);
  const turnRate = 1.8;
  const lookRate = 1.05;
  useEffect(() => {
    const ground = heightAt(START.x, START.z);
    avatar.current?.position.set(START.x, ground, START.z);
    const horizontal = distance.current * Math.cos(pitch.current);
    const vertical = distance.current * Math.sin(pitch.current);
    camera.position.set(START.x, ground + 1.05 + vertical, START.z + horizontal);
    camera.lookAt(START.x + 1.75, ground + 1.02, START.z);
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
      if (!enabled || document.pointerLockElement !== gl.domElement) return;
      yaw.current -= event.movementX * 0.0024;
      pitch.current = THREE.MathUtils.clamp(pitch.current + event.movementY * 0.002, 0.28, 0.96);
    };
    const onWheel = (event: WheelEvent) => {
      if (!enabled || document.pointerLockElement !== gl.domElement) return;
      event.preventDefault();
      distance.current = THREE.MathUtils.clamp(distance.current + event.deltaY * 0.014, 10, 25);
    };
    window.addEventListener("mousemove", onMouse);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("wheel", onWheel);
    };
  }, [enabled, gl]);
  useEffect(() => {
    if (!target || target.token === targetToken.current) return;
    targetToken.current = target.token;
    position.current.set(target.x, 0, target.z);
    onPosition(target.x, target.z);
  }, [onPosition, target]);
  useFrame((_, delta) => {
    const pressed = keys.current;
    if (!enabled || !avatar.current) return;
    const step = Math.min(delta, 0.05);
    const turn = Number(pressed.has("arrowleft")) - Number(pressed.has("arrowright"));
    const look = Number(pressed.has("arrowup")) - Number(pressed.has("arrowdown"));
    yaw.current += turn * turnRate * step;
    pitch.current = THREE.MathUtils.clamp(pitch.current - look * lookRate * step, 0.28, 0.96);
    let forward = Number(pressed.has("w")) - Number(pressed.has("s"));
    let right = Number(pressed.has("d")) - Number(pressed.has("a"));
    const magnitude = Math.hypot(forward, right) || 1;
    forward /= magnitude;
    right /= magnitude;
    const speed = 5.8;
    const dx = (-Math.sin(yaw.current) * forward + Math.cos(yaw.current) * right) * speed * step;
    const dz = (-Math.cos(yaw.current) * forward - Math.sin(yaw.current) * right) * speed * step;
    const nextX = THREE.MathUtils.clamp(position.current.x + dx, -WORLD_HALF_X * 0.98, WORLD_HALF_X * 0.98);
    const nextZ = THREE.MathUtils.clamp(position.current.z + dz, -WORLD_HALF_Z * 0.98, WORLD_HALF_Z * 0.98);
    position.current.set(nextX, 0, nextZ);
    const ground = heightAt(nextX, nextZ);
    avatar.current.position.set(nextX, ground, nextZ);
    avatar.current.rotation.y = yaw.current;

    const horizontal = distance.current * Math.cos(pitch.current);
    const vertical = distance.current * Math.sin(pitch.current);
    desiredCamera.current.set(
      nextX + Math.sin(yaw.current) * horizontal,
      ground + 1.05 + vertical,
      nextZ + Math.cos(yaw.current) * horizontal,
    );
    focusPoint.current.set(
      nextX + Math.cos(yaw.current) * 1.75,
      ground + 1.02,
      nextZ - Math.sin(yaw.current) * 1.75,
    );
    camera.position.lerp(desiredCamera.current, 1 - Math.exp(-9 * step));
    camera.lookAt(focusPoint.current);
    const now = performance.now();
    if ((dx !== 0 || dz !== 0) && now - lastPositionReport.current > 350) {
      lastPositionReport.current = now;
      onPosition(nextX, nextZ);
    }
  });
  return <group ref={avatar}>
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
      <capsuleGeometry args={[0.48, 0.84, 6, 12]} />
      <meshStandardMaterial color="#c7eee7" roughness={0.48} metalness={0.04} />
    </mesh>
    <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.43, 0.035, 8, 28]} />
      <meshStandardMaterial color="#67d9c2" emissive="#258e7b" emissiveIntensity={0.3} roughness={0.42} />
    </mesh>
  </group>;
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
    <color attach="background" args={["#a9c6c6"]} />
    <fog attach="fog" args={["#a9c6c6", 190, 480]} />
    <hemisphereLight args={["#eef4ec", "#62604e", 1.1]} />
    <directionalLight
      position={[-58, 82, 44]}
      intensity={2.4}
      color="#fff0d2"
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-115}
      shadow-camera-right={115}
      shadow-camera-top={90}
      shadow-camera-bottom={-90}
      shadow-camera-far={300}
      shadow-bias={-0.00025}
    />
    <Terrain />
    <Waterways />
    <Forest />
    <MountainRange center={[12.6 * WORLD_UNIT_SCALE, -7.3 * WORLD_UNIT_SCALE]} count={19} radius={8.1 * WORLD_UNIT_SCALE} height={7.5} color="#737a6b" />
    <MountainRange center={[38.5 * WORLD_UNIT_SCALE, 17.1 * WORLD_UNIT_SCALE]} count={22} radius={11 * WORLD_UNIT_SCALE} height={11.5} color="#788274" />
    <MountainRange center={[18 * WORLD_UNIT_SCALE, 24 * WORLD_UNIT_SCALE]} count={28} radius={18 * WORLD_UNIT_SCALE} height={8.5} color="#77816f" />
    <City onSelect={props.onSelect} />
    {WORLD_PLACES.map((place) => <PlaceMarker key={place.id} place={place} selected={place.id === props.selectedId} onClick={() => props.onSelect({
      kind: "place", id: place.id, name: place.name, region: place.region, blurb: place.blurb, x: place.x, z: place.z,
      facts: [place.kind === "capital" ? "Capital" : place.kind === "settlement" ? "Settlement" : "Landmark", place.region, "Marker follows the reference atlas"],
    })} />)}
    <PlayerRig target={props.target} onPosition={props.onPosition} enabled={props.controlsEnabled} />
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
      camera={{ position: [START.x, heightAt(START.x, START.z) + 8, START.z + 12], fov: 48, near: 0.1, far: 650 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      shadows
      onCreated={({ gl }) => { props.onCanvasReady(gl.domElement); props.onRendererMode(true); }}
    >
      <Suspense fallback={null}>
        <SceneContents props={props} canvasRef={canvasRef} />
      </Suspense>
    </Canvas>
  </WebGLErrorBoundary>;
}
