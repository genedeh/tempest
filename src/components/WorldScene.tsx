import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, memo, Suspense, useCallback, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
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
const RIVER_ROUTE = [
  mapToWorld(1470, 430), mapToWorld(1510, 610), mapToWorld(1560, 790),
  mapToWorld(1635, 930), mapToWorld(1740, 1035), mapToWorld(1835, 1100),
  mapToWorld(1910, 1215), mapToWorld(2010, 1370), mapToWorld(2110, 1530),
];
const MOUNTAIN_RANGES: Array<{ center: [number, number]; count: number; radius: number; height: number; color: string }> = [
  { center: [12.6 * WORLD_UNIT_SCALE, -7.3 * WORLD_UNIT_SCALE], count: 19, radius: 8.1 * WORLD_UNIT_SCALE, height: 7.5, color: "#737a6b" },
  { center: [38.5 * WORLD_UNIT_SCALE, 17.1 * WORLD_UNIT_SCALE], count: 22, radius: 11 * WORLD_UNIT_SCALE, height: 11.5, color: "#788274" },
  { center: [18 * WORLD_UNIT_SCALE, 24 * WORLD_UNIT_SCALE], count: 28, radius: 18 * WORLD_UNIT_SCALE, height: 8.5, color: "#77816f" },
];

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
        uvs[index * 2] = (col / cols) * 18;
        uvs[index * 2 + 1] = (row / rows) * 14;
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
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const pixels = context.createImageData(512, 512);
    let state = 0x4f1bbcdc;
    for (let y = 0; y < 512; y += 1) {
      for (let x = 0; x < 512; x += 1) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const macro = Math.sin(x * 0.042) * 3 + Math.cos(y * 0.035) * 3 + Math.sin((x + y) * 0.02) * 2;
        const grain = THREE.MathUtils.clamp(211 + macro + (state & 15) - 7, 0, 255);
        const index = (y * 512 + x) * 4;
        pixels.data[index] = grain;
        pixels.data[index + 1] = grain;
        pixels.data[index + 2] = grain;
        pixels.data[index + 3] = 255;
      }
    }
    context.putImageData(pixels, 0, 0);
    for (let blade = 0; blade < 1300; blade += 1) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const x = (state >>> 0) % 512;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const y = (state >>> 0) % 512;
      const length = 2 + ((state >>> 12) % 9);
      const shade = 170 + ((state >>> 20) % 64);
      context.strokeStyle = `rgba(${shade},${shade},${shade},0.09)`;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + length * 0.35, y - length);
      context.stroke();
    }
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
  const curve = new THREE.CatmullRomCurve3(RIVER_ROUTE.map((p) => new THREE.Vector3(p.x, 0, p.z)));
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

function distanceToRoute(x: number, z: number) {
  let nearest = Infinity;
  for (let index = 0; index < RIVER_ROUTE.length - 1; index += 1) {
    const start = RIVER_ROUTE[index];
    const end = RIVER_ROUTE[index + 1];
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const amount = THREE.MathUtils.clamp(((x - start.x) * dx + (z - start.z) * dz) / (dx * dx + dz * dz), 0, 1);
    nearest = Math.min(nearest, Math.hypot(x - start.x - dx * amount, z - start.z - dz * amount));
  }
  return nearest;
}

function GrassLayer() {
  const grass = useRef<THREE.InstancedMesh>(null);
  const tufts = useMemo(() => {
    const random = seeded(412709);
    const tones = ["#8ba85b", "#91a95c", "#718e4c", "#a0ac65", "#779957"];
    const result: Array<{ x: number; z: number; scale: number; color: string }> = [];
    let attempts = 0;
    while (result.length < 7600 && attempts < 24000) {
      attempts += 1;
      const x = CITY.x + (random() - 0.5) * 122;
      const z = CITY.z + (random() - 0.5) * 108;
      if (Math.hypot(x - CITY.x, z - CITY.z) < 14.2 * WORLD_UNIT_SCALE) continue;
      if (Math.hypot(x - LAKE.x, z - LAKE.z) < 10 * WORLD_UNIT_SCALE) continue;
      if (distanceToRoute(x, z) < 1.9 * WORLD_UNIT_SCALE) continue;
      const ground = heightAt(x, z);
      if (ground > 16) continue;
      result.push({ x, z, scale: 0.72 + random() * 0.62, color: tones[Math.floor(random() * tones.length)] });
    }
    return result;
  }, []);
  const geometry = useMemo(() => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let blade = 0; blade < 3; blade += 1) {
      const angle = blade * Math.PI / 3;
      const widthX = -Math.sin(angle) * 0.11;
      const widthZ = Math.cos(angle) * 0.11;
      const leanX = Math.cos(angle) * 0.07;
      const leanZ = Math.sin(angle) * 0.07;
      const offset = positions.length / 3;
      positions.push(-widthX, 0, -widthZ, widthX, 0, widthZ, leanX, 0.42 + blade * 0.025, leanZ);
      indices.push(offset, offset + 1, offset + 2);
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    result.setIndex(indices);
    result.computeVertexNormals();
    return result;
  }, []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.95 }), []);

  useEffect(() => {
    if (!grass.current) return;
    const object = new THREE.Object3D();
    tufts.forEach((tuft, index) => {
      object.position.set(tuft.x, heightAt(tuft.x, tuft.z) + 0.015, tuft.z);
      object.rotation.set(0, (index * 2.399) % (Math.PI * 2), 0);
      object.scale.set(tuft.scale, tuft.scale, tuft.scale);
      object.updateMatrix();
      grass.current?.setMatrixAt(index, object.matrix);
      grass.current?.setColorAt(index, new THREE.Color(tuft.color));
    });
    grass.current.instanceMatrix.needsUpdate = true;
    if (grass.current.instanceColor) grass.current.instanceColor.needsUpdate = true;
  }, [tufts]);

  return <instancedMesh ref={grass} args={[geometry, material, tufts.length]} />;
}

function Forest() {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const treeData = useMemo(() => {
    const random = seeded(801243);
    const trees: Array<{ x: number; z: number; scale: number; color: string }> = [];
    let attempts = 0;
    while (trees.length < 1100 && attempts < 7000) {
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
  const crownGeometry = useMemo(() => {
    const source = new THREE.IcosahedronGeometry(1, 0);
    const parts = [
      { x: 0, y: 0, z: 0, sx: 1, sy: 1.22, sz: 1 },
      { x: -0.62, y: -0.14, z: 0.06, sx: 0.78, sy: 0.9, sz: 0.84 },
      { x: 0.63, y: -0.1, z: -0.07, sx: 0.8, sy: 0.94, sz: 0.82 },
    ];
    const positions: number[] = [];
    const indices: number[] = [];
    parts.forEach((part) => {
      const geometry = source.clone();
      geometry.scale(part.sx, part.sy, part.sz);
      geometry.translate(part.x, part.y, part.z);
      const position = geometry.getAttribute("position");
      const index = geometry.getIndex();
      const offset = positions.length / 3;
      for (let i = 0; i < position.count; i += 1) positions.push(position.getX(i), position.getY(i), position.getZ(i));
      if (index) for (let i = 0; i < index.count; i += 1) indices.push(index.getX(i) + offset);
      geometry.dispose();
    });
    source.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  useEffect(() => {
    if (!trunk.current || !crown.current) return;
    const object = new THREE.Object3D();
    treeData.forEach((tree, index) => {
      const ground = heightAt(tree.x, tree.z);
      object.position.set(tree.x, ground + 1.65 * tree.scale, tree.z);
      object.rotation.set(0, 0, 0);
      object.scale.set(tree.scale, tree.scale, tree.scale);
      object.updateMatrix();
      trunk.current?.setMatrixAt(index, object.matrix);
      object.position.set(tree.x, ground + 4.3 * tree.scale, tree.z);
      object.scale.set(tree.scale * 1.35, tree.scale * 1.8, tree.scale * 1.35);
      object.rotation.set(0, (index % 5) * 0.4, (index % 3 - 1) * 0.08);
      object.updateMatrix();
      crown.current?.setMatrixAt(index, object.matrix);
      crown.current?.setColorAt(index, new THREE.Color(tree.color));
    });
    trunk.current.instanceMatrix.needsUpdate = true;
    crown.current.instanceMatrix.needsUpdate = true;
    if (crown.current.instanceColor) crown.current.instanceColor.needsUpdate = true;
  }, [treeData]);

  return <group>
    <instancedMesh ref={trunk} args={[trunkGeometry, new THREE.MeshStandardMaterial({ color: "#69513a", roughness: 0.95 }), treeData.length]} />
    <instancedMesh ref={crown} args={[crownGeometry, new THREE.MeshStandardMaterial({ color: "#5c945a", roughness: 0.9 }), treeData.length]} />
  </group>;
}

function MountainRange({ center, count, radius, height, color }: { center: [number, number]; count: number; radius: number; height: number; color: string }) {
  const rock = useRef<THREE.InstancedMesh>(null);
  const snow = useRef<THREE.InstancedMesh>(null);
  const peaks = useMemo(() => {
    const random = seeded(Math.round((center[0] + 90) * 782 + (center[1] + 90) * 151));
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const x = center[0] + Math.cos(angle) * radius * (0.46 + random() * 0.54);
      const z = center[1] + Math.sin(angle) * radius * (0.42 + random() * 0.58);
      return { x, z, h: height * (0.66 + random() * 0.8), r: height * (0.36 + random() * 0.2), sides: 5 + Math.floor(random() * 3) };
    });
  }, [center, count, height, radius]);
  const rockGeometry = useMemo(() => new THREE.ConeGeometry(1, 1, 6), []);
  const snowGeometry = useMemo(() => new THREE.ConeGeometry(1, 1, 6), []);
  const rockMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: 1 }), []);
  const snowMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e6e5d6", flatShading: true, roughness: 1 }), []);

  useEffect(() => {
    if (!rock.current || !snow.current) return;
    const object = new THREE.Object3D();
    const capPeaks = peaks.filter((peak) => peak.h > height * 0.85);
    peaks.forEach((peak, index) => {
      const ground = heightAt(peak.x, peak.z) - 0.1;
      object.position.set(peak.x, ground + peak.h * 0.34, peak.z);
      object.scale.set(peak.r, peak.h, peak.r);
      object.rotation.set(0, index * 0.57, 0);
      object.updateMatrix();
      rock.current?.setMatrixAt(index, object.matrix);
      rock.current?.setColorAt(index, new THREE.Color(index % 3 === 0 ? "#879080" : color));
    });
    capPeaks.forEach((peak, index) => {
      const ground = heightAt(peak.x, peak.z) - 0.1;
      object.position.set(peak.x, ground + peak.h * 0.74, peak.z);
      object.scale.set(peak.r * 0.32, peak.h * 0.35, peak.r * 0.32);
      object.rotation.set(0, index * 0.57, 0);
      object.updateMatrix();
      snow.current?.setMatrixAt(index, object.matrix);
    });
    // oxlint-disable-next-line react/immutability -- InstancedMesh matrices are mutable renderer state owned by this component.
    snow.current.count = capPeaks.length;
    rock.current.instanceMatrix.needsUpdate = true;
    snow.current.instanceMatrix.needsUpdate = true;
    if (rock.current.instanceColor) rock.current.instanceColor.needsUpdate = true;
  }, [color, height, peaks]);

  return <group>
    <instancedMesh ref={rock} args={[rockGeometry, rockMaterial, peaks.length]} />
    <instancedMesh ref={snow} args={[snowGeometry, snowMaterial, peaks.length]} />
  </group>;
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

function CityHomes() {
  const walls = useRef<THREE.InstancedMesh>(null);
  const roofs = useRef<THREE.InstancedMesh>(null);
  const doors = useRef<THREE.InstancedMesh>(null);
  const homes = useMemo(() => Array.from({ length: 21 }, (_, index) => {
    const angle = index * 2.399;
    const radius = 4.4 + (index % 4) * 0.6;
    const offsetX = Math.cos(angle) * radius;
    const offsetZ = Math.sin(angle) * radius;
    return {
      x: CITY.x + offsetX * WORLD_UNIT_SCALE,
      z: CITY.z + offsetZ * WORLD_UNIT_SCALE,
      width: (1 + (index % 3) * 0.15) * WORLD_UNIT_SCALE,
      depth: (0.9 + (index % 2) * 0.2) * WORLD_UNIT_SCALE,
      height: (1.05 + (index % 3) * 0.18) * WORLD_UNIT_SCALE,
      color: index % 2 ? "#d6c29a" : "#c7b28a",
      roof: index % 3 ? "#956046" : "#5f7868",
      rotation: Math.PI / 4 + index * 0.1,
    };
  }), []);
  const wallGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const roofGeometry = useMemo(() => new THREE.ConeGeometry(1, 1, 4), []);
  const doorGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const wallMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), []);
  const roofMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.87 }), []);
  const doorMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a8824c", roughness: 1 }), []);

  useEffect(() => {
    if (!walls.current || !roofs.current || !doors.current) return;
    const object = new THREE.Object3D();
    homes.forEach((home, index) => {
      const ground = heightAt(home.x, home.z);
      object.position.set(home.x, ground + home.height / 2, home.z);
      object.rotation.set(0, 0, 0);
      object.scale.set(home.width, home.height, home.depth);
      object.updateMatrix();
      walls.current?.setMatrixAt(index, object.matrix);
      walls.current?.setColorAt(index, new THREE.Color(home.color));

      object.position.set(home.x, ground + home.height + 0.35 * WORLD_UNIT_SCALE, home.z);
      object.rotation.set(0, home.rotation, 0);
      object.scale.set(Math.max(home.width, home.depth) * 0.75, 0.72 * WORLD_UNIT_SCALE, Math.max(home.width, home.depth) * 0.75);
      object.updateMatrix();
      roofs.current?.setMatrixAt(index, object.matrix);
      roofs.current?.setColorAt(index, new THREE.Color(home.roof));

      object.position.set(home.x, ground + 0.05 * WORLD_UNIT_SCALE, home.z + home.depth / 2 + 0.04 * WORLD_UNIT_SCALE);
      object.rotation.set(0, 0, 0);
      object.scale.set(home.width * 0.52, 0.08 * WORLD_UNIT_SCALE, 0.08 * WORLD_UNIT_SCALE);
      object.updateMatrix();
      doors.current?.setMatrixAt(index, object.matrix);
    });
    walls.current.instanceMatrix.needsUpdate = true;
    roofs.current.instanceMatrix.needsUpdate = true;
    doors.current.instanceMatrix.needsUpdate = true;
    if (walls.current.instanceColor) walls.current.instanceColor.needsUpdate = true;
    if (roofs.current.instanceColor) roofs.current.instanceColor.needsUpdate = true;
  }, [homes]);

  return <group>
    <instancedMesh ref={walls} args={[wallGeometry, wallMaterial, homes.length]} />
    <instancedMesh ref={roofs} args={[roofGeometry, roofMaterial, homes.length]} />
    <instancedMesh ref={doors} args={[doorGeometry, doorMaterial, homes.length]} />
  </group>;
}

function CityTrees() {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const leftCrown = useRef<THREE.InstancedMesh>(null);
  const rightCrown = useRef<THREE.InstancedMesh>(null);
  const topCrown = useRef<THREE.InstancedMesh>(null);
  const trees = useMemo(() => [
    [-6.5, -2.4], [-6.1, 3.2], [6.8, 3.1], [6.2, -3.3], [-1.3, 6.5], [2.2, -6.2],
  ].map(([x, z], index) => ({
    x: CITY.x + x * WORLD_UNIT_SCALE,
    z: CITY.z + z * WORLD_UNIT_SCALE,
    scale: 0.92 + (index % 3) * 0.17,
  })), []);
  const trunkGeometry = useMemo(() => new THREE.CylinderGeometry(0.18, 0.31, 3.3, 8), []);
  const crownGeometry = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  const trunkMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#69513a", roughness: 0.95 }), []);
  const leftMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4f8250", roughness: 0.9 }), []);
  const rightMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#609357", roughness: 0.9 }), []);
  const topMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#568b50", roughness: 0.9 }), []);

  useEffect(() => {
    if (!trunk.current || !leftCrown.current || !rightCrown.current || !topCrown.current) return;
    const object = new THREE.Object3D();
    trees.forEach((tree, index) => {
      const ground = heightAt(tree.x, tree.z);
      object.position.set(tree.x, ground + 1.65 * tree.scale, tree.z);
      object.scale.setScalar(tree.scale);
      object.rotation.set(0, 0, 0);
      object.updateMatrix();
      trunk.current?.setMatrixAt(index, object.matrix);

      object.position.set(tree.x - 0.72 * tree.scale, ground + 4.25 * tree.scale, tree.z);
      object.scale.setScalar(tree.scale * 1.2);
      object.updateMatrix();
      leftCrown.current?.setMatrixAt(index, object.matrix);

      object.position.set(tree.x + 0.78 * tree.scale, ground + 4.32 * tree.scale, tree.z - 0.12 * tree.scale);
      object.scale.setScalar(tree.scale * 1.25);
      object.updateMatrix();
      rightCrown.current?.setMatrixAt(index, object.matrix);

      object.position.set(tree.x, ground + 4.65 * tree.scale, tree.z + 0.1 * tree.scale);
      object.scale.setScalar(tree.scale * 1.45);
      object.updateMatrix();
      topCrown.current?.setMatrixAt(index, object.matrix);
    });
    for (const mesh of [trunk.current, leftCrown.current, rightCrown.current, topCrown.current]) mesh.instanceMatrix.needsUpdate = true;
  }, [trees]);

  return <group>
    <instancedMesh ref={trunk} args={[trunkGeometry, trunkMaterial, trees.length]} />
    <instancedMesh ref={leftCrown} args={[crownGeometry, leftMaterial, trees.length]} />
    <instancedMesh ref={rightCrown} args={[crownGeometry, rightMaterial, trees.length]} />
    <instancedMesh ref={topCrown} args={[crownGeometry, topMaterial, trees.length]} />
  </group>;
}

function City({ onSelect }: { onSelect: (selection: SceneSelection) => void }) {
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
    <CityHomes />
    <CityTrees />
    <CityNpc x={CITY.x - 1.6 * WORLD_UNIT_SCALE} z={CITY.z + 2.7 * WORLD_UNIT_SCALE} color="#567d53" onClick={() => onSelect({ kind: "npc", id: "rigurd", name: "Rigurd", region: "Goblin chief", blurb: "One of Tempest's early community leaders, helping organize the goblin settlement as it grows into a city.", x: CITY.x - 1.6 * WORLD_UNIT_SCALE, z: CITY.z + 2.7 * WORLD_UNIT_SCALE, facts: ["Hobgoblin", "Community leader", "Jura-Tempest"] })} />
    <CityNpc x={CITY.x + 1.2 * WORLD_UNIT_SCALE} z={CITY.z + 3.2 * WORLD_UNIT_SCALE} color="#bd7784" onClick={() => onSelect({ kind: "npc", id: "shuna", name: "Shuna", region: "Ogre princess", blurb: "A skilled craftswoman and member of Rimuru's early inner circle, often associated with the city's domestic arts and design.", x: CITY.x + 1.2 * WORLD_UNIT_SCALE, z: CITY.z + 3.2 * WORLD_UNIT_SCALE, facts: ["Ogre / kijin", "Craft and civic life", "Jura-Tempest"] })} />
    <CityNpc x={CITY.x + 3.9 * WORLD_UNIT_SCALE} z={CITY.z - 0.8 * WORLD_UNIT_SCALE} color="#8d7657" onClick={() => onSelect({ kind: "npc", id: "kaijin", name: "Kaijin", region: "Dwarf artisan", blurb: "A veteran dwarf craftsman whose technical knowledge helps establish workshops and skilled trades in Tempest.", x: CITY.x + 3.9 * WORLD_UNIT_SCALE, z: CITY.z - 0.8 * WORLD_UNIT_SCALE, facts: ["Dwarf", "Smith and artisan", "Jura-Tempest"] })} />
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
  const pitch = useRef(0.67);
  const distance = useRef(8.5);
  const turnRate = 1.8;
  const lookRate = 1.05;
  useEffect(() => {
    const ground = heightAt(START.x, START.z);
    avatar.current?.position.set(START.x, ground, START.z);
    const horizontal = distance.current * Math.cos(pitch.current);
    const vertical = distance.current * Math.sin(pitch.current);
    camera.position.set(START.x, ground + 1.05 + vertical, START.z + horizontal);
    camera.lookAt(START.x + 1.2, ground + 1.02, START.z);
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
      distance.current = THREE.MathUtils.clamp(distance.current + event.deltaY * 0.012, 6.2, 15.5);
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
      nextX + Math.cos(yaw.current) * 1.2,
      ground + 1.02,
      nextZ - Math.sin(yaw.current) * 1.2,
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
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-left={-78}
      shadow-camera-right={78}
      shadow-camera-top={62}
      shadow-camera-bottom={-62}
      shadow-camera-far={300}
      shadow-bias={-0.00025}
    />
    <Terrain />
    <Waterways />
    <GrassLayer />
    <Forest />
    {MOUNTAIN_RANGES.map((range, index) => <MountainRange key={index} {...range} />)}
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

export const WorldScene = memo(function WorldScene(props: WorldSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { onRendererMode } = props;
  const failed = useCallback(() => onRendererMode(false), [onRendererMode]);
  const fallback = useMemo(() => <WorldFallback onSelect={props.onSelect} />, [props.onSelect]);
  return <WebGLErrorBoundary fallback={fallback} onFail={failed}>
    <Canvas
      camera={{ position: [START.x, heightAt(START.x, START.z) + 8, START.z + 12], fov: 48, near: 0.1, far: 650 }}
      dpr={[1, 1.2]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      shadows
      onCreated={({ gl }) => { props.onCanvasReady(gl.domElement); props.onRendererMode(true); }}
    >
      <Suspense fallback={null}>
        <SceneContents props={props} canvasRef={canvasRef} />
      </Suspense>
    </Canvas>
  </WebGLErrorBoundary>;
});
