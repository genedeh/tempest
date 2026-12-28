/**
 * Regional anchors transcribed from the public Tensura Map community project.
 * Coordinates are in the source map's 2641 x 2035 pixel space so the atlas,
 * 3D placements, and map-click spawns share one coordinate system.
 */
export const MAP_WIDTH = 2641;
export const MAP_HEIGHT = 2035;
export const WORLD_SCALE = 0.045;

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

export function heightAt(x: number, z: number) {
  const undulation = Math.sin(x * 0.12) * 0.24 + Math.cos(z * 0.15) * 0.2 + Math.sin((x + z) * 0.07) * 0.16;
  const ridge = (cx: number, cz: number, rx: number, rz: number, height: number) => {
    const dx = (x - cx) / rx;
    const dz = (z - cz) / rz;
    return Math.exp(-(dx * dx + dz * dz) * 1.5) * height;
  };
  return 0.26 + undulation
    + ridge(12.6, -7.3, 6, 4, 3.9)
    + ridge(38.5, 17.1, 6, 7, 5.8)
    + ridge(18, 24, 15, 7, 3.2)
    + ridge(-29, -10, 11, 7, 2.8);
}
