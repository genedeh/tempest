/**
 * Regional anchors transcribed from the public Tensura Map community project.
 * Coordinates are in the source map's 2641 x 2035 pixel space so the atlas,
 * 3D placements, and map-click spawns share one coordinate system.
 */
export const MAP_WIDTH = 2641;
export const MAP_HEIGHT = 2035;
// 9 cm per atlas pixel keeps the named places in their source-map positions
// while giving the walkable region room for human-scale towns and terrain.
export const WORLD_SCALE = 0.09;

export type PlaceKind = "capital" | "settlement" | "landmark";

export interface WorldPlace {
  id: string;
  name: string;
  kind: PlaceKind;
  x: number;
  z: number;
  blurb: string;
  region: string;
}

const sourcePlaces: Array<Omit<WorldPlace, "x" | "z"> & { mapX: number; mapY: number }> = [
  { id: "lune", name: "Lune", kind: "capital", mapX: 900, mapY: 930, region: "Western Nations", blurb: "A major western city in the federation of human nations." },
  { id: "rimuru-city", name: "Rimuru City", kind: "capital", mapX: 1670, mapY: 1120, region: "Jura-Tempest Federation", blurb: "The forest capital founded by Rimuru, close to the Sealed Cave and Lake Siss." },
  { id: "nasca", name: "Imperial Capital Nasca", kind: "capital", mapX: 2070, mapY: 730, region: "Eastern Empire", blurb: "The seat of the large eastern empire." },
  { id: "dwargon-gate", name: "Dwargon Gate", kind: "capital", mapX: 1840, mapY: 880, region: "Dwargon", blurb: "The mountain kingdom's gateway and trade approach." },
  { id: "amrita", name: "Amrita", kind: "capital", mapX: 2280, mapY: 1000, region: "Eastern Continent", blurb: "A distant eastern city recorded on the regional atlas." },
  { id: "forgotten-dragon-city", name: "City of the Forgotten Dragon", kind: "capital", mapX: 2070, mapY: 1240, region: "Eastern Continent", blurb: "A remote city associated with the forgotten dragon." },
  { id: "laura", name: "Laura", kind: "capital", mapX: 1960, mapY: 1325, region: "Eastern Continent", blurb: "A southern city on the eastern side of the regional map." },
  { id: "jia", name: "Jia", kind: "capital", mapX: 1670, mapY: 1480, region: "Southern Continent", blurb: "A southern city beyond the Jura forest and mountain country." },
  { id: "elmine-sarion", name: "Elmine Sarion", kind: "capital", mapX: 1395, mapY: 1360, region: "Sorcerous Dynasty of Sarion", blurb: "A city in the elven dynasty south of the Jura region." },
  { id: "londo", name: "Londo", kind: "capital", mapX: 1500, mapY: 1050, region: "Western Nations", blurb: "A western city on the approach to the Great Jura Forest." },
  { id: "marris", name: "Marris", kind: "capital", mapX: 1455, mapY: 870, region: "Western Nations", blurb: "A northern city on the western side of the central region." },
  { id: "frost-palace", name: "Frost Palace", kind: "capital", mapX: 1200, mapY: 320, region: "Ice Continent", blurb: "A northern palace in the frozen realm." },
  { id: "el-dorado", name: "Golden City of El Dorado", kind: "capital", mapX: 800, mapY: 1565, region: "El Dorado", blurb: "A wealthy city in the southwest." },

  { id: "tengu-village", name: "Tengu Village", kind: "settlement", mapX: 1638, mapY: 1252, region: "Khusha Mountains", blurb: "A tengu settlement high in the mountain country south of Tempest." },
  { id: "ogre-village", name: "Ogre Village", kind: "settlement", mapX: 1780, mapY: 1190, region: "Great Jura Forest", blurb: "An ogre settlement in the forest south-east of Rimuru City." },
  { id: "treant-village", name: "Treant Village", kind: "settlement", mapX: 1957, mapY: 1100, region: "Great Jura Forest", blurb: "A treant community near the eastern forest routes." },
  { id: "gozu-mezu", name: "Gozu and Mezu Villages", kind: "settlement", mapX: 1990, mapY: 1020, region: "Great Jura Forest", blurb: "Twin settlements on the forest's eastern side." },
  { id: "migam-earldom", name: "Migam Earldom", kind: "settlement", mapX: 1540, mapY: 930, region: "Western Nations", blurb: "An earldom on the western approach to the forest." },
  { id: "muller-march", name: "Muller March", kind: "settlement", mapX: 1465, mapY: 980, region: "Western Nations", blurb: "A marchland bordering the western Jura routes." },
  { id: "guratol-county", name: "Guratol County", kind: "settlement", mapX: 1224, mapY: 1010, region: "Western Nations", blurb: "A county in the western lands." },

  { id: "sealed-cave", name: "Sealed Cave", kind: "landmark", mapX: 1660, mapY: 1060, region: "Great Jura Forest", blurb: "The cave where Veldora was sealed and where Rimuru first awakened in the other world." },
  { id: "lake-siss", name: "Lake Siss", kind: "landmark", mapX: 1835, mapY: 1100, region: "Great Jura Forest", blurb: "A forest lake beside marshland and limestone caverns." },
  { id: "khusha-mountains", name: "Khusha Mountains", kind: "landmark", mapX: 1600, mapY: 1180, region: "Southern Jura", blurb: "A rugged range south of Tempest, with high peaks and tengu country." },
  { id: "scorching-god-mountain", name: "Scorching God Mountain", kind: "landmark", mapX: 2088, mapY: 680, region: "Eastern Continent", blurb: "A volcanic landmark in the far east." },
  { id: "dragons-den", name: "Dragon's Den", kind: "landmark", mapX: 1720, mapY: 650, region: "Northern Jura", blurb: "A remote landmark in the northern forest and mountain country." },
  { id: "charybdis-cave", name: "Charybdis Cave", kind: "landmark", mapX: 1925, mapY: 990, region: "Great Jura Forest", blurb: "A cave landmark east of Rimuru City." },
  { id: "divine-tree", name: "Divine Tree", kind: "landmark", mapX: 1402, mapY: 1435, region: "Sarion", blurb: "The great tree landmark associated with the Sorcerous Dynasty of Sarion." },
  { id: "ulgr-nature-park", name: "Ulgr Nature Park", kind: "landmark", mapX: 1460, mapY: 1500, region: "Sarion", blurb: "A protected natural area in Sarion's southern lands." },
  { id: "heaven-tower", name: "Heaven Tower", kind: "landmark", mapX: 330, mapY: 1170, region: "Western Continent", blurb: "A tower landmark far west of the Jura region." },
  { id: "magic-tower", name: "Magic Tower", kind: "landmark", mapX: 1138, mapY: 1355, region: "Western Continent", blurb: "A tower in the southern western lands." },
  { id: "barren-lands", name: "Barren Lands", kind: "landmark", mapX: 509, mapY: 940, region: "Western Continent", blurb: "A stark and sparsely vegetated expanse in the west." },
];

export const WORLD_PLACES: WorldPlace[] = sourcePlaces.map(({ mapX, mapY, ...place }) => ({
  ...place,
  x: (mapX - MAP_WIDTH / 2) * WORLD_SCALE,
  z: (MAP_HEIGHT / 2 - mapY) * WORLD_SCALE,
}));

export const placeById = (id: string) => WORLD_PLACES.find((place) => place.id === id);

export function mapToWorld(mapX: number, mapY: number) {
  return {
    x: (mapX - MAP_WIDTH / 2) * WORLD_SCALE,
    z: (MAP_HEIGHT / 2 - mapY) * WORLD_SCALE,
  };
}

export function worldToMap(x: number, z: number) {
  return {
    x: x / WORLD_SCALE + MAP_WIDTH / 2,
    y: MAP_HEIGHT / 2 - z / WORLD_SCALE,
  };
}

function lattice(x: number, z: number) {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function valueNoise(x: number, z: number) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const tx = x - x0;
  const tz = z - z0;
  const sx = tx * tx * (3 - 2 * tx);
  const sz = tz * tz * (3 - 2 * tz);
  const a = lattice(x0, z0) * (1 - sx) + lattice(x0 + 1, z0) * sx;
  const b = lattice(x0, z0 + 1) * (1 - sx) + lattice(x0 + 1, z0 + 1) * sx;
  return a * (1 - sz) + b * sz;
}

export function heightAt(x: number, z: number) {
  const scale = WORLD_SCALE / 0.045;
  const broad = (valueNoise(x * 0.013 / scale, z * 0.013 / scale) - 0.5) * 3.4 * scale;
  const rolling = (valueNoise(x * 0.043 / scale + 18, z * 0.043 / scale - 11) - 0.5) * 1.5 * scale;
  const detail = (valueNoise(x * 0.16 - 7, z * 0.16 + 5) - 0.5) * 0.28;
  const ridge = (cx: number, cz: number, rx: number, rz: number, height: number) => {
    const dx = (x - cx) / rx;
    const dz = (z - cz) / rz;
    const envelope = Math.exp(-(dx * dx + dz * dz) * 1.5);
    const roughness = 0.78 + valueNoise(x * 0.11 / scale + cx, z * 0.11 / scale + cz) * 0.44;
    return envelope * height * roughness;
  };
  return 1.2 + broad + rolling + detail
    + ridge(25.2, -14.6, 12, 8, 7.8)
    + ridge(77, 34.2, 12, 14, 11.6)
    + ridge(36, 48, 30, 14, 6.4)
    + ridge(-58, -20, 22, 14, 5.6);
}
