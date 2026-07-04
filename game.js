// game.js - Core Game Engine, Inputs, Loops, Camera, Dialogue, Shops
import { initSprites, drawSprite, drawGrassTile, drawWaterTile, drawPathTile, SPRITE_DIM } from './sprites.js';
import { sounds } from './audio.js';
import { GameMap, TILE_SIZE, TILE_TYPES } from './map.js';
import { PlayerStats, Monster, FloatingText, NPC_DIALOGUES } from './combat.js';

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'start'; // 'start', 'explore', 'dead', 'victory'
        this.map = null;
        this.player = null;
        this.monsters = [];
        this.projectiles = [];
        this.particles = [];
        this.floatingTexts = [];
        this.frame = 0;
        
        // Input state
        this.keys = {};
        this.facingDirection = 'right'; // 'left', 'right', 'up', 'down'
        
        // Stats/Objective
        this.playerStats = new PlayerStats();
        this.monstersDefeated = 0;
        this.objectiveTarget = 5; 
        this.floor = 1;

        // Camera
        this.camX = 0;
        this.camY = 0;

        // NPC Dialogue & Shop State
        this.dialogState = {
            active: false,
            npcType: null,
            speaker: '',
            lines: [],
            lineIndex: 0
        };
        this.shopActive = false;
        this.blacksmithActive = false;

        // Attack sweep animation details
        this.swipeAnim = { active: false, timer: 0, x: 0, y: 0 };
    }

    init() {
        initSprites();
        this.setupEventListeners();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Start loop
        requestAnimationFrame((t) => this.loop(t));
    }

    setupEventListeners() {
        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            if (this.gameState === 'explore' && !this.isFrozen()) {
                if (e.key === ' ' || e.key.toLowerCase() === 'spacebar') {
                    e.preventDefault();
                    this.triggerFlameBreath();
                }
                if (e.key.toLowerCase() === 'e') {
                    this.triggerTailSwipe();
                }
                if (e.key.toLowerCase() === 'q') {
                    this.triggerDragonHeal();
                }
                if (e.key.toLowerCase() === 'f') {
                    this.triggerInteract();
                }
            } else if (this.gameState === 'explore' && this.dialogState.active) {
                // Press F or Enter to advance dialogue
                if (e.key.toLowerCase() === 'f' || e.key === 'Enter') {
                    this.advanceDialogue();
                }
            } else if (this.gameState === 'start' && e.key === 'Enter') {
                this.startGame();
            } else if (this.gameState === 'dead' && e.key === 'Enter') {
                this.resetGame();
            } else if (this.gameState === 'victory' && e.key === 'Enter') {
                this.nextFloor();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        // DOM Click triggers
        document.getElementById('btnStart').addEventListener('click', () => this.startGame());
        document.getElementById('btnRestart').addEventListener('click', () => this.resetGame());
        document.getElementById('btnNextFloor').addEventListener('click', () => this.nextFloor());

        // Combat bar buttons
        document.getElementById('skillFlame').addEventListener('click', () => this.triggerFlameBreath());
        document.getElementById('skillSwipe').addEventListener('click', () => this.triggerTailSwipe());
        document.getElementById('skillHeal').addEventListener('click', () => this.triggerDragonHeal());
        document.getElementById('btnInteract').addEventListener('click', () => this.triggerInteract());

        // Inventory item usage
        document.getElementById('invHealthPotion').addEventListener('click', () => this.useHealthPotion());
        document.getElementById('invManaPotion').addEventListener('click', () => this.useManaPotion());

        // Dialogue button
        document.getElementById('btnDialogueNext').addEventListener('click', () => this.advanceDialogue());

        // Shop button binds
        document.getElementById('btnBuyHealthPotion').addEventListener('click', () => this.buyPotion('health'));
        document.getElementById('btnBuyManaPotion').addEventListener('click', () => this.buyPotion('mana'));
        document.getElementById('btnCloseShop').addEventListener('click', () => this.closeShop());

        // Blacksmith button binds
        document.getElementById('btnUpgradeClaws').addEventListener('click', () => this.upgradeClaws());
        document.getElementById('btnUpgradeScales').addEventListener('click', () => this.upgradeScales());
        document.getElementById('btnCloseBlacksmith').addEventListener('click', () => this.closeBlacksmith());

        // Mobile touch buttons
        const bindDpad = (id, key) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.keys[key] = true;
            });
            el.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.keys[key] = false;
            });
            el.addEventListener('mousedown', () => {
                this.keys[key] = true;
            });
            el.addEventListener('mouseup', () => {
                this.keys[key] = false;
            });
            el.addEventListener('mouseleave', () => {
                this.keys[key] = false;
            });
        };

        bindDpad('padUp', 'arrowup');
        bindDpad('padDown', 'arrowdown');
        bindDpad('padLeft', 'arrowleft');
        bindDpad('padRight', 'arrowright');
    }

    isFrozen() {
        return this.dialogState.active || this.shopActive || this.blacksmithActive;
    }

    resizeCanvas() {
        const container = document.querySelector('.canvas-container');
        if (container) {
            this.canvas.width = container.clientWidth;
            this.canvas.height = container.clientHeight;
        }
    }

    startGame() {
        this.gameState = 'explore';
        this.floor = 1;
        this.monstersDefeated = 0;
        this.playerStats = new PlayerStats();
        this.inventory = {
            healthPotions: 1,
            manaPotions: 1,
            gems: 0
        };
        this.closeDialogue();
        this.closeShop();
        this.closeBlacksmith();
        this.generateLevel();
        this.logMessage("A baby dragon wakes up in the grand Castle of Embers...", '#a7f070');
        this.logMessage("Goal: Talk to the King, stock up in the village, and escape the forest!", '#ffcd75');
        
        // Auto trigger Dragon King dialog to welcome player
        this.triggerDialogue('king', 'King Ignis');
        this.updateHUD();
    }

    resetGame() {
        this.startGame();
    }

    nextFloor() {
        this.gameState = 'explore';
        this.floor++;
        this.monstersDefeated = 0;
        this.playerStats.hp = Math.min(this.playerStats.maxHp, this.playerStats.hp + 40);
        this.playerStats.mp = Math.min(this.playerStats.maxMp, this.playerStats.mp + 20);
        this.closeDialogue();
        this.closeShop();
        this.closeBlacksmith();
        this.generateLevel();
        this.logMessage(`Entered Floor ${this.floor}. Danger level increases!`, '#ef7d57');
        this.updateHUD();
    }

    generateLevel() {
        this.projectiles = [];
        this.particles = [];
        this.floatingTexts = [];
        
        const w = 40 + this.floor * 3;
        const h = 28 + this.floor * 2;
        this.map = new GameMap(w, h);

        // Spawn player inside the Castle throne room next to the King
        this.player = {
            gridX: 4,
            gridY: 6,
            x: 4 * TILE_SIZE,
            y: 6 * TILE_SIZE,
            animTimer: 0,
            frame: 1,
            isMoving: false,
            moveSpeed: 4.5,
            width: TILE_SIZE,
            height: TILE_SIZE
        };

        // Spawn monsters
        this.monsters = [];
        this.map.spawns.forEach((spawn) => {
            this.monsters.push(new Monster(spawn.x, spawn.y, spawn.type));
        });

        this.objectiveTarget = 4 + this.floor * 2;
    }

    // --- Dialogue Handler ---

    triggerDialogue(npcType, speakerName) {
        const dialogLines = NPC_DIALOGUES[npcType];
        if (!dialogLines) return;

        this.dialogState = {
            active: true,
            npcType: npcType,
            speaker: speakerName,
            lines: dialogLines,
            lineIndex: 0
        };

        document.getElementById('lblSpeaker').innerText = speakerName;
        document.getElementById('lblDialogueText').innerText = dialogLines[0];
        document.getElementById('screenDialogue').classList.add('active');
    }

    advanceDialogue() {
        if (!this.dialogState.active) return;

        this.dialogState.lineIndex++;
        if (this.dialogState.lineIndex < this.dialogState.lines.length) {
            document.getElementById('lblDialogueText').innerText = this.dialogState.lines[this.dialogState.lineIndex];
        } else {
            // End dialogue
            const type = this.dialogState.npcType;
            this.closeDialogue();

            // Triggers corresponding shop overlay on ending chats
            if (type === 'merchant') {
                this.openShop();
            } else if (type === 'blacksmith') {
                this.openBlacksmith();
            }
        }
    }

    closeDialogue() {
        this.dialogState.active = false;
        document.getElementById('screenDialogue').classList.remove('active');
    }

    // --- Shops handlers ---

    openShop() {
        this.shopActive = true;
        document.getElementById('screenShop').classList.add('active');
    }

    buyPotion(type) {
        const cost = 15;
        if (this.playerStats.gold < cost) {
            this.logMessage("Pip: You don't have enough gold coin!", '#ff77a8');
            this.spawnFloatingText("No Gold!", this.player.x + 10, this.player.y - 15, '#ff77a8');
            return;
        }

        this.playerStats.gold -= cost;
        if (type === 'health') {
            this.inventory.healthPotions++;
            this.logMessage("Purchased Health Potion for 15 Gold.", '#ffcd75');
        } else {
            this.inventory.manaPotions++;
            this.logMessage("Purchased Mana Potion for 15 Gold.", '#ffcd75');
        }
        sounds.chest();
        this.updateHUD();
    }

    closeShop() {
        this.shopActive = false;
        document.getElementById('screenShop').classList.remove('active');
    }

    openBlacksmith() {
        this.blacksmithActive = true;
        this.updateBlacksmithPrices();
        document.getElementById('screenBlacksmith').classList.add('active');
    }

    updateBlacksmithPrices() {
        const clawCost = 25 * this.playerStats.clawLevel;
        const scaleCost = 20 * this.playerStats.scaleLevel;
        document.getElementById('lblClawCost').innerText = `${clawCost} Gold`;
        document.getElementById('lblScaleCost').innerText = `${scaleCost} Gold`;
    }

    upgradeClaws() {
        const cost = 25 * this.playerStats.clawLevel;
        if (this.playerStats.gold < cost) {
            this.logMessage("Kael: Lack of gold! Defeat more monsters.", '#ff77a8');
            return;
        }

        this.playerStats.gold -= cost;
        this.playerStats.clawLevel++;
        this.playerStats.baseAtk += 6; 
        sounds.swing();
        this.spawnFloatingText("+6 ATK", this.player.x + 10, this.player.y - 15, '#ef7d57');
        this.logMessage(`Kael sharpens claws to Level ${this.playerStats.clawLevel}! Attack stats boosted.`, '#ef7d57');
        this.updateBlacksmithPrices();
        this.updateHUD();
    }

    upgradeScales() {
        const cost = 20 * this.playerStats.scaleLevel;
        if (this.playerStats.gold < cost) {
            this.logMessage("Kael: Bring me more coin first.", '#ff77a8');
            return;
        }

        this.playerStats.gold -= cost;
        this.playerStats.scaleLevel++;
        this.playerStats.baseDef += 3; 
        sounds.hit();
        this.spawnFloatingText("+3 DEF", this.player.x + 10, this.player.y - 15, '#4b5bab');
        this.logMessage(`Kael hardens scales to Level ${this.playerStats.scaleLevel}! Defense stats boosted.`, '#4b5bab');
        this.updateBlacksmithPrices();
        this.updateHUD();
    }

    closeBlacksmith() {
        this.blacksmithActive = false;
        document.getElementById('screenBlacksmith').classList.remove('active');
    }

    // --- Dragon Active Spells & Abilities ---

    triggerFlameBreath() {
        if (this.playerStats.flameBreathCooldown > 0) return;
        if (this.playerStats.castFlameBreath((msg, col) => this.logMessage(msg, col))) {
            let vx = 0;
            let vy = 0;
            if (this.facingDirection === 'left') vx = -8;
            if (this.facingDirection === 'right') vx = 8;
            if (this.facingDirection === 'up') vy = -8;
            if (this.facingDirection === 'down') vy = 8;
            
            this.projectiles.push({
                x: this.player.x + TILE_SIZE/2 - 12,
                y: this.player.y + TILE_SIZE/2 - 12,
                vx: vx,
                vy: vy,
                dir: this.facingDirection,
                damage: 20 + this.playerStats.baseAtk * 0.5,
                width: 24,
                height: 24,
                life: 90
            });
            this.updateHUD();
        }
    }

    triggerTailSwipe() {
        if (this.playerStats.castTailSwipe((msg, col) => this.logMessage(msg, col))) {
            const range = 1.6 * TILE_SIZE;
            const px = this.player.x + TILE_SIZE/2;
            const py = this.player.y + TILE_SIZE/2;

            this.swipeAnim = {
                active: true,
                timer: 15,
                x: this.player.x,
                y: this.player.y
            };

            this.monsters.forEach((mon) => {
                if (!mon.active) return;
                const mx = mon.x * TILE_SIZE + TILE_SIZE/2;
                const my = mon.y * TILE_SIZE + TILE_SIZE/2;
                const dist = Math.sqrt((mx - px)**2 + (my - py)**2);

                if (dist <= range) {
                    const damage = Math.round(this.playerStats.baseAtk * 1.2);
                    const dealt = mon.takeDamage(damage);
                    this.spawnFloatingText(`-${dealt}`, mon.x * TILE_SIZE + 10, mon.y * TILE_SIZE - 10, '#a7f070');
                    this.spawnHitParticles(mon.x * TILE_SIZE + TILE_SIZE/2, mon.y * TILE_SIZE + TILE_SIZE/2, '#a7f070');
                    
                    this.logMessage(`Tail Swipe hit ${mon.name} for ${dealt} damage!`, '#ffffff');

                    if (mon.hp <= 0) {
                        this.handleMonsterDefeat(mon);
                    }
                }
            });
            this.updateHUD();
        }
    }

    triggerDragonHeal() {
        const healVal = this.playerStats.castDragonHeal((msg, col) => this.logMessage(msg, col));
        if (healVal) {
            this.spawnFloatingText(`+${healVal} HP`, this.player.x + 10, this.player.y - 15, '#80dd72');
            this.spawnHealParticles(this.player.x + TILE_SIZE/2, this.player.y + TILE_SIZE/2);
            this.updateHUD();
        }
    }

    triggerInteract() {
        let interacted = false;

        // 1. Check dialogue triggers with NPCs
        this.map.npcs.forEach((npc) => {
            const dx = Math.abs(npc.x - this.player.gridX);
            const dy = Math.abs(npc.y - this.player.gridY);
            if (dx <= 1 && dy <= 1) {
                this.triggerDialogue(npc.type, npc.name);
                interacted = true;
            }
        });

        if (interacted) return;

        // 2. Check chests
        this.map.chests.forEach((chest) => {
            if (chest.opened) return;
            const dx = Math.abs(chest.x - this.player.gridX);
            const dy = Math.abs(chest.y - this.player.gridY);
            if (dx <= 1 && dy <= 1) {
                chest.opened = true;
                sounds.chest();
                this.spawnFloatingText("Loot!", chest.x * TILE_SIZE + 10, chest.y * TILE_SIZE - 10, '#ffcd75');
                
                const loot = chest.loot;
                if (loot.type === 'gold') {
                    this.playerStats.gold += loot.amount;
                    this.logMessage(`Found a chest containing ${loot.amount} gold!`, '#ffcd75');
                } else if (loot.type === 'potion_health') {
                    this.inventory.healthPotions++;
                    this.logMessage(`Found a Health Potion!`, '#ff77a8');
                } else if (loot.type === 'potion_mana') {
                    this.inventory.manaPotions++;
                    this.logMessage(`Found a Mana Potion!`, '#29adff');
                } else if (loot.type === 'gem') {
                    this.inventory.gems++;
                    this.playerStats.baseAtk += 3;
                    this.playerStats.baseDef += 1;
                    this.logMessage(`Found a fire ruby gem! Attack increases.`, '#ff77a8');
                }
                interacted = true;
                this.updateHUD();
            }
        });

        // 3. Check portal interaction
        if (!interacted && this.map.exitPortal) {
            const dx = Math.abs(this.map.exitPortal.x - this.player.gridX);
            const dy = Math.abs(this.map.exitPortal.y - this.player.gridY);
            if (dx <= 1 && dy <= 1) {
                if (this.monstersDefeated >= this.objectiveTarget) {
                    this.gameState = 'victory';
                    sounds.levelUp();
                    this.logMessage("Escaped through the portal! Victory!", '#80dd72');
                } else {
                    this.logMessage(`The portal is sealed. Defeat ${this.objectiveTarget - this.monstersDefeated} more monsters to unlock it.`, '#ff77a8');
                }
                interacted = true;
            }
        }

        if (!interacted) {
            this.logMessage("Nothing to interact with nearby.", '#ffffff');
        }
    }

    useHealthPotion() {
        if (this.gameState !== 'explore') return;
        if (this.inventory.healthPotions <= 0) {
            this.logMessage("No Health Potions left!", '#ff77a8');
            return;
        }
        if (this.playerStats.hp >= this.playerStats.maxHp) {
            this.logMessage("HP already full!", '#ffffff');
            return;
        }
        this.inventory.healthPotions--;
        const amt = Math.round(this.playerStats.maxHp * 0.5);
        this.playerStats.hp = Math.min(this.playerStats.maxHp, this.playerStats.hp + amt);
        sounds.heal();
        this.spawnFloatingText(`+${amt} HP`, this.player.x + 10, this.player.y - 15, '#ff77a8');
        this.logMessage(`Consumed Health Potion. Restored ${amt} HP.`, '#80dd72');
        this.updateHUD();
    }

    useManaPotion() {
        if (this.gameState !== 'explore') return;
        if (this.inventory.manaPotions <= 0) {
            this.logMessage("No Mana Potions left!", '#ff77a8');
            return;
        }
        if (this.playerStats.mp >= this.playerStats.maxMp) {
            this.logMessage("Mana already full!", '#ffffff');
            return;
        }
        this.inventory.manaPotions--;
        const amt = Math.round(this.playerStats.maxMp * 0.6);
        this.playerStats.mp = Math.min(this.playerStats.maxMp, this.playerStats.mp + amt);
        sounds.heal();
        this.spawnFloatingText(`+${amt} MP`, this.player.x + 10, this.player.y - 15, '#29adff');
        this.logMessage(`Consumed Mana Potion. Restored ${amt} MP.`, '#80dd72');
        this.updateHUD();
    }

    handleMonsterDefeat(mon) {
        mon.active = false;
        sounds.enemyDeath();
        this.monstersDefeated++;
        this.playerStats.gold += mon.gold;
        this.spawnFloatingText(`+${mon.exp} XP`, mon.x * TILE_SIZE + 10, mon.y * TILE_SIZE - 25, '#ffcd75');
        
        this.logMessage(`Defeated ${mon.name}! Found ${mon.gold} gold.`, '#ffcd75');
        this.playerStats.gainExp(mon.exp, (msg, col) => this.logMessage(msg, col), () => {
            this.spawnFloatingText("Level Up!", this.player.x + 10, this.player.y - 30, '#80dd72');
            this.spawnHealParticles(this.player.x + TILE_SIZE/2, this.player.y + TILE_SIZE/2);
        });

        this.spawnExplosionParticles(mon.x * TILE_SIZE + TILE_SIZE/2, mon.y * TILE_SIZE + TILE_SIZE/2, mon.color, 15);
        this.updateHUD();
    }

    logMessage(msg, color = '#ffffff') {
        const log = document.getElementById('combatLog');
        if (!log) return;
        const entry = document.createElement('div');
        entry.style.color = color;
        entry.innerText = `[${new Date().toLocaleTimeString(undefined, {hour12:false})}] ${msg}`;
        log.appendChild(entry);
        log.scrollTop = log.scrollHeight; 
    }

    updateHUD() {
        document.getElementById('lblLevel').innerText = this.playerStats.level;
        document.getElementById('lblGold').innerText = this.playerStats.gold;
        document.getElementById('lblFloor').innerText = this.floor;
        document.getElementById('lblATK').innerText = this.playerStats.baseAtk;
        document.getElementById('lblDEF').innerText = this.playerStats.baseDef;
        
        const hpPct = Math.max(0, (this.playerStats.hp / this.playerStats.maxHp) * 100);
        document.getElementById('barHP').style.width = `${hpPct}%`;
        document.getElementById('lblHP').innerText = `${this.playerStats.hp} / ${this.playerStats.maxHp}`;
        
        const mpPct = Math.max(0, (this.playerStats.mp / this.playerStats.maxMp) * 100);
        document.getElementById('barMP').style.width = `${mpPct}%`;
        document.getElementById('lblMP').innerText = `${this.playerStats.mp} / ${this.playerStats.maxMp}`;

        const expPct = Math.max(0, (this.playerStats.exp / this.playerStats.expNeeded) * 100);
        document.getElementById('barXP').style.width = `${expPct}%`;

        document.getElementById('countHealthPotion').innerText = this.inventory.healthPotions;
        document.getElementById('countManaPotion').innerText = this.inventory.manaPotions;
        document.getElementById('countGems').innerText = this.inventory.gems;

        const objStatus = document.getElementById('objectiveStatus');
        if (this.monstersDefeated >= this.objectiveTarget) {
            objStatus.innerHTML = "<span style='color: #80dd72; font-weight: bold;'>Portal is open! Find it to escape!</span>";
        } else {
            objStatus.innerHTML = `Portal Sealed: Defeat <span style='color: #ef7d57;'>${this.objectiveTarget - this.monstersDefeated}</span> more monsters.`;
        }
    }

    // --- Particle Effects Generators ---

    spawnFloatingText(text, x, y, color) {
        this.floatingTexts.push(new FloatingText(text, x, y, color));
    }

    spawnHitParticles(x, y, color) {
        for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 3;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: color,
                size: 3 + Math.random() * 3,
                life: 15 + Math.random() * 15
            });
        }
    }

    spawnHealParticles(x, y) {
        for (let i = 0; i < 15; i++) {
            this.particles.push({
                x: x + (Math.random() * 30 - 15),
                y: y + (Math.random() * 20 - 10),
                vx: (Math.random() * 0.8 - 0.4),
                vy: -(1 + Math.random() * 2), 
                color: '#80dd72',
                size: 2 + Math.random() * 3,
                life: 25 + Math.random() * 15
            });
        }
    }

    spawnExplosionParticles(x, y, color, count = 12) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 4;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: color,
                size: 4 + Math.random() * 4,
                life: 20 + Math.random() * 20
            });
        }
    }

    // --- Core Loops ---

    loop(timestamp) {
        this.frame++;
        
        if (this.playerStats.tailSwipeCooldown > 0) this.playerStats.tailSwipeCooldown--;
        if (this.playerStats.flameBreathCooldown > 0) this.playerStats.flameBreathCooldown--;
        if (this.playerStats.healCooldown > 0) this.playerStats.healCooldown--;

        if (this.gameState === 'explore') {
            this.updatePlayerMovement();
            this.updateMonsters();
            this.updateProjectiles();
            this.updateParticles();
            this.updateFloatingTexts();
            this.checkPlayerMonsterCollisions();
        }

        this.render();

        requestAnimationFrame((t) => this.loop(t));
    }

    updatePlayerMovement() {
        const p = this.player;

        const targetX = p.gridX * TILE_SIZE;
        const targetY = p.gridY * TILE_SIZE;
        
        const dx = targetX - p.x;
        const dy = targetY - p.y;

        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
            p.isMoving = true;
            p.x += Math.sign(dx) * Math.min(p.moveSpeed, Math.abs(dx));
            p.y += Math.sign(dy) * Math.min(p.moveSpeed, Math.abs(dy));
            
            p.animTimer++;
            if (p.animTimer % 8 === 0) {
                p.frame = p.frame === 1 ? 2 : 1;
            }
        } else {
            p.x = targetX;
            p.y = targetY;
            p.isMoving = false;
            p.frame = 1; 

            if (this.isFrozen()) return;

            let nextGridX = p.gridX;
            let nextGridY = p.gridY;

            if (this.keys['w'] || this.keys['arrowup']) {
                nextGridY--;
                this.facingDirection = 'up';
            } else if (this.keys['s'] || this.keys['arrowdown']) {
                nextGridY++;
                this.facingDirection = 'down';
            } else if (this.keys['a'] || this.keys['arrowleft']) {
                nextGridX--;
                this.facingDirection = 'left';
            } else if (this.keys['d'] || this.keys['arrowright']) {
                nextGridX++;
                this.facingDirection = 'right';
            }

            if ((nextGridX !== p.gridX || nextGridY !== p.gridY) && this.map.isWalkable(nextGridX, nextGridY)) {
                const monsterBlocking = this.monsters.some(m => m.active && m.x === nextGridX && m.y === nextGridY);
                if (!monsterBlocking) {
                    p.gridX = nextGridX;
                    p.gridY = nextGridY;
                }
            }
        }
    }

    updateMonsters() {
        this.monsters.forEach((mon) => {
            if (!mon.active) return;

            mon.moveCooldown--;

            if (mon.moveCooldown <= 0) {
                mon.moveCooldown = mon.speed + Math.floor(Math.random() * 20); 

                const px = this.player.gridX;
                const py = this.player.gridY;
                const mx = mon.x;
                const my = mon.y;

                const gridDist = Math.abs(px - mx) + Math.abs(py - my);
                
                if (gridDist <= 8 && gridDist > 1) {
                    let dx = Math.sign(px - mx);
                    let dy = Math.sign(py - my);

                    let nextX = mx;
                    let nextY = my;
                    
                    if (Math.abs(px - mx) >= Math.abs(py - my)) {
                        nextX += dx;
                    } else {
                        nextY += dy;
                    }

                    if (this.map.isWalkable(nextX, nextY)) {
                        const overlap = this.monsters.some(m => m.active && m.x === nextX && m.y === nextY);
                        const ontoPlayer = (nextX === px && nextY === py);

                        if (!overlap && !ontoPlayer) {
                            mon.x = nextX;
                            mon.y = nextY;
                        }
                    }
                }
                mon.animFrame = mon.animFrame === 0 ? 1 : 0;
            }
        });
    }

    updateProjectiles() {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];
            proj.x += proj.vx;
            proj.y += proj.vy;
            proj.life--;

            const gx = Math.floor((proj.x + proj.width/2) / TILE_SIZE);
            const gy = Math.floor((proj.y + proj.height/2) / TILE_SIZE);

            if (!this.map.isWalkable(gx, gy) && this.map.getTile(gx, gy) !== TILE_TYPES.PLANK) {
                this.spawnHitParticles(proj.x + proj.width/2, proj.y + proj.height/2, '#ef7d57');
                this.projectiles.splice(i, 1);
                continue;
            }

            let hit = false;
            for (let j = 0; j < this.monsters.length; j++) {
                const mon = this.monsters[j];
                if (!mon.active) continue;

                const mx = mon.x * TILE_SIZE;
                const my = mon.y * TILE_SIZE;
                if (proj.x < mx + TILE_SIZE &&
                    proj.x + proj.width > mx &&
                    proj.y < my + TILE_SIZE &&
                    proj.y + proj.height > my) {
                    
                    const dealt = mon.takeDamage(Math.round(proj.damage));
                    this.spawnFloatingText(`-${dealt}`, mon.x * TILE_SIZE + 10, mon.y * TILE_SIZE - 10, '#ef7d57');
                    this.spawnHitParticles(proj.x + proj.width/2, proj.y + proj.height/2, '#ef7d57');
                    
                    this.logMessage(`Flame Breath hit ${mon.name} for ${dealt} damage!`, '#ffffff');

                    if (mon.hp <= 0) {
                        this.handleMonsterDefeat(mon);
                    }

                    hit = true;
                    break;
                }
            }

            if (hit || proj.life <= 0) {
                this.projectiles.splice(i, 1);
            }
        }
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const part = this.particles[i];
            part.x += part.vx;
            part.y += part.vy;
            part.life--;
            if (part.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    updateFloatingTexts() {
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.update();
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }
    }

    checkPlayerMonsterCollisions() {
        this.monsters.forEach((mon) => {
            if (!mon.active) return;
            
            const dx = Math.abs(mon.x - this.player.gridX);
            const dy = Math.abs(mon.y - this.player.gridY);

            if (dx <= 1 && dy <= 1 && mon.moveCooldown === 1) {
                const rawDmg = Math.round(mon.atk * (0.8 + Math.random() * 0.4));
                const dealt = this.playerStats.takeDamage(rawDmg, mon.name, (msg, col) => this.logMessage(msg, col));
                
                this.spawnFloatingText(`-${dealt} HP`, this.player.x + 10, this.player.y - 10, '#b13e53');
                this.spawnHitParticles(this.player.x + TILE_SIZE/2, this.player.y + TILE_SIZE/2, '#b13e53');
                this.updateHUD();

                if (this.playerStats.hp <= 0) {
                    this.gameState = 'dead';
                    this.logMessage("YOU HAVE DEFEATED. Press Restart to try again.", '#b13e53');
                }
            }
        });
    }

    // --- Rendering Module ---

    render() {
        this.ctx.fillStyle = '#0f1016';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const menuStart = document.getElementById('screenStart');
        const menuGameOver = document.getElementById('screenGameOver');
        const menuVictory = document.getElementById('screenVictory');

        menuStart.classList.toggle('active', this.gameState === 'start');
        menuGameOver.classList.toggle('active', this.gameState === 'dead');
        menuVictory.classList.toggle('active', this.gameState === 'victory');

        if (this.gameState === 'start') {
            return;
        }

        this.camX = this.player.x - this.canvas.width / 2 + TILE_SIZE / 2;
        this.camY = this.player.y - this.canvas.height / 2 + TILE_SIZE / 2;

        const maxCamX = this.map.width * TILE_SIZE - this.canvas.width;
        const maxCamY = this.map.height * TILE_SIZE - this.canvas.height;
        this.camX = Math.max(0, Math.min(this.camX, maxCamX));
        this.camY = Math.max(0, Math.min(this.camY, maxCamY));

        this.ctx.save();
        this.ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

        const startX = Math.max(0, Math.floor(this.camX / TILE_SIZE));
        const endX = Math.min(this.map.width, Math.ceil((this.camX + this.canvas.width) / TILE_SIZE));
        const startY = Math.max(0, Math.floor(this.camY / TILE_SIZE));
        const endY = Math.min(this.map.height, Math.ceil((this.camY + this.canvas.height) / TILE_SIZE));

        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const tx = x * TILE_SIZE;
                const ty = y * TILE_SIZE;
                const type = this.map.getTile(x, y);
                const seed = this.map.seeds[y * this.map.width + x];

                if (type === TILE_TYPES.WATER) {
                    drawWaterTile(this.ctx, this.frame, tx, ty, TILE_SIZE);
                } else if (type === TILE_TYPES.PLANK) {
                    drawWaterTile(this.ctx, this.frame, tx, ty, TILE_SIZE);
                    drawSprite(this.ctx, 'plank', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.PATH) {
                    drawPathTile(this.ctx, seed, tx, ty, TILE_SIZE);
                } else if (type === TILE_TYPES.CARPET) {
                    drawSprite(this.ctx, 'carpet', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else {
                    // Grass base
                    drawGrassTile(this.ctx, seed, tx, ty, TILE_SIZE);
                    
                    if (type === TILE_TYPES.GRASS) {
                        if (seed < 0.05) {
                            drawSprite(this.ctx, 'flower', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                        }
                    } else if (type === TILE_TYPES.CROPS) {
                        drawSprite(this.ctx, 'crops', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                    }
                }
            }
        }

        // 3. Draw exit portal
        const portal = this.map.exitPortal;
        if (portal) {
            const portalActive = this.monstersDefeated >= this.objectiveTarget;
            this.ctx.save();
            this.ctx.fillStyle = portalActive ? `hsl(${(this.frame * 4) % 360}, 90%, 65%)` : '#5d275d';
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = portalActive ? '#80dd72' : '#5d275d';
            
            this.ctx.beginPath();
            this.ctx.ellipse(
                portal.x * TILE_SIZE + TILE_SIZE/2,
                portal.y * TILE_SIZE + TILE_SIZE/2,
                TILE_SIZE * 0.6,
                TILE_SIZE * 0.9,
                0, 0, Math.PI * 2
            );
            this.ctx.fill();

            this.ctx.strokeStyle = '#1a1c2c';
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
            this.ctx.restore();

            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = "8px 'Press Start 2P', monospace";
            this.ctx.textAlign = 'center';
            this.ctx.fillText("EXIT", portal.x * TILE_SIZE + TILE_SIZE/2, portal.y * TILE_SIZE - 10);
        }

        // 4. Draw chests
        this.map.chests.forEach((chest) => {
            const spriteName = chest.opened ? 'chest_open' : 'chest_closed';
            drawSprite(this.ctx, spriteName, chest.x * TILE_SIZE, chest.y * TILE_SIZE, { width: TILE_SIZE, height: TILE_SIZE });
        });

        // 5. Draw static obstacles (trees, rocks, houses, Castle walls)
        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const tx = x * TILE_SIZE;
                const ty = y * TILE_SIZE;
                const type = this.map.getTile(x, y);

                if (type === TILE_TYPES.TREE) {
                    drawSprite(this.ctx, 'tree', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.ROCK) {
                    drawSprite(this.ctx, 'rock', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.ANVIL) {
                    drawSprite(this.ctx, 'anvil', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.ROOF_LEFT) {
                    drawSprite(this.ctx, 'roof_left', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.ROOF_RIGHT) {
                    drawSprite(this.ctx, 'roof_right', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.WALL_WOOD) {
                    drawSprite(this.ctx, 'wall_wood', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.WALL_WINDOW) {
                    drawSprite(this.ctx, 'wall_window', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.DOOR) {
                    drawSprite(this.ctx, 'door', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.CASTLE_WALL) {
                    drawSprite(this.ctx, 'castle_wall', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                } else if (type === TILE_TYPES.THRONE) {
                    drawSprite(this.ctx, 'throne', tx, ty, { width: TILE_SIZE, height: TILE_SIZE });
                }
            }
        }

        // 6. Draw village and Castle NPCs
        this.map.npcs.forEach((npc) => {
            let spriteName = 'dragon_1'; // fallback
            if (npc.type === 'elder') spriteName = 'npc_elder';
            if (npc.type === 'merchant') spriteName = 'npc_merchant';
            if (npc.type === 'blacksmith') spriteName = 'npc_blacksmith';
            if (npc.type === 'king') spriteName = 'npc_king';

            drawSprite(this.ctx, spriteName, npc.x * TILE_SIZE, npc.y * TILE_SIZE, { 
                width: TILE_SIZE, 
                height: TILE_SIZE 
            });

            // Draw name tag badge
            this.ctx.save();
            this.ctx.font = "bold 13px 'VT323', monospace";
            const textWidth = this.ctx.measureText(npc.name).width;
            const padX = 8;
            const badgeW = textWidth + padX * 2;
            const badgeH = 16;
            const bx = npc.x * TILE_SIZE + TILE_SIZE/2 - badgeW/2;
            const by = npc.y * TILE_SIZE - 22;

            // Draw dark translucent banner
            this.ctx.fillStyle = 'rgba(15, 16, 22, 0.85)';
            this.ctx.fillRect(bx, by, badgeW, badgeH);

            // Gold border
            this.ctx.strokeStyle = '#b8860b';
            this.ctx.lineWidth = 1.5;
            this.ctx.strokeRect(bx, by, badgeW, badgeH);

            // Draw name text
            this.ctx.fillStyle = '#ffcd75';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(npc.name, npc.x * TILE_SIZE + TILE_SIZE/2, by + badgeH/2 + 1);
            this.ctx.restore();
        });

        // 7. Draw active monsters
        this.monsters.forEach((mon) => {
            if (!mon.active) return;
            
            let spriteName = mon.type;
            if (mon.type === 'slime') {
                spriteName = mon.animFrame === 0 ? 'slime_1' : 'slime_2';
            } else if (mon.type === 'skeleton') {
                spriteName = mon.animFrame === 0 ? 'skeleton_1' : 'skeleton_2';
            }

            drawSprite(this.ctx, spriteName, mon.x * TILE_SIZE, mon.y * TILE_SIZE, { 
                width: TILE_SIZE, 
                height: TILE_SIZE 
            });

            if (mon.hp < mon.maxHp) {
                const barWidth = 36;
                const barHeight = 4;
                const bx = mon.x * TILE_SIZE + (TILE_SIZE - barWidth) / 2;
                const by = mon.y * TILE_SIZE - 8;

                this.ctx.fillStyle = '#b13e53';
                this.ctx.fillRect(bx, by, barWidth, barHeight);
                
                const hpPct = mon.hp / mon.maxHp;
                this.ctx.fillStyle = '#38b764';
                this.ctx.fillRect(bx, by, barWidth * hpPct, barHeight);
            }
        });

        // 8. Draw Player (Dragon)
        const p = this.player;
        const playerSprite = `dragon_${p.frame}`;
        const flipX = this.facingDirection === 'left';
        
        drawSprite(this.ctx, playerSprite, p.x, p.y, { 
            width: TILE_SIZE, 
            height: TILE_SIZE,
            flipX: flipX
        });

        // 9. Draw Projectiles
        this.projectiles.forEach((proj) => {
            let rot = 0;
            if (proj.dir === 'left') rot = Math.PI;
            if (proj.dir === 'up') rot = -Math.PI / 2;
            if (proj.dir === 'down') rot = Math.PI / 2;

            this.ctx.save();
            this.ctx.translate(proj.x + proj.width/2, proj.y + proj.height/2);
            this.ctx.rotate(rot);
            drawSprite(this.ctx, 'fireball', -proj.width/2, -proj.height/2, { 
                width: proj.width, 
                height: proj.height 
            });
            this.ctx.restore();
        });

        // 10. Draw Tail Swipe effect
        if (this.swipeAnim.active) {
            this.ctx.save();
            this.ctx.strokeStyle = 'rgba(167, 240, 112, 0.6)';
            this.ctx.lineWidth = 6;
            this.ctx.beginPath();
            this.ctx.arc(
                this.swipeAnim.x + TILE_SIZE/2,
                this.swipeAnim.y + TILE_SIZE/2,
                1.3 * TILE_SIZE,
                0, Math.PI * 2
            );
            this.ctx.stroke();
            this.ctx.restore();

            this.swipeAnim.timer--;
            if (this.swipeAnim.timer <= 0) {
                this.swipeAnim.active = false;
            }
        }

        // 11. Draw Particles
        this.particles.forEach((part) => {
            this.ctx.fillStyle = part.color;
            this.ctx.fillRect(part.x, part.y, part.size, part.size);
        });

        // 12. Draw Floating text
        this.floatingTexts.forEach((ft) => ft.draw(this.ctx));

        this.ctx.restore();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const engine = new GameEngine();
    engine.init();
});
