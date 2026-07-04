// map.js - Procedural Castle, Village, and Forest Map Generator
// Sets up three distinct regions: starting Castle, trading Village, and wild Forest.

export const TILE_SIZE = 48; // Size of grid tile in pixels

export const TILE_TYPES = {
    GRASS: 0,
    WATER: 1,
    TREE: 2,
    ROCK: 3,
    PLANK: 4,
    PATH: 5,
    WALL_WOOD: 6,
    WALL_WINDOW: 7,
    ROOF_LEFT: 8,
    ROOF_RIGHT: 9,
    DOOR: 10,
    CROPS: 11,
    ANVIL: 12,
    CASTLE_WALL: 13,
    CARPET: 14,
    THRONE: 15
};

export class GameMap {
    constructor(width = 50, height = 30) {
        this.width = width;
        this.height = height;
        this.tiles = [];
        this.seeds = []; 
        this.chests = [];
        this.npcs = [];
        this.spawns = [];
        this.exitPortal = null;
        
        this.generate();
    }

    generate() {
        this.tiles = Array(this.width * this.height).fill(TILE_TYPES.GRASS);
        this.seeds = Array(this.width * this.height).fill(0).map(() => Math.random());
        this.chests = [];
        this.npcs = [];
        this.spawns = [];

        // Partition coordinates
        const castleWidth = 13; // castle: 0 to 12
        const villageWidth = 16; // village: 13 to 28
        const riverX = castleWidth + villageWidth; // river division line (x = 29)

        // 1. Generate borders (outer walls of trees)
        for (let x = 0; x < this.width; x++) {
            this.setTile(x, 0, TILE_TYPES.TREE);
            this.setTile(x, this.height - 1, TILE_TYPES.TREE);
        }
        for (let y = 0; y < this.height; y++) {
            this.setTile(0, y, TILE_TYPES.TREE);
            this.setTile(this.width - 1, y, TILE_TYPES.TREE);
        }

        // 2. Generate the River dividing Village and Forest (around riverX)
        for (let y = 1; y < this.height - 1; y++) {
            const drift = Math.floor(Math.sin(y * 0.4) * 2);
            const wx = riverX + drift;
            this.setTile(wx, y, TILE_TYPES.WATER);
            this.setTile(wx + 1, y, TILE_TYPES.WATER);
        }

        // Create bridges over the river
        const bridgeY1 = Math.floor(this.height * 0.3);
        const bridgeY2 = Math.floor(this.height * 0.7);
        for (let y of [bridgeY1, bridgeY2]) {
            const drift = Math.floor(Math.sin(y * 0.4) * 2);
            const wx = riverX + drift;
            this.setTile(wx, y, TILE_TYPES.PLANK);
            this.setTile(wx + 1, y, TILE_TYPES.PLANK);
        }

        // 3. Build The Big Castle (x = 1 to 12)
        // Outer stone wall enclosing the castle on the right side
        for (let y = 1; y < this.height - 1; y++) {
            this.setTile(12, y, TILE_TYPES.CASTLE_WALL);
        }
        // Grand Castle Gate Entrance
        this.setTile(12, 14, TILE_TYPES.PATH);
        this.setTile(12, 15, TILE_TYPES.PATH);

        // Fill castle interior floor with pathways or wood floor (defaults to carpet pathway)
        for (let x = 1; x < 12; x++) {
            for (let y = 1; y < this.height - 1; y++) {
                // Default castle floor structure
                this.setTile(x, y, TILE_TYPES.PATH);
            }
        }

        // Draw castle inner walls (chambers)
        for (let x = 1; x <= 8; x++) {
            this.setTile(x, 10, TILE_TYPES.CASTLE_WALL);
            this.setTile(x, 20, TILE_TYPES.CASTLE_WALL);
        }
        // Doors in inner walls
        this.setTile(4, 10, TILE_TYPES.DOOR);
        this.setTile(4, 20, TILE_TYPES.DOOR);

        // --- Grand Throne Room (y = 2 to 9, x = 1 to 11) ---
        // Red carpet pathway running down the center
        for (let x = 2; x <= 11; x++) {
            this.setTile(x, 5, TILE_TYPES.CARPET);
            this.setTile(x, 6, TILE_TYPES.CARPET);
        }
        // Place the King's Throne at the end of the carpet
        this.setTile(2, 5, TILE_TYPES.THRONE);
        this.setTile(2, 6, TILE_TYPES.THRONE);

        // Spawn Dragon King NPC next to the throne
        this.npcs.push({ x: 3, y: 6, type: 'king', name: 'King Ignis' });

        // 4. Generate Village (Middle: x = 13 to 28)
        // Draw pathway connecting Castle Gate to Village center & river bridge
        for (let x = 13; x < riverX; x++) {
            this.setTile(x, bridgeY1, TILE_TYPES.PATH);
        }
        // Village vertical path
        for (let y = 2; y < this.height - 2; y++) {
            this.setTile(18, y, TILE_TYPES.PATH);
        }
        // Connect Castle Gate to Village path
        for (let x = 13; x <= 18; x++) {
            this.setTile(x, 15, TILE_TYPES.PATH);
        }

        // --- Build Elder's House ---
        this.setTile(14, 2, TILE_TYPES.ROOF_LEFT);
        this.setTile(15, 2, TILE_TYPES.ROOF_RIGHT);
        this.setTile(14, 3, TILE_TYPES.WALL_WINDOW);
        this.setTile(15, 3, TILE_TYPES.DOOR);
        this.setTile(15, 4, TILE_TYPES.PATH);

        // --- Build Shop House ---
        this.setTile(20, 2, TILE_TYPES.ROOF_LEFT);
        this.setTile(21, 2, TILE_TYPES.ROOF_RIGHT);
        this.setTile(20, 3, TILE_TYPES.WALL_WINDOW);
        this.setTile(21, 3, TILE_TYPES.DOOR);
        this.setTile(21, 4, TILE_TYPES.PATH);
        this.setTile(20, 4, TILE_TYPES.PATH);

        // --- Build Blacksmith House & Forge ---
        this.setTile(20, 7, TILE_TYPES.ROOF_LEFT);
        this.setTile(21, 7, TILE_TYPES.ROOF_RIGHT);
        this.setTile(20, 8, TILE_TYPES.WALL_WOOD);
        this.setTile(21, 8, TILE_TYPES.DOOR);
        this.setTile(21, 9, TILE_TYPES.PATH);
        this.setTile(20, 9, TILE_TYPES.PATH);
        this.setTile(19, 9, TILE_TYPES.ANVIL); 
        this.setTile(19, 8, TILE_TYPES.PATH);

        // --- Build Farm Crops fields ---
        for (let x = 14; x <= 16; x++) {
            for (let y = 7; y <= 8; y++) {
                this.setTile(x, y, TILE_TYPES.CROPS);
            }
        }
        for (let y = 5; y <= 8; y++) {
            this.setTile(17, y, TILE_TYPES.PATH);
        }
        this.setTile(16, 9, TILE_TYPES.PATH);

        // Spawn Village NPCs
        this.npcs.push({ x: 15, y: 4, type: 'elder', name: 'Elder Robert' });
        this.npcs.push({ x: 20, y: 4, type: 'merchant', name: 'Shopkeeper Pip' });
        this.npcs.push({ x: 19, y: 8, type: 'blacksmith', name: 'Blacksmith Kael' });

        // Fence borders for village
        for (let y = 1; y < this.height - 1; y++) {
            const fx = riverX - 2;
            if (y !== bridgeY1 && y !== bridgeY2 && this.getTile(fx, y) === TILE_TYPES.GRASS) {
                this.setTile(fx, y, TILE_TYPES.TREE); 
            }
        }

        // 5. Generate Wild Forest (Right: x = riverX + 2 to width - 1)
        for (let i = 0; i < 30; i++) {
            const tx = Math.floor(Math.random() * (this.width - (riverX + 4))) + riverX + 3;
            const ty = Math.floor(Math.random() * (this.height - 4)) + 2;
            this.createCluster(tx, ty, TILE_TYPES.TREE, 2 + Math.floor(Math.random() * 2));
        }
        for (let i = 0; i < 12; i++) {
            const rx = Math.floor(Math.random() * (this.width - (riverX + 4))) + riverX + 3;
            const ry = Math.floor(Math.random() * (this.height - 4)) + 2;
            this.createCluster(rx, ry, TILE_TYPES.ROCK, 1 + Math.floor(Math.random() * 2));
        }

        // Spawning forest chests
        const chestCoords = [
            { x: this.width - 4, y: 4 },
            { x: this.width - 5, y: this.height - 5 },
            { x: riverX + 6, y: this.height - 4 },
            { x: Math.floor((this.width + riverX) / 2), y: 3 }
        ];
        chestCoords.forEach((coord) => {
            let x = coord.x;
            let y = coord.y;
            if (!this.isWalkable(x, y)) {
                const neighbors = [{x:x+1, y:y}, {x:x-1, y:y}, {x:x, y:y+1}, {x:x, y:y-1}];
                for (let n of neighbors) {
                    if (this.isWalkable(n.x, n.y)) { x = n.x; y = n.y; break; }
                }
            }
            this.chests.push({ x: x, y: y, opened: false, loot: this.generateLoot() });
        });

        // Spawn forest monsters
        for (let i = 0; i < 7; i++) this.spawnMonsterRandomly(riverX + 4, this.width - 4, 'slime');
        for (let i = 0; i < 6; i++) this.spawnMonsterRandomly(riverX + 6, this.width - 4, 'skeleton');
        for (let i = 0; i < 4; i++) this.spawnMonsterRandomly(riverX + 8, this.width - 4, 'goblin');

        // Portal at the eastern edge
        this.exitPortal = {
            x: this.width - 3,
            y: Math.floor(this.height / 2),
            active: false
        };
        this.setTile(this.exitPortal.x, this.exitPortal.y, TILE_TYPES.GRASS);
        this.setTile(this.exitPortal.x - 1, this.exitPortal.y, TILE_TYPES.GRASS);
    }

    createCluster(cx, cy, tileType, radius) {
        for (let x = cx - radius; x <= cx + radius; x++) {
            for (let y = cy - radius; y <= cy + radius; y++) {
                if (x > 0 && x < this.width - 1 && y > 0 && y < this.height - 1) {
                    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
                    if (dist <= radius * (0.6 + Math.random() * 0.5)) {
                        const cur = this.getTile(x, y);
                        if (cur === TILE_TYPES.GRASS) {
                            this.setTile(x, y, tileType);
                        }
                    }
                }
            }
        }
    }

    getTile(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return TILE_TYPES.TREE; 
        }
        return this.tiles[y * this.width + x];
    }

    setTile(x, y, type) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.tiles[y * this.width + x] = type;
        }
    }

    isWalkable(x, y) {
        const type = this.getTile(x, y);
        return type === TILE_TYPES.GRASS || 
               type === TILE_TYPES.PLANK || 
               type === TILE_TYPES.PATH || 
               type === TILE_TYPES.CARPET || 
               type === TILE_TYPES.DOOR;
    }

    generateLoot() {
        const r = Math.random();
        if (r < 0.35) return { type: 'gold', amount: 20 + Math.floor(Math.random() * 25) };
        if (r < 0.65) return { type: 'potion_health', amount: 1 };
        if (r < 0.9) return { type: 'potion_mana', amount: 1 };
        return { type: 'gem', amount: 1 };
    }

    spawnMonsterRandomly(minX, maxX, type) {
        for (let attempt = 0; attempt < 50; attempt++) {
            const rx = Math.floor(Math.random() * (maxX - minX + 1)) + minX;
            const ry = Math.floor(Math.random() * (this.height - 4)) + 2;
            if (this.isWalkable(rx, ry)) {
                this.spawns.push({ x: rx, y: ry, type: type });
                return;
            }
        }
    }
}
