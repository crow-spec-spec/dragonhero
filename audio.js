// audio.js - Retro Chiptune Synthesizer using Web Audio API
// Generates all sound effects dynamically without external asset dependencies.

let audioCtx = null;

function getAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Resume context if suspended (browser security policy)
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

// Play a synthesized sound effect
export const sounds = {
    // Swipe/Swing: high to low pitch sweep
    swing() {
        try {
            const ctx = getAudioContext();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(400, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.15);

            gain.gain.setValueAtTime(0.15, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.15);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.15);
        } catch (e) { console.warn(e); }
    },

    // Fire breath: noise-like explosion / sizzle
    fire() {
        try {
            const ctx = getAudioContext();
            
            // Create noise buffer
            const bufferSize = ctx.sampleRate * 0.25; // 0.25 seconds
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = ctx.createBufferSource();
            noise.buffer = buffer;

            // Lowpass filter for explosion weight
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(800, ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.25);

            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            noise.start();
            noise.stop(ctx.currentTime + 0.25);
        } catch (e) { console.warn(e); }
    },

    // Player hit: crunching noise/buzz
    hit() {
        try {
            const ctx = getAudioContext();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(40, ctx.currentTime + 0.12);

            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.12);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.12);
        } catch (e) { console.warn(e); }
    },

    // Enemy Death: low noise decay
    enemyDeath() {
        try {
            const ctx = getAudioContext();
            
            const bufferSize = ctx.sampleRate * 0.4;
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(300, ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.4);

            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.25, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            noise.start();
            noise.stop(ctx.currentTime + 0.4);
        } catch (e) { console.warn(e); }
    },

    // Heal spell: ascending high-pitch chimes
    heal() {
        try {
            const ctx = getAudioContext();
            const now = ctx.currentTime;
            
            const notes = [330, 440, 554, 659, 880]; // E4, A4, C#5, E5, A5
            notes.forEach((freq, index) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + index * 0.06);

                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(0.08, now + index * 0.06 + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.06 + 0.25);

                osc.connect(gain);
                gain.connect(ctx.destination);

                osc.start(now + index * 0.06);
                osc.stop(now + index * 0.06 + 0.25);
            });
        } catch (e) { console.warn(e); }
    },

    // Level Up: celebratory fanfare
    levelUp() {
        try {
            const ctx = getAudioContext();
            const now = ctx.currentTime;

            // Arpeggio notes: C4 (261.63), G4 (392.00), C5 (523.25), E5 (659.25), G5 (783.99), C6 (1046.50)
            const fanfare = [261.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
            fanfare.forEach((freq, index) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();

                osc.type = 'square';
                osc.frequency.setValueAtTime(freq, now + index * 0.08);

                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(0.07, now + index * 0.08 + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.35);

                osc.connect(gain);
                gain.connect(ctx.destination);

                osc.start(now + index * 0.08);
                osc.stop(now + index * 0.08 + 0.4);
            });
        } catch (e) { console.warn(e); }
    },

    // Chest open sound
    chest() {
        try {
            const ctx = getAudioContext();
            const now = ctx.currentTime;
            
            // Creak note (low pitch, sliding up slightly)
            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(120, now);
            osc1.frequency.linearRampToValueAtTime(220, now + 0.15);
            gain1.gain.setValueAtTime(0.08, now);
            gain1.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            osc1.start();
            osc1.stop(now + 0.15);

            // Gold sparkle notes
            const chimeNotes = [523.25, 659.25, 783.99]; // C5, E5, G5
            chimeNotes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + 0.1 + idx * 0.05);
                gain.gain.setValueAtTime(0.1, now + 0.1 + idx * 0.05);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1 + idx * 0.05 + 0.2);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + 0.1 + idx * 0.05);
                osc.stop(now + 0.1 + idx * 0.05 + 0.2);
            });
        } catch (e) { console.warn(e); }
    }
};
