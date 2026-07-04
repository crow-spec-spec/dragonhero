// sprites.js - Procedural Pixel Art Generator
// Draws retro sprites onto offscreen canvases for high-performance rendering.

const SPRITE_SIZE = 16;
const SCALE = 3; // Upscales 16x16 to 48x48
export const SPRITE_DIM = SPRITE_SIZE * SCALE;

// Palette definitions
const PALETTE = {
    '.': 'transparent',
    'k': '#1a1c2c', // Pitch black / outline
    'g': '#38b764', // Grass / Dragon green
    'd': '#257179', // Dark teal / Dragon shadow
    'l': '#80dd72', // Light green scales
    'w': '#ffffff', // White
    's': '#a7f070', // Slime neon green
    't': '#4b5bab', // Steel blue / Merchant cloak
    'b': '#b13e53', // Deep red / Dragon horns / Carpet red
    'o': '#ef7d57', // Orange / flame secondary / Elder scales
    'y': '#ffcd75', // Yellow / eyes / gold trim / flame edge / King crown
    'c': '#a75a28', // Wood brown
    'e': '#e59b12', // Golden chest trim / Throne gold
    'x': '#5d275d', // Dark purple / NPC cloak / Blacksmith apron
    'h': '#cfc6b8', // Bone white / Anvil grey / Stone wall light
    'a': '#3a3a3a', // Rock dark grey / Stone wall shadow
    'q': '#8b9bb4', // Rock light grey / Slate roof / Castle brick
    'f': '#29adff', // Water blue
    'u': '#008751', // Dark moss green
    'p': '#ff77a8', // Potion pink / health red
    'm': '#83769c', // Mana blue / Chimney smoke
};

// 16x16 sprite pixel grids
const SPRITE_DATA = {
    // Player - Dragon Frame 1 (Wings up)
    dragon_1: [
        "....kkk.........",
        "...kbbyk........",
        "..kbbbykkk......",
        "..kbbbbkkggk....",
        ".kggkbbkggggk...",
        "kggggkkkgggggk..",
        "kgglgggggggggk..",
        "kkgggggggggkk...",
        ".kggggggggk.....",
        "..kggkkggk......",
        "..kggkkggk......",
        ".kdggkkdggk.....",
        ".kdddkkdddk.....",
        "..kkk..kkk......",
        "................",
        "................"
    ],
    // Player - Dragon Frame 2 (Wings down)
    dragon_2: [
        "....kkk.........",
        "...kbbyk........",
        "..kbbbykkk......",
        "..kbbbbkkggk....",
        ".kggkbbkggggk...",
        "kggggkkkgggggk..",
        "kgglgggggggggk..",
        "kkgggggggggkk...",
        ".kggggggggk.....",
        "..kggkkggk......",
        ".kggk..kggk.....",
        "kdggk..kdggk....",
        "kdddk..kdddk....",
        ".kkk....kkk.....",
        "................",
        "................"
    ],
    // NPC 1: Village Elder (Ancient Golden Dragon with white beard)
    npc_elder: [
        "....kkk.........",
        "...kyyyk........",
        "..kyyyykkk......",
        "..kyyyykkook....",
        ".koookykooook...",
        "kooookkkoooook..",
        "kooyoooooooook..",
        "kkyywwwwwwwkk...",
        ".kwwwwwwwwk.....",
        "..kwwkkwwk......",
        "..kwwkkwwk......",
        ".kowwkkowwk.....",
        ".koookkoook.....",
        "..kkk..kkk......",
        "................",
        "................"
    ],
    // NPC 2: Potion Merchant (Dragon wearing a magical blue cloak)
    npc_merchant: [
        "......kkkk......",
        "....kkttttk....",
        "...ktttttttk....",
        "..kttyyyyttyk...",
        "..ktyyyyyytyk...",
        "..ktykkkkytk....",
        "..ktykkkkytk....",
        "..ktkkwwkktk....",
        "...kxxxxxxk.....",
        "...kxxxxxxk.....",
        "...kxxxxxxk.....",
        "...kxxkxxk......",
        "...kxxkxxk......",
        "....kk.kk.......",
        "................",
        "................"
    ],
    // NPC 3: Blacksmith Dragon (Holding hammer with an apron)
    npc_blacksmith: [
        "......kkk.......",
        "....kbbbbk......",
        "...kbbbyybk.....",
        "..kbbbkkkkbk....",
        "..kbbkxxkbbk....",
        "..kbbkxxkbbk....",
        "..kbbkxxkbbk....",
        "..kbbkxxkbbk....",
        "..kbk....kbk....",
        ".kqqk....kqqk...",
        ".kahk....kahk...",
        ".kakh....kakh...",
        ".kkkk....kkkk...",
        "................",
        "................",
        "................"
    ],
    // NPC 4: Dragon King (Gold scaled, wearing crown)
    npc_king: [
        ".....kyyk.......",
        "....kyyyyk......",
        "....kkkkkk......",
        "...keeeeek......",
        "..keeeeyeeek....",
        ".keeeeeeeeeek...",
        "keggggegggggkgk.",
        "kggggggegggggk..",
        "kggggggggggggk..",
        "kkggggggggggk...",
        ".kgggggggggk....",
        "..kggkkkkggk....",
        "..kggk..kggk....",
        ".kdggk..kdggk...",
        ".kdddk..kdddk...",
        "..kkk....kkk...."
    ],
    // Anvil
    anvil: [
        "................",
        "................",
        "................",
        "......kkkk......",
        "....kkhhhhkk....",
        "..kkhhhhhhhhkk..",
        "..kkhhhhhhhhkk..",
        "....kkhhhhkk....",
        "......khhk......",
        ".....khhhhk.....",
        "....khhhhhhk....",
        "...khhhhhhhhk...",
        "..kkkkkkkkkkkk..",
        "................",
        "................",
        "................"
    ],
    // Slime Frame 1
    slime_1: [
        "................",
        "................",
        "......kkkk......",
        "....kksssskk....",
        "...kssssssssk...",
        "..kssssssssssk..",
        ".ksskskkksksssk.",
        ".kssssssssssssk.",
        "kssssssssssssssk",
        "ksskksssssskkssk",
        "ksssskkkkkkssssk",
        "kssssssssssssssk",
        ".kssssssssssssk.",
        "..kkkkkkkkkkkk..",
        "................",
        "................"
    ],
    // Slime Frame 2 (Squished)
    slime_2: [
        "................",
        "................",
        "................",
        "......kkkk......",
        "....kksssskk....",
        "...kssssssssk...",
        "..ksskskkksksssk.",
        "..kssssssssssssk.",
        ".kssssssssssssssk",
        ".ksskksssssskkssk",
        ".ksssskkkkkkssssk",
        ".kssssssssssssssk",
        "..kssssssssssssk.",
        "...kkkkkkkkkkkk..",
        "................",
        "................"
    ],
    // Skeleton Frame 1
    skeleton_1: [
        ".....kkkkkk.....",
        "....khhhhhhkk...",
        "...khkkhkkhhxk..",
        "...khhhhhhhxxk..",
        "....khhkkkxhxk..",
        ".....kkxkkxxk...",
        "......khhxk.....",
        "....kkhhhhhkk...",
        "...khkhhhhhkhk..",
        "..kh.khhhhh.khk.",
        "..k..khhhhh..k..",
        ".....khh.hhk....",
        "....khhk.khhk...",
        "....khk...khk...",
        "....kk.....kk...",
        "................"
    ],
    // Skeleton Frame 2 (Walking)
    skeleton_2: [
        ".....kkkkkk.....",
        "....khhhhhhkk...",
        "...khkkhkkhhxk..",
        "...khhhhhhhxxk..",
        "....khhkkkxhxk..",
        ".....kkxkkxxk...",
        "......khhxk.....",
        "....kkhhhhhkk...",
        "...khkhhhhhkhk..",
        "..kh.khhhhh.khk.",
        "..k..khhhhh..k..",
        ".....khkkk......",
        "....khk.khhk....",
        "....kk...khk....",
        "..........kk....",
        "................"
    ],
    // Fire Elemental (Fire Goblin)
    goblin: [
        "......kk........",
        ".....kyyk.......",
        "....kybbyk......",
        "...kybbbbyk.....",
        "..kybbkkbbyk....",
        ".kyykk..kkyyk...",
        ".kybk....kbyk...",
        "kyykkkkkkkkyyk..",
        "kybbbbbbbbbbbyk.",
        "kybyybyybyybyyk.",
        ".kybbbbbbbbbyk..",
        "..kkyybbbyykk...",
        "....kkkkkkk.....",
        ".....kybyk......",
        "......kyk.......",
        ".......k........"
    ],
    // Tree
    tree: [
        "......kkkk......",
        "....kkgguukk....",
        "...kggguuuukk...",
        "..kgggguuuuuukk.",
        ".kggggguuuuuuukk",
        "kgggggguuuuuuuuk",
        "kgglggguuuuuuuuk",
        "kgggggguuuuuuuuk",
        "kgggggguuuuuuuuk",
        ".kggggguuuuuuuk.",
        "..kggguuuuukkk..",
        "...kgguuukkk....",
        "....kggukk......",
        ".....kckk.......",
        ".....kck........",
        ".....kck........"
    ],
    // Chest Closed
    chest_closed: [
        "................",
        "....kkkkkkkk....",
        "...keeeeeeeek...",
        "..keccccccceeek.",
        ".kecccccccccccck",
        "kkkkkkkkkkkkkkkk",
        "kcccccyyccccccck",
        "kcccccyyccccccck",
        "kccceeyyecccccck",
        "kccceeeeeeccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        ".kkkkkkkkkkkkkk.",
        "................",
        "................"
    ],
    // Chest Open
    chest_open: [
        "....kkkkkkkk....",
        "...keeeeeeeek...",
        "..keccccccceeek.",
        "kkkkkkkkkkkkkkkk",
        "kyyyyyybyyyyyyyk",
        "kyybbbbbyybbbyyk",
        "kccceeeeeeecccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        ".kkkkkkkkkkkkkk.",
        "................",
        "................"
    ],
    // Heart
    heart: [
        "................",
        "...kkk....kkk...",
        "..kpppk..kpppk..",
        ".kpppppk.kppppk.",
        ".kppppppkppppppk",
        ".kppppppppppppk.",
        "..kppppppppppk..",
        "...kppppppppk...",
        "....kppppppk....",
        ".....kppppk.....",
        "......kppk......",
        ".......kk.......",
        "................",
        "................",
        "................",
        "................"
    ],
    // Health Potion
    health_potion: [
        "......kkkk......",
        ".....kwwk.......",
        "......kck.......",
        ".....kppk.......",
        "....kppppk......",
        "...kppppppk.....",
        "..kppppppppk....",
        "..kppppppppk....",
        "..kppppppppk....",
        "..kpppppppwk....",
        "...kpppppwk.....",
        "....kpppwk......",
        ".....kkkk.......",
        "................",
        "................",
        "................"
    ],
    // Mana Potion
    mana_potion: [
        "......kkkk......",
        ".....kwwk.......",
        "......kck.......",
        ".....kmmk.......",
        "....kmmmmk......",
        "...kmmmmmmk.....",
        "..kmmmmmmmmk....",
        "..kmmmmmmmmk....",
        "..kmmmmmmmmk....",
        "..kmmmmmmmwk....",
        "...kmmmmmwk.....",
        "....kmmmwk......",
        ".....kkkk.......",
        "................",
        "................",
        "................"
    ],
    // Coin
    coin: [
        "......kkkk......",
        "....kkyyyykk....",
        "...kyyyyyyyyk...",
        "..kyyyeccyeyyk..",
        ".kyyyeccceeyykk",
        ".kyyyeccceeyykk",
        ".kyyyeccceeyykk",
        ".kyyyeccceeyykk",
        "..kyyyeccyeyyk..",
        "...kyyyyyyyyk...",
        "....kkyyyykk....",
        "......kkkk......",
        "................",
        "................",
        "................",
        "................"
    ],
    // Fireball Projectile
    fireball: [
        "......kk........",
        ".....krok.......",
        "....krooyk......",
        "...kroooyk......",
        "..kroooyyk......",
        "..kroobyyk......",
        ".kroobbyyk......",
        ".kroobbyyk......",
        "..kroobyyk......",
        "..kroooyyk......",
        "...kroooyk......",
        "....krooyk......",
        ".....krok.......",
        "......kk........",
        "................",
        "................"
    ],
    // Stone / Rock Obstacle
    rock: [
        "......kkkk......",
        "....kqqqqqkk....",
        "...kqqqqqqaak...",
        "..kqqqqqqaaaak..",
        ".kqqqqqqaaaaaak.",
        "kqqqqqqaaaaaaaak",
        "kqqqqqaaaaaaaaak",
        "kqqqqaaaaaaaaaak",
        "kqqaakkkkaaaaaak",
        "kqakkkkkkkkaaaak",
        "kkkkkkkkkkkkkkkk",
        "................",
        "................",
        "................",
        "................",
        "................"
    ],
    // Flower decoration
    flower: [
        "................",
        "......kk........",
        ".....kppk.......",
        "....kppyppk.....",
        ".....kppk.......",
        "......kk........",
        "......kgk.......",
        ".....kggk.......",
        ".....kggk.......",
        "......kk........",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................"
    ],
    // River bridge / plank (Horizontal tile overlay)
    plank: [
        "kkkkkkkkkkkkkkkk",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kkkkkkkkkkkkkkkk",
        "................",
        "................",
        "kkkkkkkkkkkkkkkk",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kkkkkkkkkkkkkkkk",
        "................",
        "................",
        "kkkkkkkkkkkkkkkk",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kkkkkkkkkkkkkkkk"
    ],
    
    // --- Village Modular Building Sprites ---
    roof_left: [
        ".........kkkk...",
        ".......kkqqqqk..",
        ".....kkqqqqqqk..",
        "...kkqqqqqqqqk..",
        ".kkqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kqqqqqqqqqqqqk..",
        "kkkkkkkkkkkkkk..",
        "................",
        "................"
    ],
    roof_right: [
        "...kkkk.........",
        "..kqqqqkk.......",
        "..kqqqqqqkk.....",
        "..kqqqqqqqqkk...",
        "..kqqqqqqqqqqkk.",
        "..kqqqqqqqqqqqqk",
        "..kqqqqqqqqqqqqk",
        "..kqqqqqqqqqqqqk",
        "..kqqqqqqqqqqqqk",
        "..kqqqqqqqqqqqqk",
        "..kqqqqqqqqqqqqk",
        "..kqqqqqqqqqqqqk",
        "..kqqqqqqqqqqqqk",
        "..kkkkkkkkkkkkkk",
        "................",
        "................"
    ],
    wall_wood: [
        "kkkkkkkkkkkkkkkk",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcckkcccckkcccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcckkcccckkcccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcckkcccckkcccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kkkkkkkkkkkkkkkk"
    ],
    wall_window: [
        "kkkkkkkkkkkkkkkk",
        "kcccccccccccccck",
        "kcccckkkkkkcccck",
        "kccckfffffkccck",
        "kccckfffffkccck",
        "kccckfkwkfkccck",
        "kccckfkwkfkccck",
        "kccckfffffkccck",
        "kcccckkkkkkcccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcckkcccckkcccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kkkkkkkkkkkkkkkk"
    ],
    door: [
        "......kkkk......",
        "....kkcccckk....",
        "...kcccccccck...",
        "..kcccccccccck..",
        ".kcccccccccccck.",
        ".kcccccccccccck.",
        "kccccckkcccccck",
        "kcccccyycccccck",
        "kccccckkcccccck",
        "kccccccccccccck",
        "kccccccccccccck",
        "kccccccccccccck",
        "kccccccccccccck",
        "kccccccccccccck",
        "kkkkkkkkkkkkkkk",
        "................"
    ],
    crops: [
        "................",
        "......kk........",
        ".....kggk.......",
        "......kgk.......",
        "......kgk...kk..",
        "..kk..kgk..kggk.",
        ".kggk.kgk...kgk.",
        "..kgk.kgk...kgk.",
        "kkkkkkkkkkkkkkkk",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kcccccccccccccck",
        "kkkkkkkkkkkkkkkk"
    ],

    // --- Castle Building Sprites ---
    castle_wall: [
        "kkkkkkkkkkkkkkkk",
        "khhhhhhaahhhhhhk",
        "khhhhhhaahhhhhhk",
        "kkaaaaaakkkaaaak",
        "kahhhhhhkahhhhhk",
        "kahhhhhhkahhhhhk",
        "kkkkkkkkkkkkkkkk",
        "khhhhhhaahhhhhhk",
        "khhhhhhaahhhhhhk",
        "kkaaaaaakkkaaaak",
        "kahhhhhhkahhhhhk",
        "kahhhhhhkahhhhhk",
        "kkkkkkkkkkkkkkkk",
        "................",
        "................",
        "................"
    ],
    carpet: [
        "yyyykkkkkkkkyyyy",
        "ybbbbbbbbbbbbbyy",
        "ybbbbbbbbbbbbbyy",
        "ybbkkbbbbbbkbyyy",
        "ybbbbbbbbbbbbbyy",
        "ybbbbbbbbbbbbbyy",
        "yyyykkkkkkkkyyyy",
        "ybbbbbbbbbbbbbyy",
        "ybbbbbbbbbbbbbyy",
        "ybbkkbbbbbbkbyyy",
        "ybbbbbbbbbbbbbyy",
        "ybbbbbbbbbbbbbyy",
        "yyyykkkkkkkkyyyy",
        "ybbbbbbbbbbbbbyy",
        "ybbbbbbbbbbbbbyy",
        "ybbkkbbbbbbkbyyy"
    ],
    throne: [
        "....kkkkkkkk....",
        "...keeeeeeek...",
        "..keebbbbbeeek..",
        ".keebbbbbbbeek.",
        "keebbbbbbbbbeek",
        "keebbbbbbbbbeek",
        "kkkkkkkkkkkkkkkk",
        "keeeebbbbbeeeek",
        "keeeebbbbbeeeek",
        "keeeebbbbbeeeek",
        "keeeebbbbbeeeek",
        "keeeebbbbbeeeek",
        "keeeebbbbbeeeek",
        "kkkkkkkkkkkkkkkk",
        "....kee..eek....",
        "....kk....kk...."
    ]
};

// Generates and stores pre-rendered canvases
const sprites = {};

export function initSprites() {
    for (const [name, rows] of Object.entries(SPRITE_DATA)) {
        const canvas = document.createElement('canvas');
        canvas.width = SPRITE_DIM;
        canvas.height = SPRITE_DIM;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        for (let y = 0; y < SPRITE_SIZE; y++) {
            const row = rows[y] || ".".repeat(SPRITE_SIZE);
            for (let x = 0; x < SPRITE_SIZE; x++) {
                const char = row[x] || '.';
                const color = PALETTE[char] || 'transparent';
                if (color !== 'transparent') {
                    ctx.fillStyle = color;
                    ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
                }
            }
        }
        sprites[name] = canvas;
    }
}

// Draw a sprite helper
export function drawSprite(ctx, name, x, y, options = {}) {
    let sprite = sprites[name];
    if (!sprite) return;

    ctx.save();
    let drawX = x;
    let drawY = y;
    let width = SPRITE_DIM;
    let height = SPRITE_DIM;

    if (options.width) width = options.width;
    if (options.height) height = options.height;

    if (options.flipX) {
        ctx.translate(drawX + width, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, 0, 0, width, height);
    } else {
        ctx.drawImage(sprite, drawX, drawY, width, height);
    }

    ctx.restore();
}

// Generate background procedural textures (Grass tile, Water tile)
export function drawGrassTile(ctx, seed, x, y, size) {
    ctx.fillStyle = '#38b764';
    ctx.fillRect(x, y, size, size);
    
    ctx.fillStyle = '#257179'; // Darker grass strands
    let r = (seed * 9301 + 49297) % 233280;
    let random = () => {
        r = (r * 9301 + 49297) % 233280;
        return r / 233280;
    };

    const count = 3 + Math.floor(random() * 4);
    for (let i = 0; i < count; i++) {
        const px = Math.floor(random() * (size - 6)) + 3;
        const py = Math.floor(random() * (size - 6)) + 3;
        ctx.fillRect(x + px, y + py, 3, 6);
        ctx.fillRect(x + px - 3, y + py + 3, 3, 3);
    }

    ctx.fillStyle = '#a7f070';
    for (let i = 0; i < 2; i++) {
        const px = Math.floor(random() * (size - 4)) + 2;
        const py = Math.floor(random() * (size - 4)) + 2;
        ctx.fillRect(x + px, y + py, 3, 3);
    }
}

export function drawWaterTile(ctx, frame, x, y, size) {
    ctx.fillStyle = '#29adff';
    ctx.fillRect(x, y, size, size);

    ctx.fillStyle = '#1d4ed8'; 
    const offset = Math.floor(frame / 15) % 4;
    
    ctx.fillRect(x + ((offset * 8) % size), y + 10, 12, 3);
    ctx.fillRect(x + (((offset * 8) + size / 2) % size), y + 30, 8, 3);
    ctx.fillRect(x + (((offset * 4) + 10) % size), y + 20, 6, 3);

    ctx.fillStyle = '#ffffff'; 
    ctx.fillRect(x + ((offset * 8) % size) + 3, y + 10, 3, 3);
    ctx.fillRect(x + (((offset * 8) + size / 2) % size) + 3, y + 30, 3, 3);
}

export function drawPathTile(ctx, seed, x, y, size) {
    ctx.fillStyle = '#5d5d6a'; 
    ctx.fillRect(x, y, size, size);

    ctx.fillStyle = '#42424c';
    let r = (seed * 9301 + 49297) % 233280;
    let random = () => {
        r = (r * 9301 + 49297) % 233280;
        return r / 233280;
    };

    for (let i = 0; i < 3; i++) {
        const sx = Math.floor(random() * (size - 12)) + 4;
        const sy = Math.floor(random() * (size - 12)) + 4;
        ctx.fillRect(x + sx, y + sy, 10, 8);
    }
}
