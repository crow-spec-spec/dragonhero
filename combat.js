// combat.js - Dragon RPG Combat, Statistics, and NPC Dialogue Configs
// Manages player and monster stats, combat logs, level scaling, and dialogs.

import { sounds } from './audio.js';

export class PlayerStats {
    constructor() {
        this.level = 1;
        this.exp = 0;
        this.expNeeded = 100;
        this.hp = 100;
        this.maxHp = 100;
        this.mp = 50;
        this.maxMp = 50;
        this.gold = 50; // Starting gold boosted to 50 for King's blessing
        this.baseAtk = 18;
        this.baseDef = 6;
        
        // Cooldown timers
        this.tailSwipeCooldown = 0;
        this.flameBreathCooldown = 0;
        this.healCooldown = 0;

        // Upgrade Levels (Blacksmith shop tracking)
        this.clawLevel = 1;
        this.scaleLevel = 1;
    }

    gainExp(amount, logFn, levelUpCallback) {
        this.exp += amount;
        logFn(`Gained ${amount} EXP!`, '#ffcd75');
        
        if (this.exp >= this.expNeeded) {
            this.levelUp(logFn, levelUpCallback);
        }
    }

    levelUp(logFn, levelUpCallback) {
        this.level++;
        this.exp -= this.expNeeded;
        this.expNeeded = this.level * 100;
        
        this.maxHp += 25;
        this.maxMp += 15;
        this.hp = this.maxHp;
        this.mp = this.maxMp;
        this.baseAtk += 5;
        this.baseDef += 3;

        sounds.levelUp();
        logFn(`LEVEL UP! You reached Level ${this.level}!`, '#80dd72');
        if (levelUpCallback) levelUpCallback();
    }

    castFlameBreath(logFn) {
        const cost = 8;
        if (this.mp < cost) {
            logFn("Not enough Mana (requires 8 MP)!", '#ff77a8');
            return false;
        }
        this.mp -= cost;
        this.flameBreathCooldown = 30;
        sounds.fire();
        logFn("Dragon breathed fire!", '#ef7d57');
        return true;
    }

    castTailSwipe(logFn) {
        if (this.tailSwipeCooldown > 0) {
            logFn("Tail Swipe is on cooldown!", '#ff77a8');
            return false;
        }
        this.tailSwipeCooldown = 45;
        sounds.swing();
        logFn("Dragon swiped its tail!", '#a7f070');
        return true;
    }

    castDragonHeal(logFn) {
        const cost = 15;
        if (this.mp < cost) {
            logFn("Not enough Mana (requires 15 MP)!", '#ff77a8');
            return false;
        }
        if (this.hp >= this.maxHp) {
            logFn("HP is already full!", '#ffffff');
            return false;
        }
        
        this.mp -= cost;
        const healAmt = 35 + Math.floor(Math.random() * 10);
        const actualHeal = Math.min(healAmt, this.maxHp - this.hp);
        this.hp += actualHeal;

        sounds.heal();
        logFn(`Casted Dragon Heal! Restored ${actualHeal} HP.`, '#80dd72');
        return actualHeal;
    }

    takeDamage(rawDamage, sourceName, logFn) {
        const damage = Math.max(1, rawDamage - Math.floor(this.baseDef * 0.75));
        this.hp = Math.max(0, this.hp - damage);
        sounds.hit();
        logFn(`Took ${damage} damage from ${sourceName}!`, '#b13e53');
        return damage;
    }
}

export class Monster {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.active = true;
        this.animFrame = 0;
        this.moveCooldown = 60; 

        this.initStats();
    }

    initStats() {
        switch (this.type) {
            case 'slime':
                this.name = 'Green Slime';
                this.maxHp = 30;
                this.hp = 30;
                this.atk = 10;
                this.def = 2;
                this.exp = 20;
                this.gold = 6;
                this.color = '#a7f070';
                this.speed = 100; 
                break;
            case 'skeleton':
                this.name = 'Skeletal Warrior';
                this.maxHp = 65;
                this.hp = 65;
                this.atk = 18;
                this.def = 6;
                this.exp = 45;
                this.gold = 15;
                this.color = '#cfc6b8';
                this.speed = 70; 
                break;
            case 'goblin':
                this.name = 'Fire Elemental';
                this.maxHp = 85;
                this.hp = 85;
                this.atk = 25;
                this.def = 8;
                this.exp = 75;
                this.gold = 25;
                this.color = '#ef7d57';
                this.speed = 50; 
                break;
        }
    }

    takeDamage(rawDamage) {
        const damage = Math.max(1, rawDamage - this.def);
        this.hp = Math.max(0, this.hp - damage);
        return damage;
    }
}

// Dialogues database
export const NPC_DIALOGUES = {
    king: [
        "King Ignis: Waken at last, child of the flame! Our kingdom has been sealed by a dark forest curse.",
        "King Ignis: Woodland monsters have overrun our borders to the east, past the village.",
        "King Ignis: Venture forth, talk to the villagers, sharpen your claws, and clear the portal!",
        "King Ignis: Take this starting gold (50 Gold) as my royal blessing. Good luck, little dragon!"
    ],
    elder: [
        "Elder Robert: Ah! The King sent you. Prepare yourself before crossing the bridge.",
        "Elder Robert: The dimensional portal lies at the far eastern edge. We trust in your flame breath!"
    ],
    merchant: [
        "Shopkeeper Pip: Welcome, welcome! Looking for potion boosters? They cost 15 gold each."
    ],
    blacksmith: [
        "Blacksmith Kael: Claws feeling blunt? Scales soft? I can refine them if you've got the gold."
    ]
};

// Float texts
export class FloatingText {
    constructor(text, x, y, color = '#ffffff') {
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.alpha = 1.0;
        this.life = 45; 
        this.vy = -1.2; 
    }

    update() {
        this.y += this.vy;
        this.life--;
        this.alpha = this.life / 45.0;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.font = "bold 14px 'Press Start 2P', monospace";
        ctx.strokeStyle = '#1a1c2c';
        ctx.lineWidth = 4;
        ctx.strokeText(this.text, this.x, this.y);
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}
