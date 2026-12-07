// Original 16-pixel materials. The first row of each tile is its visual top.
// Grass and soil carry their own colours. All other tiles modulate the face tint.
export const TILE = Object.freeze({
  plain: 0, grass: 1, soil: 2, stone: 3, wood: 4, ice: 5,
  crumble: 6, hazard: 7, fabric: 8, skin: 9, metal: 10,
  jumpBoost: 11, speedBoost: 12, fading: 13,
  beatRed: 14, beatBlue: 15, switch: 16, bridge: 17,
  conveyorNorth: 18, conveyorEast: 19, conveyorSouth: 20, conveyorWest: 21,
  rotor: 22, updraft: 23, piston: 24, lowGravity: 25
});
export const TILE_SIZE = 16;
export const ATLAS_SIZE = 64;
export const ATLAS_HEIGHT = 128;
export const TILE_COUNT = (ATLAS_SIZE / TILE_SIZE) * (ATLAS_HEIGHT / TILE_SIZE);
export const ATLAS = new Uint8Array(ATLAS_SIZE * ATLAS_HEIGHT * 4).fill(255);
export const TILE_AVERAGE = new Uint8Array(TILE_COUNT * 3);

export function tileOffset(tile, x, y) {
  const column = (tile & 3) * TILE_SIZE + (x & 15);
  const row = (tile >> 2) * TILE_SIZE + (y & 15);
  return (row * ATLAS_SIZE + column) * 4;
}

export function tileColor(tile, x, y) {
  const i = tileOffset(tile, x, y);
  return (ATLAS[i] << 16) | (ATLAS[i + 1] << 8) | ATLAS[i + 2];
}

// Run once at import. Strokes are small rectangles, addressed in source texels.
// Rectangles crossing an edge wrap within the tile, so repeating faces have no seam.
function pixel(tile, x, y, rgb) {
  const i = tileOffset(tile, x, y);
  ATLAS[i] = rgb >> 16;
  ATLAS[i + 1] = (rgb >> 8) & 255;
  ATLAS[i + 2] = rgb & 255;
}

function rects(tile, rgb, strokes) {
  for (const [left, top, width, height = 1] of strokes) {
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++) pixel(tile, x, y, rgb);
    }
  }
}

function fill(tile, colour) {
  rects(tile, colour, [[0, 0, 16, 16]]);
}

function grass() {
  const t = TILE.grass;
  fill(t, 0x85ca69);
  rects(t, 0x75bb64, [[0,0,3],[0,1,1],[6,1,3],[9,2,3],[9,3,2],[3,4,3],[4,5,3],[12,5,5],[13,6,2],[1,8,3],[5,9,4],[6,10,2],[11,11,3],[10,12,3],[0,13,3],[3,14,2],[14,15,2]]);
  rects(t, 0x66ac5b, [[8,2,2],[4,5,2],[14,6,2],[1,9,1],[2,8,1],[7,10,2],[11,12,2],[3,15,2]]);
  rects(t, 0x96d571, [[3,1,2],[2,2,2],[12,2,3],[11,3,1],[0,5,2],[7,6,2],[6,7,3],[12,8,2],[11,9,2],[3,11,2],[0,12,2],[8,14,3],[9,13,2]]);
  rects(t, 0xa9df7d, [[3,1,1],[13,2,2],[7,6,2],[12,8,1],[4,11,1],[9,13,1]]);
}

function soil() {
  const t = TILE.soil;
  fill(t, 0xaf7a51);
  rects(t, 0x9a694b, [[1,5,3],[9,6,3],[8,7,2],[13,8,3],[2,9,4],[0,12,2],[9,12,4],[8,13,2],[4,14,3],[14,15,2]]);
  rects(t, 0xc28a59, [[4,6,3],[3,7,2],[12,6,2],[7,9,2],[6,10,3],[12,11,3],[2,13,2],[11,15,3]]);
  rects(t, 0x855e47, [[2,6,2],[8,8,2],[4,10,2],[15,9,1],[11,13,2],[5,15,2]]);
  rects(t, 0xd19b69, [[4,6,2],[8,9,1],[13,11,2],[2,13,1]]);
  // Turf lip and overhanging roots, slightly irregular on the vertical faces.
  const hem = [2,3,3,5,4,2,2,3,2,4,4,3,2,3,4,2];
  for (let x = 0; x < hem.length; x++) {
    rects(t, 0x73b763, [[x,0,1,hem[x]]]);
    pixel(t, x, hem[x] - 1, 0x5b9952);
    pixel(t, x, hem[x], 0x886849);
    pixel(t, x, 0, 0x89c96c);
  }
  rects(t, 0x9bd777, [[1,0,2],[9,0,2],[14,0,1]]);
  rects(t, 0x86c66c, [[2,1,2],[7,1,1],[10,1,1],[14,1,1]]);
}

function stone() {
  const t = TILE.stone;
  fill(t, 0xeaeaea);
  rects(t, 0xdadada, [[0,0,3],[0,1,2],[6,2,4],[5,3,2],[12,4,3],[9,6,3],[8,7,3],[1,8,3],[2,9,4],[12,10,5],[13,11,2],[4,12,3],[5,13,4],[10,15,3]]);
  rects(t, 0xcacaca, [[7,2,3],[12,5,2],[2,9,3],[6,13,2],[14,11,2]]);
  rects(t, 0xf7f7f7, [[1,2,3],[11,1,2],[9,4,2],[4,6,4],[10,8,2],[0,10,2],[10,12,2],[1,14,4]]);
}

function wood() {
  const t = TILE.wood;
  fill(t, 0xf1f1f1);
  rects(t, 0xe7e7e7, [[0,5,16,5],[0,13,16,2]]);
  rects(t, 0xadadad, [[0,4,16],[0,11,16],[0,15,16],[6,0,1,4],[13,5,1,6],[2,12,1,3]]);
  rects(t, 0xfbfbfb, [[0,5,13],[14,5,2],[3,12,13],[0,12,2],[7,0,8],[2,2,3],[6,8,6]]);
  rects(t, 0xd6d6d6, [[0,1,3],[8,2,3],[10,1,3],[2,6,6],[7,7,4],[0,9,3],[8,10,3],[5,13,5],[11,14,3]]);
  rects(t, 0xbebebe, [[3,7,3],[2,8,1],[6,8,1],[3,9,3],[10,2,2],[6,13,3]]);
}

function ice() {
  const t = TILE.ice;
  fill(t, 0xe3e3e3);
  // Three cuts of polished ice, with lighter edges and a broad quiet area.
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const diagonal = (x + y) & 15;
      if (diagonal === 5 || diagonal === 6) pixel(t,x,y,0xcacaca);
      if (diagonal === 4) pixel(t,x,y,0xfdfdfd);
      if (diagonal === 3 && ((x + 3) & 15) < 9) pixel(t,x,y,0xf5f5f5);
      if (diagonal === 12 && x >= 7 && x <= 12) pixel(t,x,y,0xf9f9f9);
    }
  }
  rects(t, 0xffffff, [[1,10,2],[2,9,1],[11,12,2],[12,11,1]]);
}

function crumble() {
  const t = TILE.crumble;
  fill(t, 0xf1f1f1);
  rects(t, 0xdcdcdc, [[0,2,3],[2,3,2],[12,1,3],[6,1,2],[1,8,3],[11,7,3],[12,8,3],[4,14,3],[13,13,4]]);
  rects(t, 0xfbfbfb, [[7,1,2],[5,3,2],[5,4,1],[7,6,2],[9,8,2],[10,10,2],[10,13,2],[12,14,2],[3,8,2],[2,9,1]]);
  // A branching cut, not a repeating parallel warning stripe.
  rects(t, 0x929292, [[8,0,2],[7,1,2],[7,2,2],[6,3,2],[5,4,2],[6,5,3],[8,6,2],[8,7,2],[9,8,3],[10,9,2],[9,10,2],[9,11,2],[8,12,2],[9,13,3],[11,14,2],[12,15,2],[5,6,2],[4,7,2],[3,8,1],[1,9,2],[0,10,2],[11,8,2],[13,7,2],[15,6,1]]);
  rects(t, 0x727272, [[8,0,1],[7,2,1],[6,3,1],[5,4,1],[7,5,1],[8,7,1],[9,8,2],[10,9,1],[9,11,1],[9,13,1],[12,15,1],[4,7,1],[1,9,1],[13,7,1]]);
}

function hazard() {
  const t = TILE.hazard;
  const colours = [0x777777,0x838383,0x888888,0x999999,0xf6f6f6,0xffffff,0xf8f8f8,0xf0f0f0];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const band = (x + y) & 7;
      pixel(t,x,y,colours[band]);
    }
  }
}

function character() {
  fill(TILE.fabric, 0xf4f4f4);
  rects(TILE.fabric, 0xe8e8e8, [[0,3,3],[8,2,2],[12,6,3],[4,7,4],[7,8,3],[1,11,3],[10,13,3],[15,15,2]]);
  rects(TILE.fabric, 0xfefefe, [[3,3,2],[7,5,3],[13,8,2],[4,12,2],[9,15,3]]);
  fill(TILE.skin, 0xfafafa);
  rects(TILE.skin, 0xf3f3f3, [[1,1,2],[11,3,2],[6,7,2],[14,9,2],[2,11,2],[9,13,2]]);
  rects(TILE.skin, 0xffffff, [[4,2,2],[8,6,2],[11,10,2],[3,13,2]]);
  fill(TILE.metal, 0xefefef);
  rects(TILE.metal, 0xf8f8f8, [[0,1,16],[1,0,1,16],[3,4,2],[12,4,2],[3,13,2],[12,13,2]]);
  rects(TILE.metal, 0xd0d0d0, [[0,15,16],[15,0,1,15],[3,3,2],[12,3,2],[3,12,2],[12,12,2]]);
}

// Top faces map image up to world -Z. Independent silhouettes distinguish both beat
// colours and positive/negative belts, even when a player cannot distinguish hues.
// '#' is the enamel symbol; '+' is an exposed highlight. No per-frame drawing.
const stamps = {
  jumpBoost: [
    '.....##.....', '....####....', '...######...', '..###..###..',
    '.###.##.###.', '.....##.....', '.....##.....', '....++++....',
    '..########..', '....####....', '..########..', '............'
  ],
  speedBoost: [
    '.......++...', '......##....', '..##..###...', '...##..###..',
    '++..##..###.', '.....##..###', '....##..###.', '.++##..###..',
    '..##..###...', '......##....', '.++++.......', '............'
  ],
  fading: [
    '.####.......', '.####..##...', '.####..##...', '.####.......',
    '.......##...', '..###..##..#', '..###.......', '..###..##...',
    '.......##...', '...##.......', '...##.+..#..', '.....++.....'
  ],
  beatRed: [
    '.....##.....', '....####....', '...##++##...', '..##++++##..',
    '.##++++++##.', '##++++++++##', '##++++++++##', '.##++++++##.',
    '..##++++##..', '...##++##...', '....####....', '.....##.....'
  ],
  beatBlue: [
    '.......####.', '.......####.', '.......#++#.', '.......####.',
    '.......####.', '............', '............', '.####.......',
    '.####.......', '.#++#.......', '.####.......', '.####.......'
  ],
  switch: [
    '...++++++...', '..########..', '..#++++++#..', '..#++++++#..',
    '..########..', '...######...', '.....++.....', '.##......##.',
    '.##......##.', '.##########.', '..########..', '............'
  ],
  bridge: [
    '..##....##..', '..########..', '..#+....+#..', '..##....##..',
    '..########..', '..#+....+#..', '..##....##..', '..########..',
    '..#+....+#..', '..##....##..', '..########..', '..##....##..'
  ],
  conveyorNorth: [
    '.....##.....', '....####....', '...######...', '..###..###..',
    '.###....###.', '.++..##..++.', '....####....', '...######...',
    '..###..###..', '.###....###.', '.++......++.', '............'
  ],
  rotor: [
    '....####....', '....#####...', '....###.....', '.....##.....',
    '.##..++..###', '###.####.###', '###.####.###', '###..++..##.',
    '.....##.....', '.....###....', '...#####....', '....####....'
  ],
  updraft: [
    '.....##.....', '....####....', '...##++##...', '.....++.....',
    '....##......', '..####......', '..##........', '..#####..++.',
    '.....####...', '.......##...', '.....####...', '.....##.....'
  ],
  piston: [
    '.##.....####', '.##.....####', '.##..##.####', '.##.###.####',
    '.#####..####', '.###....####', '.###....####', '.#####..####',
    '.##.###.####', '.##..##.####', '.##.....####', '.##.....####'
  ],
  lowGravity: [
    '.....+...+..', '....+++.+#+.', '.....+...+..', '....##......',
    '...###......', '..##++......', '.###++......', '.###++...##.',
    '.####+++###.', '..########..', '...######...', '............'
  ]
};

function mechanismTile(id, pattern, quarterTurns = 0) {
  fill(id, 0xd6d6d6);
  // A pair of small corner rivets gives successive tiles a readable boundary.
  rects(id, 0xbababa, [[0,0,3],[0,1,1],[15,13,1,3],[13,15,2]]);
  rects(id, 0xf6f6f6, [[0,2,1],[2,1,1],[14,13,1],[13,14,1]]);
  for (let y = 0; y < pattern.length; y++) {
    for (let x = 0; x < pattern[y].length; x++) {
      const mark = pattern[y][x];
      if (mark === '.') continue;
      let px = x + 2, py = y + 2;
      for (let i = 0; i < quarterTurns; i++) [px, py] = [15 - py, px];
      pixel(id, px, py, mark === '#' ? 0x595959 : 0xffffff);
    }
  }
}

grass(); soil(); stone(); wood(); ice(); crumble(); hazard(); character();
for (const [name, stamp] of Object.entries(stamps)) mechanismTile(TILE[name], stamp);
mechanismTile(TILE.conveyorEast, stamps.conveyorNorth, 1);
mechanismTile(TILE.conveyorSouth, stamps.conveyorNorth, 2);
mechanismTile(TILE.conveyorWest, stamps.conveyorNorth, 3);
for (let tile = 0; tile < TILE_COUNT; tile++) {
  const sum = [0, 0, 0];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const offset = tileOffset(tile, x, y);
      for (let c = 0; c < 3; c++) sum[c] += ATLAS[offset + c];
    }
  }
  for (let c = 0; c < 3; c++) TILE_AVERAGE[tile * 3 + c] = Math.round(sum[c] / 256);
}
