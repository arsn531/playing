/**
 * 黄金の稲穂：収穫インクリメンタル
 * HTML5 Canvas + バッチ高速収穫処理 + 稲進化 + ノードスキルツリー + 実績 + プレステージ
 */

// ==========================================
// 0. オーバーレイ表示制御ヘルパー（クリック遮断の完全防止）
// ==========================================

function setOverlayOpen(elementOrId, isOpen) {
    const el = typeof elementOrId === "string" ? document.getElementById(elementOrId) : elementOrId;
    if (!el) return;
    if (isOpen) {
        el.classList.add("is-open");
    } else {
        el.classList.remove("is-open");
    }
}

function isOverlayOpen(elementOrId) {
    const el = typeof elementOrId === "string" ? document.getElementById(elementOrId) : elementOrId;
    return !!(el && el.classList.contains("is-open"));
}

// ==========================================
// 1. 設定管理 (localStorage保存)
// ==========================================

const SETTINGS_KEY = "golden_rice_settings_v1";

const DEFAULT_SETTINGS = {
    bgmEnabled: true,
    bgmVolume: 0.45,
    seEnabled: true,
    seVolume: 0.65,
    fpsLimit: 0,
    reduceMotion: false
};

let settings = loadSettings();

function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (e) {
        return { ...DEFAULT_SETTINGS };
    }
}

function saveSettings() {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
        console.error("Failed to save settings:", e);
    }
}

function applyMotionSetting() {
    if (settings.reduceMotion) {
        document.body.classList.add("reduce-motion");
    } else {
        document.body.classList.remove("reduce-motion");
    }
}
applyMotionSetting();

// ==========================================
// 1.5 Web Audio API サウンドエンジン (和風BGM & 各種効果音)
// ==========================================

class JapaneseAudioEngine {
    constructor() {
        this.ctx = null;
        this.bgmGain = null;
        this.seGain = null;
        this.bgmTimer = null;
        this.bgmStep = 0;
        this.isUnlocked = false;
        this.lastSeTimestamps = {};

        this.melodyNotes = [
            293.66, 329.63, 369.99, 440.00, 493.88,
            587.33, 659.25, 739.99, 880.00
        ];
        this.melodySeq = [
            5, -1, 4, 3, 2, -1, 3, 4,
            5, -1, 6, 5, 4, -1, -1, -1,
            6, -1, 5, 4, 3, -1, 2, 0,
            2, -1, 3, 4, 3, -1, -1, -1
        ];
        this.bassSeq = [
            0, 3, 5, 3, 2, 4, 5, 4,
            0, 3, 5, 3, 1, 3, 4, 3,
            2, 5, 6, 5, 0, 3, 5, 3,
            1, 3, 4, 3, 0, 3, 5, -1
        ];
    }

    initContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();

            this.bgmGain = this.ctx.createGain();
            this.bgmGain.gain.value = settings.bgmEnabled ? settings.bgmVolume * 0.35 : 0;
            this.bgmGain.connect(this.ctx.destination);

            this.seGain = this.ctx.createGain();
            this.seGain.gain.value = settings.seEnabled ? settings.seVolume : 0;
            this.seGain.connect(this.ctx.destination);
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => { });
        }
        this.isUnlocked = true;
        this.updateBgmLoopState();
    }

    updateVolumes() {
        if (this.bgmGain && this.ctx) {
            const targetBgm = settings.bgmEnabled ? settings.bgmVolume * 0.35 : 0;
            this.bgmGain.gain.setTargetAtTime(targetBgm, this.ctx.currentTime, 0.03);
        }
        if (this.seGain && this.ctx) {
            const targetSe = settings.seEnabled ? settings.seVolume : 0;
            this.seGain.gain.setTargetAtTime(targetSe, this.ctx.currentTime, 0.03);
        }
        this.updateBgmLoopState();
    }

    updateBgmLoopState() {
        if (!this.ctx || !this.isUnlocked) return;
        if (settings.bgmEnabled && settings.bgmVolume > 0) {
            if (!this.bgmTimer) {
                this.bgmTimer = setInterval(() => this.tickBgm(), 285);
            }
        } else {
            if (this.bgmTimer) {
                clearInterval(this.bgmTimer);
                this.bgmTimer = null;
            }
        }
    }

    tickBgm() {
        if (!this.ctx || this.ctx.state !== "running" || !settings.bgmEnabled) return;
        const now = this.ctx.currentTime;
        const step = this.bgmStep % this.melodySeq.length;

        const bassIdx = this.bassSeq[step];
        if (bassIdx >= 0 && this.melodyNotes[bassIdx]) {
            const freq = this.melodyNotes[bassIdx] * 0.5;
            this.playKotoPluck(freq, now, 0.75, 0.22);
        }

        const melIdx = this.melodySeq[step];
        if (melIdx >= 0 && this.melodyNotes[melIdx]) {
            const freq = this.melodyNotes[melIdx];
            this.playFluteTone(freq, now, 0.55, 0.18);
        }

        this.bgmStep++;
    }

    playKotoPluck(freq, startTime, duration, peakGain) {
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, startTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.004, startTime + 0.08);
        osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.25);

        osc2.type = "sine";
        osc2.frequency.setValueAtTime(freq * 2, startTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1400, startTime);
        filter.frequency.exponentialRampToValueAtTime(320, startTime + duration);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.bgmGain);

        osc.start(startTime);
        osc2.start(startTime);
        osc.stop(startTime + duration + 0.05);
        osc2.stop(startTime + duration + 0.05);
    }

    playFluteTone(freq, startTime, duration, peakGain) {
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, startTime);

        lfo.type = "sine";
        lfo.frequency.setValueAtTime(5.2, startTime);
        lfoGain.gain.setValueAtTime(3.0, startTime);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(this.bgmGain);

        osc.start(startTime);
        lfo.start(startTime);
        osc.stop(startTime + duration + 0.05);
        lfo.stop(startTime + duration + 0.05);
    }

    playSE(type) {
        if (!settings.seEnabled || settings.seVolume <= 0) return;
        if (!this.ctx) this.initContext();
        if (!this.ctx || this.ctx.state !== "running") return;

        // 超高速攻撃時の音割れ＆WebAudioノード過多を防止（同種SEの最小間隔制限）
        const nowMs = performance.now();
        const minCooldown = (type === "hit" || type === "crit" || type === "harvest" || type === "swing") ? 55 : 0;
        if (minCooldown > 0) {
            const last = this.lastSeTimestamps[type] || 0;
            if (nowMs - last < minCooldown) return;
            this.lastSeTimestamps[type] = nowMs;
        }

        const now = this.ctx.currentTime;

        switch (type) {
            case "swing": {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(380, now);
                osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
                gain.gain.setValueAtTime(0.16, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
                osc.connect(gain);
                gain.connect(this.seGain);
                osc.start(now);
                osc.stop(now + 0.12);
                break;
            }

            case "hit": {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = "triangle";
                osc.frequency.setValueAtTime(240, now);
                osc.frequency.exponentialRampToValueAtTime(85, now + 0.09);
                gain.gain.setValueAtTime(0.26, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.connect(gain);
                gain.connect(this.seGain);
                osc.start(now);
                osc.stop(now + 0.1);
                break;
            }

            case "crit": {
                [587.33, 880, 1174.66].forEach((f, idx) => {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = idx === 0 ? "sawtooth" : "triangle";
                    osc.frequency.setValueAtTime(f, now);
                    osc.frequency.exponentialRampToValueAtTime(f * 0.75, now + 0.18);
                    gain.gain.setValueAtTime(0.20 / (idx + 1), now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                    osc.connect(gain);
                    gain.connect(this.seGain);
                    osc.start(now);
                    osc.stop(now + 0.19);
                });
                break;
            }

            case "harvest": {
                [659.25, 987.77].forEach((f, i) => {
                    const t = now + i * 0.045;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.setValueAtTime(f, t);
                    gain.gain.setValueAtTime(0.24, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
                    osc.connect(gain);
                    gain.connect(this.seGain);
                    osc.start(t);
                    osc.stop(t + 0.24);
                });
                break;
            }

            case "evolve": {
                const notes = [440, 554.37, 659.25, 880, 1108.73];
                notes.forEach((f, i) => {
                    const t = now + i * 0.065;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(f, t);
                    gain.gain.setValueAtTime(0.28, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
                    osc.connect(gain);
                    gain.connect(this.seGain);
                    osc.start(t);
                    osc.stop(t + 0.36);
                });
                break;
            }

            case "buy": {
                [523.25, 783.99].forEach((f, i) => {
                    const t = now + i * 0.035;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(f, t);
                    gain.gain.setValueAtTime(0.22, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
                    osc.connect(gain);
                    gain.connect(this.seGain);
                    osc.start(t);
                    osc.stop(t + 0.15);
                });
                break;
            }

            case "timeup": {
                const notes = [587.33, 440.00, 293.66];
                notes.forEach((f, i) => {
                    const t = now + i * 0.14;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.setValueAtTime(f, t);
                    gain.gain.setValueAtTime(0.32, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
                    osc.connect(gain);
                    gain.connect(this.seGain);
                    osc.start(t);
                    osc.stop(t + 0.46);
                });
                break;
            }

            case "prestige": {
                const notes = [293.66, 440.00, 587.33, 739.99, 880.00, 1174.66];
                notes.forEach((f, i) => {
                    const t = now + i * 0.08;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.setValueAtTime(f, t);
                    gain.gain.setValueAtTime(0.25, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
                    osc.connect(gain);
                    gain.connect(this.seGain);
                    osc.start(t);
                    osc.stop(t + 0.66);
                });
                break;
            }
        }
    }
}

const audio = new JapaneseAudioEngine();

function unlockAudioOnFirstGesture() {
    audio.initContext();
    window.removeEventListener("pointerdown", unlockAudioOnFirstGesture);
    window.removeEventListener("keydown", unlockAudioOnFirstGesture);
}
window.addEventListener("pointerdown", unlockAudioOnFirstGesture);
window.addEventListener("keydown", unlockAudioOnFirstGesture);

// ==========================================
// 2. マスターデータ定義
// ==========================================

const RICE_SPECIES = [
    { name: "くず米", baseHp: 5, baseValue: 10, color: "#a8a29e", earColor: "#d6d3d1" },
    { name: "古古米", baseHp: 14, baseValue: 35, color: "#eab308", earColor: "#fde047" },
    { name: "並米", baseHp: 38, baseValue: 120, color: "#f59e0b", earColor: "#fcd34d" },
    { name: "銘柄米", baseHp: 105, baseValue: 420, color: "#f97316", earColor: "#fdba74" },
    { name: "特Aブランド米", baseHp: 290, baseValue: 1500, color: "#ef4444", earColor: "#fca5a5" },
    { name: "献上米", baseHp: 820, baseValue: 5500, color: "#ec4899", earColor: "#f9a8d4" },
    { name: "黄金米", baseHp: 2400, baseValue: 22000, color: "#eab308", earColor: "#fef08a" },
    { name: "神饌米", baseHp: 7200, baseValue: 95000, color: "#10b981", earColor: "#6ee7b7" },
    { name: "天照の稲穂", baseHp: 22000, baseValue: 420000, color: "#38bdf8", earColor: "#bae6fd" },
    { name: "豊穣神の原初米", baseHp: 70000, baseValue: 2000000, color: "#c084fc", earColor: "#e9d5ff" },
    { name: "星屑の銀河米", baseHp: 230000, baseValue: 10000000, color: "#818cf8", earColor: "#c7d2fe" },
    { name: "竜宮の玉手箱米", baseHp: 780000, baseValue: 52000000, color: "#2dd4bf", earColor: "#99f6e4" },
    { name: "世界樹の聖実米", baseHp: 2700000, baseValue: 280000000, color: "#4ade80", earColor: "#bbf7d0" },
    { name: "創世の黄金神穀", baseHp: 9500000, baseValue: 1600000000, color: "#fbbf24", earColor: "#fef9c3" },
    { name: "虚空の星辰米", baseHp: 35000000, baseValue: 9500000000, color: "#a78bfa", earColor: "#ede9fe" },
    { name: "永劫の輪廻米", baseHp: 130000000, baseValue: 60000000000, color: "#fb7185", earColor: "#ffe4e6" },
    { name: "次元超越・極光米", baseHp: 500000000, baseValue: 400000000000, color: "#22d3ee", earColor: "#cffafe" },
    { name: "宇宙創成・究極神稲", baseHp: 2000000000, baseValue: 3000000000000, color: "#facc15", earColor: "#ffffff" },
    { name: "太古の霊峰米", baseHp: 8500000000, baseValue: 22000000000000, color: "#34d399", earColor: "#d1fae5" },
    { name: "蓬莱の仙境米", baseHp: 36000000000, baseValue: 160000000000000, color: "#60a5fa", earColor: "#dbeafe" },
    { name: "日月星辰の調和米", baseHp: 150000000000, baseValue: 1200000000000000, color: "#f472b6", earColor: "#fce7f3" },
    { name: "時空超越・白銀稲", baseHp: 650000000000, baseValue: 9000000000000000, color: "#e2e8f0", earColor: "#ffffff" },
    { name: "混沌創世・黒曜稲", baseHp: 2800000000000, baseValue: 70000000000000000, color: "#94a3b8", earColor: "#f8fafc" },
    { name: "天界の涅槃神穀", baseHp: 12000000000000, baseValue: 550000000000000000, color: "#fde047", earColor: "#fefce8" },
    { name: "森羅万象・真髄米", baseHp: 52000000000000, baseValue: 4500000000000000000, color: "#a3e635", earColor: "#ecfccb" },
    { name: "多元宇宙・境界稲", baseHp: 230000000000000, baseValue: 38000000000000000000, color: "#38bdf8", earColor: "#f0f9ff" },
    { name: "無限回廊・久遠米", baseHp: 1000000000000000, baseValue: 320000000000000000000, color: "#e879f9", earColor: "#fdf4ff" },
    { name: "絶対神域・真理の黄金穂", baseHp: 4500000000000000, baseValue: 2800000000000000000000, color: "#fbbf24", earColor: "#ffffff" }
];

const MAX_GRADE_PER_SPECIES = 5;

const SKILL_NODES = [
    // 中央コア
    {
        id: "rice_evolution",
        title: "品種改良・等級昇格",
        category: "稲の進化",
        x: 0, y: 0,
        maxLevel: Infinity,
        baseCost: 15,
        costMult: 1.55,
        parent: null,
        icon: "🌾",
        desc: "稲のグレードを+1上昇させ、売値を大幅に高めます。グレード5で強化すると次の品種のグレード1に進化（体力が上昇）します。最高品種到達後は5グレードごとに体力が上昇し無限に強化できます。",
        effectText: (lv) => {
            const info = getRiceStatsFromTotalTier(lv);
            return `${info.name} (G${info.grade}) / 売値 ${formatNumber(info.value)}円`;
        }
    },
    // 左上ツリー（攻撃力）
    {
        id: "sharp_sickle",
        title: "鎌の研磨",
        category: "攻撃力",
        x: -170, y: -90,
        maxLevel: 60,
        baseCost: 10,
        costMult: 1.38,
        parent: "rice_evolution",
        icon: "⚔️",
        desc: "鎌の切れ味を鋭くし、1回のスイングで与える基本ダメージを増加させます。",
        effectText: (lv) => `基本ダメージ: ${formatNumber(1 + lv)}`
    },
    {
        id: "crit_mastery",
        title: "秘伝・一閃",
        category: "会心",
        x: -330, y: -170,
        maxLevel: 25,
        baseCost: 120,
        costMult: 1.55,
        parent: "sharp_sickle",
        icon: "💥",
        desc: "一定確率で会心の一撃が発生し、3倍のダメージを与えます。",
        effectText: (lv) => `会心率: ${Math.min(100, lv * 4)}% (3.0倍ダメ)`
    },
    {
        id: "heavy_blade",
        title: "業物の大鎌",
        category: "攻撃力",
        x: -330, y: -40,
        maxLevel: 40,
        baseCost: 250,
        costMult: 1.6,
        parent: "sharp_sickle",
        icon: "🌙",
        desc: "基本ダメージに強力な乗算ボーナスを与えます。",
        effectText: (lv) => `ダメージ倍率: ×${(1 + lv * 0.35).toFixed(2)}`
    },
    {
        id: "god_slayer_edge",
        title: "神殺しの刃紋",
        category: "極限攻撃",
        x: -490, y: -110,
        maxLevel: 30,
        baseCost: 15000,
        costMult: 1.85,
        parent: "heavy_blade",
        icon: "🔱",
        desc: "高体力の上位品種を断ち切るため、最終攻撃力をさらに乗算強化します。",
        effectText: (lv) => `極限攻撃倍率: ×${(1 + lv * 0.6).toFixed(2)}`
    },
    {
        id: "crimson_blade",
        title: "紅蓮の妖刀鎌",
        category: "極限攻撃",
        x: -640, y: -190,
        maxLevel: 35,
        baseCost: 250000,
        costMult: 1.9,
        parent: "god_slayer_edge",
        icon: "🗡️",
        desc: "燃え盛る刃が稲穂を一刀両断し、基本ダメージに大きな加算ボーナスを与えます。",
        effectText: (lv) => `追加基本ダメージ: +${formatNumber(lv * 25)}`
    },
    {
        id: "fatal_execution",
        title: "必殺・天衣無縫",
        category: "会心",
        x: -490, y: -230,
        maxLevel: 25,
        baseCost: 45000,
        costMult: 1.8,
        parent: "crit_mastery",
        icon: "💫",
        desc: "会心の一撃の威力倍率をさらに引き上げます。",
        effectText: (lv) => `会心倍率: ${(3.0 + lv * 0.25).toFixed(2)} 倍`
    },
    {
        id: "infinity_edge",
        title: "無窮の星砕き",
        category: "極限攻撃",
        x: -790, y: -110,
        maxLevel: 30,
        baseCost: 15000000,
        costMult: 2.1,
        parent: "crimson_blade",
        icon: "🌌",
        desc: "星々をも断つ究極の切れ味により、最終攻撃力を大幅に乗算強化します。",
        effectText: (lv) => `星砕き倍率: ×${(1 + lv * 1.2).toFixed(2)}`
    },

    // 右上ツリー（攻撃速度・手数）
    {
        id: "swing_speed",
        title: "神速の刈り取り",
        category: "攻撃速度",
        x: 170, y: -90,
        maxLevel: 35,
        baseCost: 15,
        costMult: 1.45,
        parent: "rice_evolution",
        icon: "⚡",
        desc: "鎌を振る間隔（初期3.0秒）を短縮し、より高頻度で稲を刈り取ります。",
        effectText: (lv) => `攻撃間隔: ${getSwingInterval(lv).toFixed(2)} 秒`
    },
    {
        id: "double_strike",
        title: "二連斬り",
        category: "手数",
        x: 330, y: -170,
        maxLevel: 20,
        baseCost: 150,
        costMult: 1.65,
        parent: "swing_speed",
        icon: "🌪️",
        desc: "スイング時に確率で追加の斬撃を繰り出します。",
        effectText: (lv) => `追撃発生率: ${Math.min(100, lv * 5)}%`
    },
    {
        id: "overkill_carry",
        title: "余剰ダメージ貫通",
        category: "効率",
        x: 330, y: -40,
        maxLevel: 1,
        baseCost: 500,
        costMult: 1,
        parent: "swing_speed",
        icon: "🔥",
        desc: "稲の体力を上回るダメージを与えた際、余剰ダメージが次の新しい稲にそのまま引き継がれます！",
        effectText: (lv) => lv > 0 ? "解放済み（余剰ダメージ貫通）" : "未解放"
    },
    {
        id: "triple_slash",
        title: "三連・燕返し",
        category: "手数",
        x: 490, y: -230,
        maxLevel: 20,
        baseCost: 40000,
        costMult: 1.85,
        parent: "double_strike",
        icon: "🦅",
        desc: "スイング時に確率でさらに+2回の連続斬撃を叩き込みます。",
        effectText: (lv) => `三連撃発生率: ${Math.min(100, lv * 5)}%`
    },
    {
        id: "phantom_afterimage",
        title: "残像の分身刃",
        category: "攻撃速度",
        x: 490, y: -110,
        maxLevel: 25,
        baseCost: 85000,
        costMult: 1.9,
        parent: "swing_speed",
        icon: "👥",
        desc: "目にも留まらぬ残像が同時に斬りつけ、スイング毎の攻撃回数を底上げします。",
        effectText: (lv) => `攻撃手数倍率: ×${(1 + lv * 0.12).toFixed(2)}`
    },
    {
        id: "overdrive_reap",
        title: "神域・零距離連斬",
        category: "手数",
        x: 650, y: -170,
        maxLevel: 25,
        baseCost: 5000000,
        costMult: 2.05,
        parent: "phantom_afterimage",
        icon: "☄️",
        desc: "限界を超えた高速連撃により、最終攻撃手数をさらに乗算強化します。",
        effectText: (lv) => `連斬倍率: ×${(1 + lv * 0.25).toFixed(2)}`
    },

    // 上部ツリー（同時収穫本数増加・広範囲刈り取り）
    {
        id: "wide_sickle",
        title: "二条刈りの大鎌",
        category: "同時収穫",
        x: 0, y: -165,
        maxLevel: 15,
        baseCost: 180,
        costMult: 1.85,
        parent: "rice_evolution",
        icon: "🌾",
        desc: "1回のスイングで同時に刈り取る稲の総数を増やします（同時ダメージ＆同時収穫）。",
        effectText: (lv) => `同時収穫本数: ${1 + lv} 株`
    },
    {
        id: "combine_harvester",
        title: "五条一括収穫機",
        category: "大量収穫",
        x: -110, y: -300,
        maxLevel: 15,
        baseCost: 4500,
        costMult: 2.1,
        parent: "wide_sickle",
        icon: "🚜",
        desc: "広範囲の田んぼを一気に刈り取り、同時収穫する稲の総数をさらに+2株ずつ増やします。",
        effectText: (lv) => `追加同時収穫: +${lv * 2} 株 (合計 ${getSimultaneousCount()} 株)`
    },
    {
        id: "field_storm",
        title: "大田んぼ一閃",
        category: "大量収穫",
        x: 110, y: -300,
        maxLevel: 10,
        baseCost: 65000,
        costMult: 2.4,
        parent: "wide_sickle",
        icon: "🌀",
        desc: "神風の如き広域斬撃により、同時収穫する稲の総数を+5株ずつ爆発的に増やします。",
        effectText: (lv) => `広域同時収穫: +${lv * 5} 株 (合計 ${getSimultaneousCount()} 株)`
    },
    {
        id: "mega_harvester",
        title: "超大型コンバイン",
        category: "大量収穫",
        x: -180, y: -430,
        maxLevel: 15,
        baseCost: 850000,
        costMult: 2.5,
        parent: "combine_harvester",
        icon: "🚛",
        desc: "超広幅の刈り取り機構で同時収穫本数を+10株ずつ増やします。",
        effectText: (lv) => `超大型同時収穫: +${lv * 10} 株 (合計 ${getSimultaneousCount()} 株)`
    },
    {
        id: "typhoon_reaper",
        title: "神風・大旋風刈り",
        category: "大量収穫",
        x: 180, y: -430,
        maxLevel: 15,
        baseCost: 1200000,
        costMult: 2.6,
        parent: "field_storm",
        icon: "🌪️",
        desc: "巨大な竜巻が田んぼ一帯を巻き込み、同時収穫本数を+15株ずつ増やします。",
        effectText: (lv) => `大旋風同時収穫: +${lv * 15} 株 (合計 ${getSimultaneousCount()} 株)`
    },
    {
        id: "world_harvest",
        title: "万頃一括収穫陣",
        category: "大量収穫",
        x: 0, y: -530,
        maxLevel: 20,
        baseCost: 25000000,
        costMult: 2.8,
        parent: "typhoon_reaper",
        icon: "🌐",
        desc: "農園全体を覆う結界陣で、同時収穫本数に強力な乗算ボーナスを与えます。",
        effectText: (lv) => `同時収穫倍率: ×${(1 + lv * 0.25).toFixed(2)} (合計 ${getSimultaneousCount()} 株)`
    },

    // 左下ツリー（売値倍率・特殊収入）
    {
        id: "bountiful_harvest",
        title: "豊作の祝福",
        category: "売値倍率",
        x: -170, y: 110,
        maxLevel: 50,
        baseCost: 40,
        costMult: 1.48,
        parent: "rice_evolution",
        icon: "💰",
        desc: "収穫した稲の売却価格に永続的な倍率ボーナスを与えます。",
        effectText: (lv) => `売値倍率: ×${(1 + lv * 0.25).toFixed(2)}`
    },
    {
        id: "golden_grain",
        title: "黄金の籾殻",
        category: "特殊収入",
        x: -330, y: 185,
        maxLevel: 20,
        baseCost: 300,
        costMult: 1.65,
        parent: "bountiful_harvest",
        icon: "✨",
        desc: "稲を刈り取った際、確率で売値が2.5倍になる「大豊作」が発生します。",
        effectText: (lv) => `大豊作確率: ${Math.min(100, lv * 5)}%`
    },
    {
        id: "imperial_brand",
        title: "皇室献上の極み",
        category: "売値倍率",
        x: -480, y: 120,
        maxLevel: 30,
        baseCost: 12000,
        costMult: 1.8,
        parent: "bountiful_harvest",
        icon: "👑",
        desc: "ブランド価値を極限まで高め、全ての稲の売値をさらに乗算強化します。",
        effectText: (lv) => `極み売値倍率: ×${(1 + lv * 0.5).toFixed(2)}`
    },
    {
        id: "merchant_guild",
        title: "天下御免の米問屋",
        category: "売値倍率",
        x: -630, y: 190,
        maxLevel: 35,
        baseCost: 300000,
        costMult: 1.85,
        parent: "imperial_brand",
        icon: "🏯",
        desc: "全国へ販路を拡大し、全ての稲の売値をさらに乗算強化します。",
        effectText: (lv) => `問屋売値倍率: ×${(1 + lv * 0.75).toFixed(2)}`
    },
    {
        id: "miracle_harvest",
        title: "奇跡の黄金豊穣祭",
        category: "特殊収入",
        x: -480, y: 260,
        maxLevel: 20,
        baseCost: 180000,
        costMult: 1.8,
        parent: "golden_grain",
        icon: "🎊",
        desc: "「大豊作」発生時の売値倍率（初期2.5倍）をさらに引き上げます。",
        effectText: (lv) => `大豊作倍率: ${(2.5 + lv * 0.35).toFixed(2)} 倍`
    },
    {
        id: "celestial_tribute",
        title: "天上界への神饌奉納",
        category: "売値倍率",
        x: -780, y: 120,
        maxLevel: 30,
        baseCost: 20000000,
        costMult: 2.1,
        parent: "merchant_guild",
        icon: "⛩️",
        desc: "神々へ捧げる至高の米として、売値に絶大な乗算ボーナスを与えます。",
        effectText: (lv) => `神饌売値倍率: ×${(1 + lv * 1.5).toFixed(2)}`
    },

    // 下部ツリー（制限時間・バックグラウンド収穫）
    {
        id: "extend_time",
        title: "日没延長の祈り",
        category: "制限時間",
        x: 0, y: 155,
        maxLevel: 25,
        baseCost: 25,
        costMult: 1.5,
        parent: "rice_evolution",
        icon: "⏳",
        desc: "1回の収穫制限時間（初期10.0秒）を1レベルにつき+2.0秒延長します。",
        effectText: (lv) => `制限時間: ${getMaxRunTime().toFixed(1)} 秒`
    },
    {
        id: "scarecrow_auto",
        title: "自動案山子システム",
        category: "バックグラウンド",
        x: -110, y: 300,
        maxLevel: 10,
        baseCost: 800,
        costMult: 1.9,
        parent: "extend_time",
        icon: "🎎",
        desc: "スキルツリー・実績・転生画面を開いている間も、自動案山子がバックグラウンドで稲を収穫し続けます！",
        effectText: (lv) => lv > 0 ? `バックグラウンド効率: ${lv * 10}% DPS` : "未解放"
    },
    {
        id: "spirit_harvester",
        title: "霊魂の自動刈り取り",
        category: "バックグラウンド",
        x: 110, y: 300,
        maxLevel: 10,
        baseCost: 25000,
        costMult: 2.2,
        parent: "scarecrow_auto",
        icon: "👻",
        desc: "自動案山子のバックグラウンド収穫効率をさらに高め、待機中も莫大な資金を稼ぎ出します。",
        effectText: (lv) => `合計バックグラウンド効率: ${getBackgroundEfficiencyPercent()}% DPS`
    },
    {
        id: "eternal_sunset",
        title: "黄昏の時止め砂時計",
        category: "制限時間",
        x: 0, y: 420,
        maxLevel: 20,
        baseCost: 150000,
        costMult: 1.9,
        parent: "extend_time",
        icon: "⌛",
        desc: "時の流れを緩やかにし、制限時間を1レベルにつき+3.0秒延長します。",
        effectText: (lv) => `制限時間: ${getMaxRunTime().toFixed(1)} 秒`
    },
    {
        id: "guardian_deity",
        title: "田の神の自動守護",
        category: "バックグラウンド",
        x: -180, y: 440,
        maxLevel: 15,
        baseCost: 600000,
        costMult: 2.3,
        parent: "scarecrow_auto",
        icon: "🗿",
        desc: "田の神の加護により、バックグラウンド収穫効率をさらに大きく引き上げます。",
        effectText: (lv) => `合計バックグラウンド効率: ${getBackgroundEfficiencyPercent()}% DPS`
    },
    {
        id: "autonomous_farm",
        title: "完全自律・神代農園",
        category: "バックグラウンド",
        x: 180, y: 440,
        maxLevel: 15,
        baseCost: 12000000,
        costMult: 2.5,
        parent: "spirit_harvester",
        icon: "🏯",
        desc: "待機中も全力稼働に匹敵する速度で自動収穫を行う究極の自律農園です。",
        effectText: (lv) => `合計バックグラウンド効率: ${getBackgroundEfficiencyPercent()}% DPS`
    },

    // 右下ツリー（操作強化・連鎖・転生支援）
    {
        id: "active_slash",
        title: "疾風の手刈り",
        category: "操作強化",
        x: 170, y: 110,
        maxLevel: 25,
        baseCost: 30,
        costMult: 1.45,
        parent: "rice_evolution",
        icon: "👆",
        desc: "画面のクリック・タップ・なぞり操作による攻撃間隔の短縮量と直接ダメージを強化します。",
        effectText: (lv) => `時間短縮: +${(0.3 + lv * 0.12).toFixed(2)}秒 / 直接ダメ強化`
    },
    {
        id: "chain_lightning",
        title: "連鎖収穫の稲妻",
        category: "連鎖",
        x: 330, y: 185,
        maxLevel: 20,
        baseCost: 1200,
        costMult: 1.7,
        parent: "active_slash",
        icon: "🌩️",
        desc: "稲を収穫した瞬間、確率で追加の稲を即座にもう1セット自動収穫します。",
        effectText: (lv) => `連鎖収穫率: ${Math.min(80, lv * 4)}%`
    },
    {
        id: "soul_resonance",
        title: "稲魂の共鳴",
        category: "転生支援",
        x: 480, y: 120,
        maxLevel: 15,
        baseCost: 35000,
        costMult: 2.0,
        parent: "chain_lightning",
        icon: "🔮",
        desc: "所持している稲魂1つあたりの攻撃力・売値ボーナスをさらに強化します。",
        effectText: (lv) => `稲魂1魂あたりの効果: +${20 + lv * 4}%`
    },
    {
        id: "gale_fingertips",
        title: "神速・千手刈り",
        category: "操作強化",
        x: 480, y: 260,
        maxLevel: 25,
        baseCost: 90000,
        costMult: 1.75,
        parent: "active_slash",
        icon: "🖐️",
        desc: "クリック・なぞり操作時の直接ダメージ倍率を大幅に強化します。",
        effectText: (lv) => `手刈り直接ダメ倍率: ×${(1 + lv * 0.4).toFixed(2)}`
    },
    {
        id: "thunder_storm_chain",
        title: "轟雷・連鎖天罰",
        category: "連鎖",
        x: 630, y: 190,
        maxLevel: 20,
        baseCost: 450000,
        costMult: 1.95,
        parent: "chain_lightning",
        icon: "⚡",
        desc: "連鎖収穫が発生した際、追加で収穫されるセット数が+1ずつ増加します。",
        effectText: (lv) => `連鎖時の追加収穫セット: +${1 + lv} 回分`
    },
    {
        id: "astral_soul_link",
        title: "星霊と稲魂の結束",
        category: "転生支援",
        x: 780, y: 120,
        maxLevel: 20,
        baseCost: 18000000,
        costMult: 2.15,
        parent: "soul_resonance",
        icon: "💠",
        desc: "稲魂1つあたりの攻撃力・売値ボーナスをさらに+6%ずつ上乗せします。",
        effectText: (lv) => `稲魂1魂あたりの効果: +${20 + (state.skills.soul_resonance || 0) * 4 + lv * 6}%`
    },
    {
        id: "golden_harmony",
        title: "五穀豊穣の極意",
        category: "総合強化",
        x: 630, y: 0,
        maxLevel: 25,
        baseCost: 30000000,
        costMult: 2.2,
        parent: "soul_resonance",
        icon: "☀️",
        desc: "天地自然の調和により、攻撃力と売値の両方を同時に乗算強化します。",
        effectText: (lv) => `攻撃＆売値倍率: ×${(1 + lv * 0.45).toFixed(2)}`
     }
];

// 転生強化
const PRESTIGE_UPGRADES = [
    {
        id: "p_start_money",
        title: "豊かな蔵の遺産",
        maxLevel: 25,
        baseCost: 1,
        costMult: 2,
        desc: "収穫開始時・転生直後の初期米資金が増加します。",
        effectText: (lv) => `初期資金: ${formatNumber(lv * 500)} 円`
    },
    {
        id: "p_base_damage",
        title: "祖先の神鎌",
        maxLevel: 35,
        baseCost: 1,
        costMult: 2,
        desc: "全ての攻撃ダメージを永続的に乗算強化します。",
        effectText: (lv) => `ダメージ倍率: ×${(1 + lv * 0.5).toFixed(1)}`
    },
    {
        id: "p_time_bonus",
        title: "悠久の秋空",
        maxLevel: 15,
        baseCost: 2,
        costMult: 2,
        desc: "基本の制限時間を永続的に延長します。",
        effectText: (lv) => `基本時間 +${lv * 3} 秒`
    },
    {
        id: "p_value_mult",
        title: "豊穣神の加護",
        maxLevel: 35,
        baseCost: 2,
        costMult: 2,
        desc: "稲の売値を永続的に乗算強化します。",
        effectText: (lv) => `売値倍率: ×${(1 + lv * 0.5).toFixed(1)}`
    },
    {
        id: "p_swing_speed",
        title: "神風の振り抜き",
        maxLevel: 20,
        baseCost: 3,
        costMult: 2.2,
        desc: "鎌の振り速度を永続的に高め、攻撃間隔を短縮します。",
        effectText: (lv) => `攻撃間隔倍率: ×${Math.pow(0.92, lv).toFixed(2)}`
    },
    {
        id: "p_sim_count",
        title: "千手観音の刈り鎌",
        maxLevel: 25,
        baseCost: 4,
        costMult: 2.3,
        desc: "1回のスイングでの同時収穫本数を永続的に加算します。",
        effectText: (lv) => `同時収穫: +${lv * 2} 株`
    },
    {
        id: "p_crit_chance",
        title: "鋭敏なる剣気",
        maxLevel: 15,
        baseCost: 3,
        costMult: 2.1,
        desc: "会心の一撃の発生率を永続的に底上げします。",
        effectText: (lv) => `会心率: +${lv * 3}%`
    },
    {
        id: "p_crit_mult",
        title: "破邪の一閃",
        maxLevel: 25,
        baseCost: 5,
        costMult: 2.2,
        desc: "会心の一撃のダメージ倍率を永続的に強化します。",
        effectText: (lv) => `会心倍率: +${(lv * 0.5).toFixed(1)} 倍`
    },
    {
        id: "p_golden_chance",
        title: "黄金の稲霊",
        maxLevel: 15,
        baseCost: 4,
        costMult: 2.1,
        desc: "「大豊作」の発生確率を永続的に底上げします。",
        effectText: (lv) => `大豊作確率: +${lv * 3}%`
    },
    {
        id: "p_golden_mult",
        title: "万倍返しの籾殻",
        maxLevel: 25,
        baseCost: 6,
        costMult: 2.3,
        desc: "「大豊作」発生時の売値倍率を永続的に引き上げます。",
        effectText: (lv) => `大豊作倍率: +${(lv * 0.6).toFixed(1)} 倍`
    },
    {
        id: "p_chain_chance",
        title: "天雷の連鎖",
        maxLevel: 15,
        baseCost: 8,
        costMult: 2.3,
        desc: "連鎖収穫の発生確率を永続的に底上げします。",
        effectText: (lv) => `連鎖収穫率: +${lv * 2}%`
    },
    {
        id: "p_chain_count",
        title: "轟雷の余波",
        maxLevel: 15,
        baseCost: 15,
        costMult: 2.5,
        desc: "連鎖収穫発生時の追加収穫セット数を永続的に増やします。",
        effectText: (lv) => `連鎖追加セット: +${lv} 回分`
    },
    {
        id: "p_active_power",
        title: "匠の手さばき",
        maxLevel: 25,
        baseCost: 3,
        costMult: 2.0,
        desc: "画面タップ・なぞり操作の時間短縮量と直接ダメージを永続強化します。",
        effectText: (lv) => `短縮 +${(lv * 0.08).toFixed(2)}秒 / 手刈りダメ ×${(1 + lv * 0.5).toFixed(1)}`
    },
    {
        id: "p_bg_eff",
        title: "守護案山子の秘術",
        maxLevel: 20,
        baseCost: 5,
        costMult: 2.2,
        desc: "自動案山子のバックグラウンド収穫効率を永続的に引き上げます。",
        effectText: (lv) => `待機効率: +${lv * 15}% DPS`
    },
    {
        id: "p_seed_power",
        title: "稲魂の結晶化",
        maxLevel: 25,
        baseCost: 10,
        costMult: 2.4,
        desc: "所持している稲魂1つあたりの攻撃力・売値ボーナスを永続強化します。",
        effectText: (lv) => `稲魂1魂あたり: +${lv * 8}%`
    },
    {
        id: "p_cost_discount",
        title: "古の農具鍛冶",
        maxLevel: 15,
        baseCost: 12,
        costMult: 2.6,
        desc: "通常スキルツリーの強化コストを永続的に割引します。",
        effectText: (lv) => `スキルコスト: -${Math.min(75, lv * 5)}%`
    },
    {
        id: "p_double_slash",
        title: "残心の二の太刀",
        maxLevel: 20,
        baseCost: 7,
        costMult: 2.2,
        desc: "自動スイング時の追加斬撃発生率を永続的に高めます。",
        effectText: (lv) => `追加斬撃率: +${lv * 4}%`
    },
    {
        id: "p_sim_mult",
        title: "神域の広域結界",
        maxLevel: 20,
        baseCost: 25,
        costMult: 2.5,
        desc: "同時収穫本数に永続的な乗算ボーナスを与えます。",
        effectText: (lv) => `同時収穫倍率: ×${(1 + lv * 0.2).toFixed(2)}`
    },
    {
        id: "p_seed_gain",
        title: "輪廻の収穫祭",
        maxLevel: 20,
        baseCost: 30,
        costMult: 2.6,
        desc: "転生時に獲得できる「稲魂」の量を永続的に増加させます。",
        effectText: (lv) => `獲得稲魂倍率: ×${(1 + lv * 0.25).toFixed(2)}`
    },
    {
        id: "p_omni_blessing",
        title: "天照・豊穣の極意",
        maxLevel: 30,
        baseCost: 50,
        costMult: 2.8,
        desc: "攻撃力と売値の両方を同時に永続乗算強化する究極の祝福です。",
        effectText: (lv) => `攻撃＆売値倍率: ×${(1 + lv * 0.6).toFixed(1)}`
    }
];

// ==========================================
// 2.5 実績システム定義 (全50種類)
// ==========================================

const ACHIEVEMENTS = [
    // 1-10: 累計収穫数
    { id: "harv_1", icon: "🌱", title: "はじめの一株", desc: "稲を累計 1 株収穫する", check: s => s.totalHarvested >= 1 },
    { id: "harv_10", icon: "🌾", title: "新米農家", desc: "稲を累計 10 株収穫する", check: s => s.totalHarvested >= 10 },
    { id: "harv_50", icon: "🌾", title: "一人前の刈り手", desc: "稲を累計 50 株収穫する", check: s => s.totalHarvested >= 50 },
    { id: "harv_200", icon: "🚜", title: "村の働き者", desc: "稲を累計 200 株収穫する", check: s => s.totalHarvested >= 200 },
    { id: "harv_1k", icon: "🏅", title: "千株刈りの達人", desc: "稲を累計 1,000 株収穫する", check: s => s.totalHarvested >= 1000 },
    { id: "harv_5k", icon: "🎖️", title: "ベテラン農匠", desc: "稲を累計 5,000 株収穫する", check: s => s.totalHarvested >= 5000 },
    { id: "harv_25k", icon: "👑", title: "大農園の主", desc: "稲を累計 25,000 株収穫する", check: s => s.totalHarvested >= 25000 },
    { id: "harv_100k", icon: "⚡", title: "十万株の収穫神", desc: "稲を累計 100,000 株収穫する", check: s => s.totalHarvested >= 100000 },
    { id: "harv_500k", icon: "🌟", title: "五十万株の伝説", desc: "稲を累計 500,000 株収穫する", check: s => s.totalHarvested >= 500000 },
    { id: "harv_2m", icon: "🌌", title: "二百万株の銀河農家", desc: "稲を累計 2,000,000 株収穫する", check: s => s.totalHarvested >= 2000000 },

    // 11-20: 累計獲得資金
    { id: "mon_100", icon: "🪙", title: "はじめての売上", desc: "累計獲得資金 100 円達成", check: s => s.lifetimeMoney >= 100 },
    { id: "mon_1k", icon: "💰", title: "千円長者", desc: "累計獲得資金 1,000 円達成", check: s => s.lifetimeMoney >= 1000 },
    { id: "mon_10k", icon: "💰", title: "一万円の蔵", desc: "累計獲得資金 1万 円達成", check: s => s.lifetimeMoney >= 10000 },
    { id: "mon_100k", icon: "🏦", title: "十万円の豪農", desc: "累計獲得資金 10万 円達成", check: s => s.lifetimeMoney >= 100000 },
    { id: "mon_1m", icon: "💎", title: "百万円の富豪", desc: "累計獲得資金 100万 円達成", check: s => s.lifetimeMoney >= 1000000 },
    { id: "mon_100m", icon: "🏯", title: "一億円の城主", desc: "累計獲得資金 1億 円達成", check: s => s.lifetimeMoney >= 100000000 },
    { id: "mon_10b", icon: "🐉", title: "百億円の米将軍", desc: "累計獲得資金 100億 円達成", check: s => s.lifetimeMoney >= 10000000000 },
    { id: "mon_1t", icon: "☀️", title: "一兆円の太陽王", desc: "累計獲得資金 1兆 円達成", check: s => s.lifetimeMoney >= 1000000000000 },
    { id: "mon_100t", icon: "🪐", title: "百兆円の星雲商", desc: "累計獲得資金 100兆 円達成", check: s => s.lifetimeMoney >= 100000000000000 },
    { id: "mon_10q", icon: "✨", title: "十京円の宇宙財閥", desc: "累計獲得資金 10京 円達成", check: s => s.lifetimeMoney >= 1e17 },

    // 21-30: 品種・グレード進化
    { id: "sp_1", icon: "🍚", title: "古古米への脱皮", desc: "「古古米」に到達する", check: s => getSpeciesIndex(s) >= 1 },
    { id: "sp_2", icon: "🍙", title: "並米の安定供給", desc: "「並米」に到達する", check: s => getSpeciesIndex(s) >= 2 },
    { id: "sp_3", icon: "🎋", title: "銘柄米の誇り", desc: "「銘柄米」に到達する", check: s => getSpeciesIndex(s) >= 3 },
    { id: "sp_4", icon: "🥇", title: "特Aランク認定", desc: "「特Aブランド米」に到達する", check: s => getSpeciesIndex(s) >= 4 },
    { id: "sp_6", icon: "✨", title: "輝き放つ黄金米", desc: "「黄金米」に到達する", check: s => getSpeciesIndex(s) >= 6 },
    { id: "sp_8", icon: "⛩️", title: "天照の恵み", desc: "「天照の稲穂」に到達する", check: s => getSpeciesIndex(s) >= 8 },
    { id: "sp_10", icon: "🌠", title: "銀河を駆ける米粒", desc: "「星屑の銀河米」に到達する", check: s => getSpeciesIndex(s) >= 10 },
    { id: "sp_12", icon: "🌳", title: "世界樹の収穫", desc: "「世界樹の聖実米」に到達する", check: s => getSpeciesIndex(s) >= 12 },
    { id: "sp_15", icon: "♾️", title: "永劫の輪廻", desc: "「永劫の輪廻米」に到達する", check: s => getSpeciesIndex(s) >= 15 },
    { id: "sp_17", icon: "👑", title: "究極神稲の創造主", desc: "最高品種「宇宙創成・究極神稲」到達", check: s => getSpeciesIndex(s) >= 17 },

    // 31-38: スキルツリー＆戦闘アクション
    { id: "sk_first", icon: "🔧", title: "はじめての農具強化", desc: "いずれかのスキルを強化する", check: s => getTotalSkillLevels(s) >= 1 },
    { id: "sk_25", icon: "📘", title: "農学の研究者", desc: "スキル合計レベル 25 達成", check: s => getTotalSkillLevels(s) >= 25 },
    { id: "sk_100", icon: "📗", title: "農業技術の革新者", desc: "スキル合計レベル 100 達成", check: s => getTotalSkillLevels(s) >= 100 },
    { id: "sk_250", icon: "📕", title: "神域の農法マスター", desc: "スキル合計レベル 250 達成", check: s => getTotalSkillLevels(s) >= 250 },
    { id: "sk_multi5", icon: "🌾", title: "五株同時刈り", desc: "同時収穫本数が 5 株以上に到達", check: s => getSimultaneousCountFromState(s) >= 5 },
    { id: "sk_multi25", icon: "🚜", title: "二十五株一斉収穫", desc: "同時収穫本数が 25 株以上に到達", check: s => getSimultaneousCountFromState(s) >= 25 },
    { id: "sk_bg", icon: "🎎", title: "自動案山子の稼働", desc: "「自動案山子システム」を解放する", check: s => (s.skills.scarecrow_auto || 0) >= 1 },
    { id: "sk_over", icon: "🔥", title: "貫通の一太刀", desc: "「余剰ダメージ貫通」を解放する", check: s => (s.skills.overkill_carry || 0) >= 1 },

    // 39-44: 転生（プレステージ）
    { id: "pr_1", icon: "🌸", title: "はじめての新米", desc: "1回目の転生を行う", check: s => s.prestigeCount >= 1 },
    { id: "pr_3", icon: "🍂", title: "巡る四季", desc: "3回目の転生を行う", check: s => s.prestigeCount >= 3 },
    { id: "pr_10", icon: "🌕", title: "十度の収穫祭", desc: "10回目の転生を行う", check: s => s.prestigeCount >= 10 },
    { id: "sd_10", icon: "🔮", title: "稲魂の収集家", desc: "稲魂を 10 魂以上所持する", check: s => s.seeds >= 10 },
    { id: "sd_100", icon: "💠", title: "百魂の守護者", desc: "稲魂を 100 魂以上所持する", check: s => s.seeds >= 100 },
    { id: "sd_1000", icon: "🌌", title: "千魂の豊穣神", desc: "稲魂を 1,000 魂以上所持する", check: s => s.seeds >= 1000 },

    // 45-50: 特殊・テクニカル実績
    { id: "sp_click50", icon: "👆", title: "手刈りの熟練者", desc: "手動クリック/なぞりを累計50回行う", check: s => (s.totalClicks || 0) >= 50 },
    { id: "sp_click500", icon: "⚡", title: "神速の指先", desc: "手動クリック/なぞりを累計500回行う", check: s => (s.totalClicks || 0) >= 500 },
    { id: "sp_crit10", icon: "💥", title: "会心の一撃", desc: "会心を累計 10 回発生させる", check: s => (s.totalCrits || 0) >= 10 },
    { id: "sp_crit200", icon: "☄️", title: "一閃の剣豪", desc: "会心を累計 200 回発生させる", check: s => (s.totalCrits || 0) >= 200 },
    { id: "sp_run100", icon: "🏆", title: "一回の収穫で100株", desc: "1回の制限時間内に100株以上収穫", check: s => (s.bestRunHarvest || 0) >= 100 },
    { id: "sp_time30", icon: "⏳", title: "黄昏の支配者", desc: "最大制限時間が 30.0 秒以上に到達", check: s => getMaxRunTimeFromState(s) >= 30 },

    // 51-60: 累計収穫数（上位）
    { id: "harv_10m", icon: "🌠", title: "千万株の星海農家", desc: "稲を累計 1,000万 株収穫する", check: s => s.totalHarvested >= 10000000 },
    { id: "harv_50m", icon: "🪐", title: "五千万株の銀河開拓者", desc: "稲を累計 5,000万 株収穫する", check: s => s.totalHarvested >= 50000000 },
    { id: "harv_250m", icon: "☀️", title: "二億五千万株の恒星王", desc: "稲を累計 2億5,000万 株収穫する", check: s => s.totalHarvested >= 250000000 },
    { id: "harv_1b", icon: "🌌", title: "十億株の宇宙農神", desc: "稲を累計 10億 株収穫する", check: s => s.totalHarvested >= 1000000000 },
    { id: "harv_10b", icon: "♾️", title: "百億株の無限刈り手", desc: "稲を累計 100億 株収穫する", check: s => s.totalHarvested >= 10000000000 },
    { id: "harv_100b", icon: "💠", title: "千億株の次元収穫者", desc: "稲を累計 1,000億 株収穫する", check: s => s.totalHarvested >= 100000000000 },
    { id: "harv_1t", icon: "👑", title: "一兆株の豊穣絶対神", desc: "稲を累計 1兆 株収穫する", check: s => s.totalHarvested >= 1000000000000 },
    { id: "sp_run1k", icon: "🔥", title: "一回の収穫で1,000株", desc: "1回の制限時間内に 1,000 株以上収穫", check: s => (s.bestRunHarvest || 0) >= 1000 },
    { id: "sp_run10k", icon: "⚡", title: "一回の収穫で1万株", desc: "1回の制限時間内に 1万 株以上収穫", check: s => (s.bestRunHarvest || 0) >= 10000 },
    { id: "sp_run1m", icon: "🌪️", title: "一回の収穫で100万株", desc: "1回の制限時間内に 100万 株以上収穫", check: s => (s.bestRunHarvest || 0) >= 1000000 },

    // 61-70: 累計獲得資金（上位）
    { id: "mon_1g", icon: "🏛️", title: "一垓円の銀河金融王", desc: "累計獲得資金 1垓 円達成", check: s => s.lifetimeMoney >= 1e20 },
    { id: "mon_100g", icon: "🌠", title: "百垓円の星雲支配者", desc: "累計獲得資金 100垓 円達成", check: s => s.lifetimeMoney >= 1e22 },
    { id: "mon_1j", icon: "🌌", title: "一𥝱円の宇宙大帝", desc: "累計獲得資金 1𥝱 円達成", check: s => s.lifetimeMoney >= 1e24 },
    { id: "mon_100j", icon: "⚜️", title: "百𥝱円の次元覇王", desc: "累計獲得資金 100𥝱 円達成", check: s => s.lifetimeMoney >= 1e26 },
    { id: "mon_1e28", icon: "🔮", title: "一万𥝱円の真理探究者", desc: "累計獲得資金 1.00e28 円達成", check: s => s.lifetimeMoney >= 1e28 },
    { id: "mon_1e31", icon: "☀️", title: "超新星クラスの米富豪", desc: "累計獲得資金 1.00e31 円達成", check: s => s.lifetimeMoney >= 1e31 },
    { id: "mon_1e34", icon: "🐉", title: "神話級・黄金竜の蔵", desc: "累計獲得資金 1.00e34 円達成", check: s => s.lifetimeMoney >= 1e34 },
    { id: "mon_1e37", icon: "⛩️", title: "天上界の無限奉納主", desc: "累計獲得資金 1.00e37 円達成", check: s => s.lifetimeMoney >= 1e37 },
    { id: "mon_1e40", icon: "🌟", title: "多元宇宙の経済創造主", desc: "累計獲得資金 1.00e40 円達成", check: s => s.lifetimeMoney >= 1e40 },
    { id: "mon_1e44", icon: "👑", title: "終焉と創世の黄金神", desc: "累計獲得資金 1.00e44 円達成", check: s => s.lifetimeMoney >= 1e44 },

    // 71-80: 新規追加10品種の到達実績
    { id: "sp_18", icon: "⛰️", title: "太古の霊峰への登頂", desc: "「太古の霊峰米」に到達する", check: s => getSpeciesIndex(s) >= 18 },
    { id: "sp_19", icon: "🏝️", title: "蓬莱の仙境に迷い込む", desc: "「蓬莱の仙境米」に到達する", check: s => getSpeciesIndex(s) >= 19 },
    { id: "sp_20", icon: "🌓", title: "日月星辰の理", desc: "「日月星辰の調和米」に到達する", check: s => getSpeciesIndex(s) >= 20 },
    { id: "sp_21", icon: "🤍", title: "時空を超える白銀の輝き", desc: "「時空超越・白銀稲」に到達する", check: s => getSpeciesIndex(s) >= 21 },
    { id: "sp_22", icon: "🖤", title: "混沌を統べる黒曜の穂", desc: "「混沌創世・黒曜稲」に到達する", check: s => getSpeciesIndex(s) >= 22 },
    { id: "sp_23", icon: "🪷", title: "天界の涅槃に至る", desc: "「天界の涅槃神穀」に到達する", check: s => getSpeciesIndex(s) >= 23 },
    { id: "sp_24", icon: "🌿", title: "森羅万象の真髄を悟る", desc: "「森羅万象・真髄米」に到達する", check: s => getSpeciesIndex(s) >= 24 },
    { id: "sp_25", icon: "🌀", title: "多元宇宙の境界突破", desc: "「多元宇宙・境界稲」に到達する", check: s => getSpeciesIndex(s) >= 25 },
    { id: "sp_26", icon: "⏳", title: "無限回廊の久遠なる実り", desc: "「無限回廊・久遠米」に到達する", check: s => getSpeciesIndex(s) >= 26 },
    { id: "sp_27", icon: "🔱", title: "絶対神域の到達者", desc: "最高品種「絶対神域・真理の黄金穂」到達", check: s => getSpeciesIndex(s) >= 27 },

    // 81-90: スキルツリー＆ステータス極限
    { id: "sk_400", icon: "📚", title: "大賢者の農法書", desc: "スキル合計レベル 400 達成", check: s => getTotalSkillLevels(s) >= 400 },
    { id: "sk_600", icon: "🏛️", title: "神代農学の完成", desc: "スキル合計レベル 600 達成", check: s => getTotalSkillLevels(s) >= 600 },
    { id: "sk_800", icon: "👑", title: "全知全能の農耕神", desc: "スキル合計レベル 800 達成", check: s => getTotalSkillLevels(s) >= 800 },
    { id: "sk_multi100", icon: "🌾", title: "百株一斉刈り", desc: "同時収穫本数が 100 株以上に到達", check: s => getSimultaneousCountFromState(s) >= 100 },
    { id: "sk_multi500", icon: "🚜", title: "五百株大収穫陣", desc: "同時収穫本数が 500 株以上に到達", check: s => getSimultaneousCountFromState(s) >= 500 },
    { id: "sk_multi1500", icon: "🌐", title: "千五百株・万頃一閃", desc: "同時収穫本数が 1,500 株以上に到達", check: s => getSimultaneousCountFromState(s) >= 1500 },
    { id: "sk_speed_max", icon: "⚡", title: "光速の鎌さばき", desc: "「神速の刈り取り」を最大レベルにする", check: s => (s.skills.swing_speed || 0) >= 35 },
    { id: "sk_crit_100", icon: "💥", title: "百発百中の会心", desc: "「秘伝・一閃」を最大レベルにする", check: s => (s.skills.crit_mastery || 0) >= 25 },
    { id: "sk_golden_100", icon: "✨", title: "常時・大豊作状態", desc: "「黄金の籾殻」を最大レベルにする", check: s => (s.skills.golden_grain || 0) >= 20 },
    { id: "sp_time60", icon: "⌛", title: "永遠の夕暮れ", desc: "最大制限時間が 60.0 秒以上に到達", check: s => getMaxRunTimeFromState(s) >= 60 },

    // 91-100: 転生・アクション・やり込み
    { id: "pr_25", icon: "🌸", title: "二十五度の輪廻転生", desc: "25回目の転生を行う", check: s => s.prestigeCount >= 25 },
    { id: "pr_50", icon: "🌕", title: "五十度の豊穣の祈り", desc: "50回目の転生を行う", check: s => s.prestigeCount >= 50 },
    { id: "pr_100", icon: "⛩️", title: "百世を紡ぐ稲魂の守り人", desc: "100回目の転生を行う", check: s => s.prestigeCount >= 100 },
    { id: "sd_10k", icon: "🔮", title: "一万魂の導き手", desc: "稲魂を 1万 魂以上所持する", check: s => s.seeds >= 10000 },
    { id: "sd_100k", icon: "💠", title: "十万魂の星霊王", desc: "稲魂を 10万 魂以上所持する", check: s => s.seeds >= 100000 },
    { id: "sd_1m", icon: "🌌", title: "百万魂の創世神", desc: "稲魂を 100万 魂以上所持する", check: s => s.seeds >= 1000000 },
    { id: "sp_click2k", icon: "👆", title: "疾風怒濤の手刈り職人", desc: "手動クリック/なぞりを累計 2,000 回行う", check: s => (s.totalClicks || 0) >= 2000 },
    { id: "sp_click10k", icon: "🖐️", title: "千手観音の刈り取り", desc: "手動クリック/なぞりを累計 10,000 回行う", check: s => (s.totalClicks || 0) >= 10000 },
    { id: "sp_crit2k", icon: "🗡️", title: "二千閃の修羅", desc: "会心を累計 2,000 回発生させる", check: s => (s.totalCrits || 0) >= 2000 },
    { id: "sp_crit10k", icon: "☄️", title: "一万閃の剣聖", desc: "会心を累計 10,000 回発生させる", check: s => (s.totalCrits || 0) >= 10000 },

    // 101: 特殊やり込み実績
    { id: "sp_kuzumai_1000j", icon: "❓", title: "どうやってここまで？", desc: "くず米 G1 の状態で所持米資金 1000𥝱 円に到達する", check: s => (s.skills.rice_evolution || 0) === 0 && s.money >= 1e27 },
    { id: "sp_no_scarecrow_1000j", icon: "🚫", title: "自動化には頼らない", desc: "自動案山子システム未解放で所持米資金 1000𥝱 円に到達する", check: s => (s.skills.scarecrow_auto || 0) === 0 && s.money >= 1e27 },
];

// ==========================================
// 3. ゲーム状態管理 & セーブ/ロード
// ==========================================

const SAVE_KEY = "golden_rice_incremental_v2";

function createDefaultState() {
    const skills = {};
    SKILL_NODES.forEach(n => skills[n.id] = 0);
    const pUpgrades = {};
    PRESTIGE_UPGRADES.forEach(p => pUpgrades[p.id] = 0);

    return {
        money: 0,
        lifetimeMoney: 0,
        seeds: 0,
        prestigeCount: 0,
        skills,
        pUpgrades,
        unlockedAchievements: {},
        totalHarvested: 0,
        totalClicks: 0,
        totalCrits: 0,
        bestRunHarvest: 0
    };
}

let state = loadGame();

function loadGame() {
    try {
        // 旧バージョンのセーブデータがあれば引き継ぎ
        const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem("golden_rice_incremental_v1");
        if (!raw) return createDefaultState();
        const parsed = JSON.parse(raw);
        const def = createDefaultState();
        return {
            ...def,
            ...parsed,
            skills: { ...def.skills, ...(parsed.skills || {}) },
            pUpgrades: { ...def.pUpgrades, ...(parsed.pUpgrades || {}) },
            unlockedAchievements: { ...(parsed.unlockedAchievements || {}) }
        };
    } catch (e) {
        console.error("Save load failed:", e);
        return createDefaultState();
    }
}

function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {
        console.error("Save failed:", e);
    }
}

// ==========================================
// 4. ゲーム計算ロジック (稲ステータス・同時収穫・バックグラウンド・実績)
// ==========================================

function formatNumber(num) {
    if (!isFinite(num)) return "∞";
    if (num < 10000) return Math.floor(num).toLocaleString();
    const units = ["", "万", "億", "兆", "京", "垓", "𥝱"];
    let unitIdx = 0;
    let val = num;
    while (val >= 10000 && unitIdx < units.length - 1) {
        val /= 10000;
        unitIdx++;
    }
    // 𥝱で4桁超えたら（10000𥝱以上＝1e28以上）e表記にする
    if (unitIdx === units.length - 1 && val >= 10000) {
        return num.toExponential(2).replace("+", "");
    }
    return val.toFixed(2).replace(/\.00$/, "") + units[unitIdx];
}

function getSpeciesIndex(s = state) {
    const tier = s.skills.rice_evolution || 0;
    return Math.min(RICE_SPECIES.length - 1, Math.floor(tier / MAX_GRADE_PER_SPECIES));
}

function getTotalSkillLevels(s = state) {
    return Object.values(s.skills || {}).reduce((acc, v) => acc + (v || 0), 0);
}

function getUnlockedAchievementCount(s = state) {
    return Object.keys(s.unlockedAchievements || {}).length;
}

function getSimultaneousCountFromState(s = state) {
    const base = 1
        + (s.skills.wide_sickle || 0)
        + (s.skills.combine_harvester || 0) * 2
        + (s.skills.field_storm || 0) * 5
        + (s.skills.mega_harvester || 0) * 10
        + (s.skills.typhoon_reaper || 0) * 15
        + ((s.pUpgrades && s.pUpgrades.p_sim_count) || 0) * 2;
    const mult = (1 + (s.skills.world_harvest || 0) * 0.25)
        * (1 + ((s.pUpgrades && s.pUpgrades.p_sim_mult) || 0) * 0.2);
    return Math.floor(base * mult);
}

function getSimultaneousCount() {
    return getSimultaneousCountFromState(state);
}

function getBackgroundEfficiencyPercent() {
    const base = (state.skills.scarecrow_auto || 0) * 10
        + (state.skills.guardian_deity || 0) * 25
        + (state.skills.autonomous_farm || 0) * 60
        + (state.pUpgrades.p_bg_eff || 0) * 15;
    if (base <= 0) return 0;
    const boost = 1 + (state.skills.spirit_harvester || 0) * 0.25;
    return Math.round(base * boost);
}

function getRiceStatsFromTotalTier(tierLevel) {
    const safeTier = Math.max(0, Math.floor(tierLevel));
    const normalMaxTier = (RICE_SPECIES.length * MAX_GRADE_PER_SPECIES) - 1; // 139 (28品種目・G5)

    const speciesIdx = Math.min(RICE_SPECIES.length - 1, Math.floor(safeTier / MAX_GRADE_PER_SPECIES));
    const species = RICE_SPECIES[speciesIdx];

    // 通常範囲(0〜139)はG1〜G5、最高品種到達以降(140〜)はG6, G7...と無限に上昇し、5グレード毎に体力が1段階増加
    const overflowTiers = Math.max(0, safeTier - normalMaxTier);
    const grade = overflowTiers > 0
        ? (MAX_GRADE_PER_SPECIES + overflowTiers)
        : ((safeTier % MAX_GRADE_PER_SPECIES) + 1);

    const extraHpStages = overflowTiers > 0 ? Math.ceil(overflowTiers / MAX_GRADE_PER_SPECIES) : 0;
    const maxHp = Math.round(species.baseHp * Math.pow(3.8, extraHpStages));

    const gradeMult = 1 + (grade - 1) * 0.45 + Math.pow(grade - 1, 1.5) * 0.15;

    const skillValMult = 1 + (state.skills.bountiful_harvest || 0) * 0.25;
    const imperialMult = 1 + (state.skills.imperial_brand || 0) * 0.5;
    const merchantMult = 1 + (state.skills.merchant_guild || 0) * 0.75;
    const tributeMult = 1 + (state.skills.celestial_tribute || 0) * 1.5;
    const harmonyMult = 1 + (state.skills.golden_harmony || 0) * 0.45;
    const pOmniMult = 1 + (state.pUpgrades.p_omni_blessing || 0) * 0.6;
    // 稲魂1つにつき +20% 永続ボーナス（稲魂の共鳴でさらに強化）
    const perSeedBonus = 0.20
        + (state.skills.soul_resonance || 0) * 0.04
        + (state.skills.astral_soul_link || 0) * 0.06
        + (state.pUpgrades.p_seed_power || 0) * 0.08;
    const seedBonusMult = 1 + (state.seeds || 0) * perSeedBonus;
    const pValMult = 1 + (state.pUpgrades.p_value_mult || 0) * 0.5;
    // 実績1つ解除ごとに +2% 永続ボーナス
    const achMult = 1 + getUnlockedAchievementCount(state) * 0.02;

    const value = Math.max(1, Math.round(
        species.baseValue * gradeMult * skillValMult * imperialMult * merchantMult * tributeMult * harmonyMult * pOmniMult * seedBonusMult * pValMult * achMult
    ));

    return {
        speciesIdx,
        name: species.name,
        grade,
        maxHp,
        value,
        color: species.color,
        earColor: species.earColor
    };
}

function getCurrentRiceStats() {
    return getRiceStatsFromTotalTier(state.skills.rice_evolution || 0);
}

function getSwingInterval(speedLv = state.skills.swing_speed || 0) {
    const pSpeedMult = Math.pow(0.92, (state.pUpgrades && state.pUpgrades.p_swing_speed) || 0);
    return Math.max(0.08, 3.0 * Math.pow(0.91, speedLv) * pSpeedMult);
}

function getAttackDamage() {
    const base = 1 + (state.skills.sharp_sickle || 0) + (state.skills.crimson_blade || 0) * 25;
    const heavyMult = 1 + (state.skills.heavy_blade || 0) * 0.35;
    const godSlayerMult = 1 + (state.skills.god_slayer_edge || 0) * 0.6;
    const infinityMult = 1 + (state.skills.infinity_edge || 0) * 1.2;
    const harmonyMult = 1 + (state.skills.golden_harmony || 0) * 0.45;
    const pOmniMult = 1 + (state.pUpgrades.p_omni_blessing || 0) * 0.6;
    const perSeedBonus = 0.20
        + (state.skills.soul_resonance || 0) * 0.04
        + (state.skills.astral_soul_link || 0) * 0.06
        + (state.pUpgrades.p_seed_power || 0) * 0.08;
    const seedBonusMult = 1 + (state.seeds || 0) * perSeedBonus;
    const pDmgMult = 1 + (state.pUpgrades.p_base_damage || 0) * 0.5;
    return Math.max(1, Math.round(base * heavyMult * godSlayerMult * infinityMult * harmonyMult * pOmniMult * seedBonusMult * pDmgMult));
}

function getMaxRunTimeFromState(s = state) {
    const skillTime = (s.skills.extend_time || 0) * 2.0;
    const eternalTime = (s.skills.eternal_sunset || 0) * 3.0;
    const pTime = (s.pUpgrades.p_time_bonus || 0) * 3.0;
    return 10.0 + skillTime + eternalTime + pTime;
}

function getMaxRunTime() {
    return getMaxRunTimeFromState(state);
}

function getNodeCost(node, level = state.skills[node.id] || 0) {
    if (level >= node.maxLevel) return Infinity;
    const discountPct = Math.min(75, ((state.pUpgrades && state.pUpgrades.p_cost_discount) || 0) * 5);
    const discountMult = 1 - discountPct / 100;
    return Math.max(1, Math.floor(node.baseCost * Math.pow(node.costMult, level) * discountMult));
}

// ==========================================
// 4.5 実績チェック＆トースト表示
// ==========================================

let toastQueue = [];
let toastTimer = null;

function checkAchievements() {
    let newlyUnlocked = false;
    for (const ach of ACHIEVEMENTS) {
        if (!state.unlockedAchievements[ach.id] && ach.check(state)) {
            state.unlockedAchievements[ach.id] = Date.now();
            newlyUnlocked = true;
            toastQueue.push(ach);
        }
    }
    if (newlyUnlocked) {
        saveGame();
        updateHudUI();
        if (isOverlayOpen("hubModal") && !document.getElementById("panelAchievements").classList.contains("hidden")) {
            renderAchievementsUI();
        }
        showNextAchievementToast();
    }
}

function showNextAchievementToast() {
    if (toastTimer || toastQueue.length === 0) return;
    const ach = toastQueue.shift();
    const toast = document.getElementById("achievementToast");
    document.getElementById("toastAchIcon").textContent = ach.icon;
    document.getElementById("toastAchTitle").textContent = ach.title;

    toast.classList.remove("opacity-0", "translate-y-4");
    toast.classList.add("opacity-100", "translate-y-0");

    toastTimer = setTimeout(() => {
        toast.classList.remove("opacity-100", "translate-y-0");
        toast.classList.add("opacity-0", "translate-y-4");
        setTimeout(() => {
            toastTimer = null;
            showNextAchievementToast();
        }, 320);
    }, 2400);
}

// ==========================================
// 5. メインゲームループ & 高速バッチ収穫ロジック（転生後の処理過多防止）
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startBgCanvas = document.getElementById("startBgCanvas");
const sCtx = startBgCanvas ? startBgCanvas.getContext("2d") : null;

let width = window.innerWidth;
let height = window.innerHeight;

function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (startBgCanvas && sCtx) {
        startBgCanvas.width = width * dpr;
        startBgCanvas.height = height * dpr;
        sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const RESULT_LOCK_DURATION = 0.7;

// パフォーマンス保護用の上限値（転生後に超高速化してもフレームレートを維持）
const MAX_PARTICLES = 45;
const MAX_FLOATING_TEXTS = 10;

const runState = {
    mode: "start", // "start" | "playing" | "result" | "hub"
    timeLeft: 10.0,
    swingTimer: 0,
    bgHarvestTimer: 0,
    currentHp: 5,
    maxHp: 5,
    runHarvested: 0,
    runEarned: 0,
    resultLockRemaining: 0,
    shakeTime: 0,
    shakeIntensity: 0,
    stalkBend: 0,
    stalkBendVel: 0,
    stalkBendDir: 1,
    slashAnim: 0,
    slashAngle: -0.4,
    lastVisualFxTime: 0,
    particles: [],
    floatingTexts: [],
    bgStalks: [],
    clouds: []
};

function initBackgroundElements() {
    runState.bgStalks = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
        runState.bgStalks.push({
            xRatio: (i / count) + (Math.random() * 0.018 - 0.009),
            heightScale: 0.72 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2,
            rowOffset: (i % 3) * 14
        });
    }

    runState.clouds = [];
    for (let i = 0; i < 5; i++) {
        runState.clouds.push({
            x: Math.random() * width,
            y: height * (0.1 + Math.random() * 0.24),
            w: 110 + Math.random() * 140,
            speed: 8 + Math.random() * 10
        });
    }
}
initBackgroundElements();

function startNewRun() {
    audio.initContext();
    const stats = getCurrentRiceStats();
    runState.mode = "playing";
    runState.timeLeft = getMaxRunTime();
    runState.swingTimer = 0;
    runState.currentHp = stats.maxHp;
    runState.maxHp = stats.maxHp;
    runState.runHarvested = 0;
    runState.runEarned = 0;
    runState.resultLockRemaining = 0;
    runState.particles.length = 0;
    runState.floatingTexts.length = 0;
    runState.stalkBend = 0;

    setOverlayOpen("startOverlay", false);
    setOverlayOpen("resultModal", false);
    setOverlayOpen("hubModal", false);
    setOverlayOpen("settingsModal", false);
    setOverlayOpen("customDialog", false);

    document.getElementById("actionBar").classList.remove("hidden");
    document.getElementById("btnOpenHubTop").classList.remove("hidden");

    audio.playSE("swing");
    updateHudUI();
}

/**
 * 転生後でも処理落ちしない高速バッチ攻撃・収穫処理
 * 1フレームで何百株も刈り取れる場合でもループ回数を O(1) で数学的に一括処理する
 */
function performBatchStrike(rawDamage, canCrit = true, isBackground = false) {
    const stats = getCurrentRiceStats();
    const simCount = getSimultaneousCount();
    const hasOverkill = (state.skills.overkill_carry || 0) > 0;

    let dmgPerTarget = rawDamage;
    let isCrit = false;

    if (canCrit) {
        const critChance = Math.min(1, (state.skills.crit_mastery || 0) * 0.04 + (state.pUpgrades.p_crit_chance || 0) * 0.03);
        if (Math.random() < critChance) {
            const critMult = 3.0 + (state.skills.fatal_execution || 0) * 0.25 + (state.pUpgrades.p_crit_mult || 0) * 0.5;
            dmgPerTarget = Math.round(dmgPerTarget * critMult);
            isCrit = true;
            state.totalCrits = (state.totalCrits || 0) + 1;
        }
    }

    let harvestedClusters = 0;

    if (!hasOverkill) {
        // 貫通なし：現在表示中の1株（＋同時収穫分）にダメージ
        runState.currentHp -= dmgPerTarget;
        if (runState.currentHp <= 0) {
            harvestedClusters = 1;
            runState.currentHp = stats.maxHp;
        }
    } else {
        // 貫通あり：余剰ダメージを数学的に一括計算（O(1)処理で絶対にフリーズしない）
        if (dmgPerTarget < runState.currentHp) {
            runState.currentHp -= dmgPerTarget;
        } else {
            const remainingDmg = dmgPerTarget - runState.currentHp;
            const extraKills = Math.floor(remainingDmg / stats.maxHp);
            harvestedClusters = 1 + extraKills;
            const leftover = remainingDmg % stats.maxHp;
            runState.currentHp = stats.maxHp - leftover;
        }
    }

    // 同時収穫本数を掛け合わせる
    let totalHarvestedNow = harvestedClusters * simCount;

    // 連鎖収穫の稲妻スキル判定
    if (totalHarvestedNow > 0) {
        const chainChance = Math.min(0.95, (state.skills.chain_lightning || 0) * 0.04 + (state.pUpgrades.p_chain_chance || 0) * 0.02);
        if (chainChance > 0 && Math.random() < chainChance) {
            const extraSets = 1 + (state.skills.thunder_storm_chain || 0) + (state.pUpgrades.p_chain_count || 0);
            totalHarvestedNow += simCount * extraSets;
        }
    }

    let totalEarnedNow = 0;
    let isJackpot = false;

    if (totalHarvestedNow > 0) {
        const goldenChance = Math.min(1, (state.skills.golden_grain || 0) * 0.05 + (state.pUpgrades.p_golden_chance || 0) * 0.03);
        const jackpotMult = 2.5 + (state.skills.miracle_harvest || 0) * 0.35 + (state.pUpgrades.p_golden_mult || 0) * 0.6;
        if (goldenChance >= 1) {
            isJackpot = true;
            totalEarnedNow = Math.round(totalHarvestedNow * stats.value * jackpotMult);
        } else if (goldenChance > 0) {
            // 期待値ベースの高速計算（大量収穫時も高速）
            const expectedMult = 1 + goldenChance * (jackpotMult - 1);
            isJackpot = Math.random() < goldenChance;
            totalEarnedNow = Math.round(totalHarvestedNow * stats.value * expectedMult);
        } else {
            totalEarnedNow = totalHarvestedNow * stats.value;
        }

        state.money += totalEarnedNow;
        state.lifetimeMoney += totalEarnedNow;
        state.totalHarvested += totalHarvestedNow;

        if (!isBackground && runState.mode === "playing") {
            runState.runHarvested += totalHarvestedNow;
            runState.runEarned += totalEarnedNow;
            if (runState.runHarvested > (state.bestRunHarvest || 0)) {
                state.bestRunHarvest = runState.runHarvested;
            }
        }
    }

    // バックグラウンド収穫中はCanvas演出をスキップして超軽量化
    if (isBackground) {
        return;
    }

    // 視覚エフェクトの生成頻度をスロットリング（毎秒最大16回までに制限し描画過多を防止）
    const now = performance.now();
    const allowVisualFx = (now - runState.lastVisualFxTime) >= 60;

    if (totalHarvestedNow > 0) {
        audio.playSE("harvest");
    } else {
        audio.playSE(isCrit ? "crit" : "hit");
    }

    if (allowVisualFx) {
        runState.lastVisualFxTime = now;

        if (!settings.reduceMotion) {
            runState.stalkBendDir *= -1;
            const bendPower = isCrit ? 11 : 6.5;
            runState.stalkBendVel = runState.stalkBendDir * bendPower;
            runState.slashAnim = 1.0;
            runState.slashAngle = runState.stalkBendDir * (0.25 + Math.random() * 0.35);
            if (totalHarvestedNow > 0) {
                runState.shakeTime = 0.12;
                runState.shakeIntensity = isJackpot ? 7 : 4;
            }
        } else {
            runState.slashAnim = 0.45;
            runState.slashAngle = -0.3;
        }

        const cx = width * 0.5;
        const cy = height * 0.54;

        if (totalHarvestedNow > 0) {
            const countLabel = totalHarvestedNow > 1 ? ` (${formatNumber(totalHarvestedNow)}株)` : "";
            pushFloatingText({
                x: cx,
                y: cy - 105,
                vy: settings.reduceMotion ? -12 : -55,
                text: `${isJackpot ? "大豊作! " : ""}+${formatNumber(totalEarnedNow)}円${countLabel}`,
                color: isJackpot ? "#34d399" : "#fbbf24",
                size: settings.reduceMotion ? 21 : (isJackpot ? 28 : 23),
                life: settings.reduceMotion ? 0.5 : 0.95,
                maxLife: settings.reduceMotion ? 0.5 : 0.95
            });
            if (!settings.reduceMotion) {
                spawnGrainParticles(cx, cy - 40, isJackpot ? 14 : 8, "#fbbf24");
            }
        } else {
            pushFloatingText({
                x: cx + (settings.reduceMotion ? 0 : (Math.random() - 0.5) * 60),
                y: cy - 65,
                vy: settings.reduceMotion ? -15 : -65,
                text: isCrit ? `会心 -${formatNumber(dmgPerTarget)}!` : `-${formatNumber(dmgPerTarget)}`,
                color: isCrit ? "#fde047" : "#ffffff",
                size: settings.reduceMotion ? 20 : (isCrit ? 26 : 19),
                life: settings.reduceMotion ? 0.4 : 0.7,
                maxLife: settings.reduceMotion ? 0.4 : 0.7
            });
            if (!settings.reduceMotion) {
                spawnGrainParticles(cx, cy - 30, isCrit ? 8 : 4, stats.earColor);
            }
        }
    }
}

function pushFloatingText(item) {
    const limit = settings.reduceMotion ? 2 : MAX_FLOATING_TEXTS;
    while (runState.floatingTexts.length >= limit) {
        runState.floatingTexts.shift();
    }
    runState.floatingTexts.push(item);
}

function spawnGrainParticles(x, y, count, color) {
    if (settings.reduceMotion) return;
    const available = MAX_PARTICLES - runState.particles.length;
    const actualCount = Math.min(count, Math.max(0, available));
    for (let i = 0; i < actualCount; i++) {
        const angle = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
        const speed = 90 + Math.random() * 210;
        runState.particles.push({
            x: x + (Math.random() - 0.5) * 40,
            y: y + (Math.random() - 0.5) * 40,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 50,
            gravity: 480,
            size: 3 + Math.random() * 3,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 10,
            color,
            life: 0.45 + Math.random() * 0.3,
            maxLife: 0.75
        });
    }
}

let lastSwipeTime = 0;
let lastTapStamp = 0;

function handleCanvasInteract(clientX, clientY, isSwipe = false) {
    if (runState.mode !== "playing") return;
    const now = performance.now();

    if (!isSwipe && now - lastTapStamp < 40) return;
    if (!isSwipe) lastTapStamp = now;

    if (isSwipe && now - lastSwipeTime < 95) return;
    lastSwipeTime = now;

    state.totalClicks = (state.totalClicks || 0) + 1;

    const activeLv = state.skills.active_slash || 0;
    const pActiveLv = state.pUpgrades.p_active_power || 0;
    const timeSkip = 0.3 + activeLv * 0.12 + pActiveLv * 0.08;

    runState.swingTimer += timeSkip;

    if (!settings.reduceMotion && runState.particles.length < MAX_PARTICLES) {
        runState.particles.push({
            x: clientX,
            y: clientY,
            vx: 0, vy: 0, gravity: 0,
            size: 16,
            rotation: 0,
            vRot: 0,
            color: "#fef08a",
            life: 0.16,
            maxLife: 0.16,
            isRing: true
        });
    }

    if (activeLv > 0 || pActiveLv > 0) {
        const galeMult = 1 + (state.skills.gale_fingertips || 0) * 0.4;
        const pActiveMult = 1 + pActiveLv * 0.5;
        const directDmg = Math.max(1, Math.floor(getAttackDamage() * 0.25 * (1 + activeLv * 0.15) * galeMult * pActiveMult));
        performBatchStrike(directDmg, false, false);
    } else {
        audio.playSE("swing");
        if (!settings.reduceMotion) {
            runState.stalkBendDir *= -1;
            runState.stalkBendVel += runState.stalkBendDir * 2.6;
        }
    }
}

canvas.addEventListener("pointerdown", (e) => {
    handleCanvasInteract(e.clientX, e.clientY, false);
});
canvas.addEventListener("pointermove", (e) => {
    if (e.buttons > 0 || e.pointerType === "touch") {
        handleCanvasInteract(e.clientX, e.clientY, true);
    }
});
canvas.addEventListener("mousedown", (e) => {
    handleCanvasInteract(e.clientX, e.clientY, false);
});
canvas.addEventListener("touchstart", (e) => {
    if (e.touches && e.touches.length > 0) {
        const t = e.touches[0];
        handleCanvasInteract(t.clientX, t.clientY, false);
    }
}, { passive: true });

function updateResultLockUI() {
    const btnSkill = document.getElementById("btnOpenSkillTree");
    const btnRetry = document.getElementById("btnRetryImmediate");
    const lockIndicator = document.getElementById("resultLockIndicator");
    const lockBar = document.getElementById("resultLockBar");
    const lockCountdown = document.getElementById("resultLockCountdown");

    if (runState.resultLockRemaining > 0) {
        btnSkill.disabled = true;
        btnRetry.disabled = true;
        lockIndicator.classList.remove("opacity-0", "pointer-events-none");
        const progress = Math.min(100, Math.max(0, ((RESULT_LOCK_DURATION - runState.resultLockRemaining) / RESULT_LOCK_DURATION) * 100));
        lockBar.style.width = `${progress}%`;
        lockCountdown.textContent = `${runState.resultLockRemaining.toFixed(1)}秒`;
    } else {
        btnSkill.disabled = false;
        btnRetry.disabled = false;
        lockBar.style.width = "100%";
        lockCountdown.textContent = "操作可能";
        lockIndicator.classList.add("opacity-0", "pointer-events-none");
    }
}

function finishRun() {
    runState.mode = "result";
    runState.timeLeft = 0;
    runState.resultLockRemaining = RESULT_LOCK_DURATION;

    audio.playSE("timeup");
    checkAchievements();
    saveGame();
    updateHudUI();

    const stats = getCurrentRiceStats();
    document.getElementById("resHarvestCount").textContent = `${formatNumber(runState.runHarvested)} 株`;
    document.getElementById("resEarnedMoney").textContent = `+${formatNumber(runState.runEarned)} 円`;
    document.getElementById("resRiceTier").textContent = `${stats.name} (グレード ${stats.grade})`;

    updateResultLockUI();
    setOverlayOpen("resultModal", true);
}

// ==========================================
// 6. メインCanvas描画ルーチン & 実時間ベースFPS制御
// ==========================================

let lastLogicTimestamp = performance.now();
let lastRenderTimestamp = performance.now();
let lastHudSyncTimestamp = 0;
let lastAchCheckTimestamp = 0;

function mainLoop(timestamp) {
    const logicDt = Math.min(0.1, (timestamp - lastLogicTimestamp) / 1000);
    lastLogicTimestamp = timestamp;

    updateGame(logicDt, timestamp);

    // ハブ画面開いている間はメイン背景Canvasの再描画をスキップしてCPU/GPU負荷を大幅削減
    if (runState.mode !== "hub") {
        const fps = settings.fpsLimit;
        if (fps <= 0) {
            renderGame(timestamp / 1000);
            if (runState.mode === "start" && isOverlayOpen("startOverlay")) {
                renderStartScreenCanvas(timestamp / 1000);
            }
            lastRenderTimestamp = timestamp;
        } else {
            const frameInterval = 1000 / fps;
            const elapsedRender = timestamp - lastRenderTimestamp;
            if (elapsedRender >= frameInterval - 0.5) {
                renderGame(timestamp / 1000);
                if (runState.mode === "start" && isOverlayOpen("startOverlay")) {
                    renderStartScreenCanvas(timestamp / 1000);
                }
                lastRenderTimestamp = timestamp - (elapsedRender % frameInterval);
            }
        }
    }

    requestAnimationFrame(mainLoop);
}

function updateGame(dt, timestamp) {
    // 定期的な実績チェック（負荷軽減のため0.5秒ごと）
    if (timestamp - lastAchCheckTimestamp > 500) {
        lastAchCheckTimestamp = timestamp;
        checkAchievements();
    }

    // バックグラウンド収穫処理（スキルツリー・実績・転生・リザルト画面中も自動案山子が稼働）
    const bgEffPct = getBackgroundEfficiencyPercent();
    if (bgEffPct > 0 && runState.mode !== "playing") {
        const interval = getSwingInterval();
        runState.bgHarvestTimer += dt;
        if (runState.bgHarvestTimer >= interval) {
            const swings = Math.floor(runState.bgHarvestTimer / interval);
            runState.bgHarvestTimer %= interval;
            const bgDmg = Math.max(1, Math.round(getAttackDamage() * (bgEffPct / 100) * swings));
            performBatchStrike(bgDmg, false, true);

            if (timestamp - lastHudSyncTimestamp > 250) {
                lastHudSyncTimestamp = timestamp;
                updateHudUI();
                if (isOverlayOpen("hubModal") && !document.getElementById("panelSkillTree").classList.contains("hidden")) {
                    updateNodeDetailPanel();
                }
            }
        }
    }

    if (settings.reduceMotion) {
        runState.stalkBend = 0;
        runState.stalkBendVel = 0;
        runState.shakeTime = 0;
        runState.particles.length = 0;
    } else if (runState.mode !== "hub") {
        const springK = 140;
        const damping = 10;
        const force = -springK * runState.stalkBend - damping * runState.stalkBendVel;
        runState.stalkBendVel += force * dt;
        runState.stalkBend += runState.stalkBendVel * dt;

        if (runState.shakeTime > 0) {
            runState.shakeTime = Math.max(0, runState.shakeTime - dt);
        }

        runState.clouds.forEach(c => {
            c.x += c.speed * dt;
            if (c.x - c.w > width) c.x = -c.w;
        });
    }

    if (runState.slashAnim > 0) {
        runState.slashAnim = Math.max(0, runState.slashAnim - dt * 5.5);
    }

    for (let i = runState.particles.length - 1; i >= 0; i--) {
        const p = runState.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
            runState.particles.splice(i, 1);
            continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.rotation += p.vRot * dt;
    }

    for (let i = runState.floatingTexts.length - 1; i >= 0; i--) {
        const ft = runState.floatingTexts[i];
        ft.life -= dt;
        if (ft.life <= 0) {
            runState.floatingTexts.splice(i, 1);
            continue;
        }
        ft.y += ft.vy * dt;
        ft.vy *= 0.96;
    }

    // リザルト誤操作防止ロックのカウントダウン更新
    if (runState.mode === "result" && runState.resultLockRemaining > 0) {
        runState.resultLockRemaining = Math.max(0, runState.resultLockRemaining - dt);
        updateResultLockUI();
    }

    // プレイ中のタイマー＆自動攻撃更新
    if (runState.mode === "playing") {
        runState.timeLeft -= dt;
        if (runState.timeLeft <= 0) {
            finishRun();
            return;
        }

        const interval = getSwingInterval();
        runState.swingTimer += dt;

        if (runState.swingTimer >= interval) {
            const swings = Math.floor(runState.swingTimer / interval);
            runState.swingTimer %= interval;

            let totalSwings = swings;
            const doubleChance = Math.min(1, (state.skills.double_strike || 0) * 0.05 + (state.pUpgrades.p_double_slash || 0) * 0.04);
            if (doubleChance > 0 && Math.random() < doubleChance) {
                totalSwings += 1;
            }
            const tripleChance = Math.min(1, (state.skills.triple_slash || 0) * 0.05);
            if (tripleChance > 0 && Math.random() < tripleChance) {
                totalSwings += 2;
            }
            const speedCountMult = (1 + (state.skills.phantom_afterimage || 0) * 0.12) * (1 + (state.skills.overdrive_reap || 0) * 0.25);
            totalSwings *= speedCountMult;

            const dmg = getAttackDamage() * totalSwings;
            performBatchStrike(dmg, true, false);
        }

        // DOM更新を100ms間隔に間引いてレイアウト再計算負荷を軽減
        if (timestamp - lastHudSyncTimestamp >= 90) {
            lastHudSyncTimestamp = timestamp;
            updateHudUI();
            document.getElementById("hudTimer").innerHTML = `${Math.max(0, runState.timeLeft).toFixed(1)}<span class="text-[10px] sm:text-xs ml-0.5">秒</span>`;
            const pct = Math.min(100, (runState.swingTimer / interval) * 100);
            document.getElementById("swingProgressBar").style.width = `${pct}%`;
        }
    }
}

/**
 * スタート画面・収穫画面共通：空・太陽・雲・山並み・田園地面・黄金の稲穂群の描画
 */
function drawPaddyLandscape(targetCtx, w, h, elapsed) {
    // 秋空の夕焼けグラデーション
    const skyGrad = targetCtx.createLinearGradient(0, 0, 0, h * 0.68);
    skyGrad.addColorStop(0, "#1c1917");
    skyGrad.addColorStop(0.45, "#7c2d12");
    skyGrad.addColorStop(0.85, "#d97706");
    skyGrad.addColorStop(1, "#fbbf24");
    targetCtx.fillStyle = skyGrad;
    targetCtx.fillRect(0, 0, w, h);

    // 太陽と後光
    const sunX = w * 0.5;
    const sunY = h * 0.36;
    const sunRadius = Math.min(w, h) * 0.14;
    if (!settings.reduceMotion) {
        const glow = targetCtx.createRadialGradient(sunX, sunY, sunRadius * 0.2, sunX, sunY, sunRadius * 2.4);
        glow.addColorStop(0, "rgba(254, 240, 138, 0.55)");
        glow.addColorStop(1, "rgba(245, 158, 11, 0)");
        targetCtx.fillStyle = glow;
        targetCtx.beginPath();
        targetCtx.arc(sunX, sunY, sunRadius * 2.4, 0, Math.PI * 2);
        targetCtx.fill();
    }
    targetCtx.fillStyle = "rgba(254, 243, 199, 0.85)";
    targetCtx.beginPath();
    targetCtx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    targetCtx.fill();

    // 流れる雲
    if (!settings.reduceMotion) {
        targetCtx.fillStyle = "rgba(254, 215, 170, 0.16)";
        runState.clouds.forEach(c => {
            const cloudH = 26;
            roundRect(targetCtx, c.x - c.w * 0.5, c.y - cloudH * 0.5, c.w, cloudH, cloudH * 0.5);
            targetCtx.fill();
        });
    }

    // 遠景の山並み（二重の稜線）
    targetCtx.fillStyle = "#3b2314";
    targetCtx.beginPath();
    targetCtx.moveTo(0, h * 0.63);
    targetCtx.quadraticCurveTo(w * 0.18, h * 0.46, w * 0.4, h * 0.59);
    targetCtx.quadraticCurveTo(w * 0.65, h * 0.44, w * 0.88, h * 0.58);
    targetCtx.lineTo(w, h * 0.53);
    targetCtx.lineTo(w, h);
    targetCtx.lineTo(0, h);
    targetCtx.closePath();
    targetCtx.fill();

    targetCtx.fillStyle = "#291d18";
    targetCtx.beginPath();
    targetCtx.moveTo(0, h * 0.65);
    targetCtx.quadraticCurveTo(w * 0.25, h * 0.48, w * 0.52, h * 0.62);
    targetCtx.quadraticCurveTo(w * 0.8, h * 0.45, w, h * 0.63);
    targetCtx.lineTo(w, h);
    targetCtx.lineTo(0, h);
    targetCtx.closePath();
    targetCtx.fill();

    const horizonY = h * 0.66;

    // 田園地面グラデーション
    const groundGrad = targetCtx.createLinearGradient(0, horizonY, 0, h);
    groundGrad.addColorStop(0, "#4c3518");
    groundGrad.addColorStop(0.28, "#332211");
    groundGrad.addColorStop(1, "#140e0a");
    targetCtx.fillStyle = groundGrad;
    targetCtx.fillRect(0, horizonY, w, h - horizonY);

    // 田んぼの畝ライン
    targetCtx.strokeStyle = "rgba(217, 119, 6, 0.14)";
    targetCtx.lineWidth = 1.5;
    for (let r = 1; r <= 4; r++) {
        const ry = horizonY + (h - horizonY) * (r * 0.16);
        targetCtx.beginPath();
        targetCtx.moveTo(0, ry);
        targetCtx.lineTo(w, ry);
        targetCtx.stroke();
    }

    // 田園に広がる黄金の稲穂群
    drawPaddyFieldRice(targetCtx, w, h, horizonY, elapsed);
}

/**
 * スタート画面・収穫画面共通：奥から手前へ広がる黄金の稲穂群の描画
 */
function drawPaddyFieldRice(targetCtx, w, h, horizonY, elapsed) {
    const rows = 14;
    const swayBase = settings.reduceMotion ? 0 : elapsed * 2.1;
    for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1); // 0(奥) -> 1(手前)
        const rowY = horizonY + Math.pow(depth, 1.25) * (h - horizonY + 25);
        const stalkH = 26 + depth * 95;
        const spacing = 14 + depth * 22;
        const cols = Math.ceil(w / spacing) + 2;

        for (let c = -1; c < cols; c++) {
            const jitter = Math.sin(r * 13.7 + c * 7.3) * (spacing * 0.35);
            const sx = c * spacing + (r % 2) * (spacing * 0.5) + jitter;
            const phase = sx * 0.015 + r * 0.6;
            const sway = settings.reduceMotion ? 4 : Math.sin(swayBase + phase) * (4 + depth * 12);

            // 茎
            const tipX = sx + sway;
            const tipY = rowY - stalkH;
            targetCtx.strokeStyle = depth < 0.4 ? "rgba(161, 128, 32, 0.55)" : "rgba(180, 145, 35, 0.85)";
            targetCtx.lineWidth = 1.2 + depth * 2.2;
            targetCtx.beginPath();
            targetCtx.moveTo(sx, rowY);
            targetCtx.quadraticCurveTo(sx + sway * 0.35, rowY - stalkH * 0.55, tipX, tipY);
            targetCtx.stroke();

            // 垂れ下がる黄金の稲穂
            const droopX = tipX + (8 + depth * 22);
            const droopY = tipY + (10 + depth * 26);
            targetCtx.strokeStyle = depth < 0.4 ? "#d97706" : "#fbbf24";
            targetCtx.lineWidth = 2 + depth * 3.5;
            targetCtx.beginPath();
            targetCtx.moveTo(tipX, tipY);
            targetCtx.quadraticCurveTo(tipX + (5 + depth * 12), tipY + 2, droopX, droopY);
            targetCtx.stroke();

            // 手前の稲穂には籾粒のハイライトを追加
            if (depth > 0.35) {
                targetCtx.fillStyle = "#fef08a";
                for (let g = 1; g <= 4; g++) {
                    const t = g / 4;
                    const gx = tipX + (droopX - tipX) * t;
                    const gy = tipY + (droopY - tipY) * t * t;
                    targetCtx.beginPath();
                    targetCtx.ellipse(gx, gy, 2.2 + depth * 2.8, 1.1 + depth * 1.3, 0.55, 0, Math.PI * 2);
                    targetCtx.fill();
                }
            }
        }
    }
}

/**
 * スタート画面専用：フルスクリーンに広がる黄金の稲と田園風景の描画
 */
function renderStartScreenCanvas(elapsed) {
    if (!sCtx) return;
    const w = width;
    const h = height;
    sCtx.clearRect(0, 0, w, h);

    // 収穫時と同じ空・太陽・雲・山並み・田園風景を描画
    drawPaddyLandscape(sCtx, w, h, elapsed);

    // 画面上下にテキスト視認性を高めるビネットグラデーション
    const vignette = sCtx.createLinearGradient(0, 0, 0, h);
    vignette.addColorStop(0, "rgba(12, 10, 9, 0.45)");
    vignette.addColorStop(0.45, "rgba(12, 10, 9, 0.15)");
    vignette.addColorStop(1, "rgba(12, 10, 9, 0.72)");
    sCtx.fillStyle = vignette;
    sCtx.fillRect(0, 0, w, h);
}

function renderGame(elapsed) {
    ctx.save();

    if (!settings.reduceMotion && runState.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * runState.shakeIntensity * 2;
        const sy = (Math.random() - 0.5) * runState.shakeIntensity * 2;
        ctx.translate(sx, sy);
    }

    drawPaddyLandscape(ctx, width, height, elapsed);

    const stats = getCurrentRiceStats();

    const stalkBaseX = width * 0.5;
    const stalkBaseY = height * 0.76;
    const windSway = settings.reduceMotion ? 0 : Math.sin(elapsed * 2.5) * 0.05;
    const totalBend = windSway + runState.stalkBend;

    drawHeroRiceCluster(stalkBaseX, stalkBaseY, totalBend, stats);
    drawRiceHpBarOnCanvas(stalkBaseX, stalkBaseY + 28, stats);

    if (runState.slashAnim > 0) {
        drawSickleSlash(stalkBaseX, stalkBaseY - 120, runState.slashAnim, runState.slashAngle);
    }

    if (!settings.reduceMotion && runState.particles.length > 0) {
        runState.particles.forEach(p => {
            ctx.save();
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            if (p.isRing) {
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(p.x, p.y, (1 - alpha) * 38 + 6, 0, Math.PI * 2);
                ctx.stroke();
            } else {
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.7, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        });
    }

    if (runState.floatingTexts.length > 0) {
        ctx.textAlign = "center";
        runState.floatingTexts.forEach(ft => {
            const alpha = settings.reduceMotion ? 1 : Math.min(1, (ft.life / ft.maxLife) * 1.5);
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.font = `900 ${ft.size}px 'Noto Sans JP', sans-serif`;
            if (!settings.reduceMotion) {
                ctx.lineWidth = 3.5;
                ctx.strokeStyle = "rgba(15, 10, 5, 0.85)";
                ctx.strokeText(ft.text, ft.x, ft.y);
            }
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
        });
        ctx.globalAlpha = 1;
    }

    ctx.restore();
}

function drawHeroRiceCluster(baseX, baseY, bend, stats) {
    const stalkCount = 7;
    const scale = Math.min(1.25, Math.max(0.85, Math.min(width, height) / 720));

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(scale, scale);

    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 6, 68, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < stalkCount; i++) {
        const norm = (i - (stalkCount - 1) / 2) / ((stalkCount - 1) / 2);
        const offsetX = norm * 22;
        const baseSpread = norm * 0.24;
        const stalkHeight = 195 - Math.abs(norm) * 22;
        const totalAngle = baseSpread + bend * (1 + Math.abs(norm) * 0.2);

        ctx.save();
        ctx.translate(offsetX, 0);
        ctx.rotate(totalAngle);

        const tipX = Math.sin(totalAngle) * 35 + norm * 28;
        const tipY = -stalkHeight;
        ctx.strokeStyle = "#65a30d";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(tipX * 0.3, tipY * 0.55, tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = "#4d7c0f";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tipX * 0.25, tipY * 0.45);
        ctx.quadraticCurveTo(tipX * 0.25 + (norm >= 0 ? 45 : -45), tipY * 0.55, tipX * 0.25 + (norm >= 0 ? 65 : -65), tipY * 0.32);
        ctx.stroke();

        const droopX = tipX + (norm >= 0 ? 42 : 34);
        const droopY = tipY + 48;
        ctx.strokeStyle = stats.color;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.quadraticCurveTo(tipX + 26, tipY + 6, droopX, droopY);
        ctx.stroke();

        const visualGrade = Math.min(MAX_GRADE_PER_SPECIES, stats.grade);
        const grainCount = 5 + visualGrade;
        for (let g = 1; g <= grainCount; g++) {
            const t = g / grainCount;
            const gx = (1 - t) * (1 - t) * tipX + 2 * (1 - t) * t * (tipX + 26) + t * t * droopX;
            const gy = (1 - t) * (1 - t) * tipY + 2 * (1 - t) * t * (tipY + 6) + t * t * droopY;

            ctx.save();
            ctx.translate(gx, gy);
            ctx.rotate(0.6 + (g % 2 === 0 ? 0.35 : -0.35));
            ctx.fillStyle = g % 2 === 0 ? stats.earColor : stats.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.2 + visualGrade * 0.3, 2.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    ctx.restore();
}

function drawRiceHpBarOnCanvas(cx, cy, stats) {
    const barW = Math.min(300, width * 0.72);
    const barH = 18;
    const x = cx - barW / 2;
    const y = cy;

    ctx.fillStyle = "rgba(28, 25, 23, 0.88)";
    roundRect(ctx, x - 4, y - 4, barW + 8, barH + 8, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 158, 11, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const hpRatio = Math.max(0, Math.min(1, runState.currentHp / runState.maxHp));
    if (hpRatio > 0) {
        ctx.fillStyle = "#e11d48";
        roundRect(ctx, x, y, barW * hpRatio, barH, 7);
        ctx.fill();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 12px 'Noto Sans JP', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
        `HP: ${formatNumber(Math.max(0, runState.currentHp))} / ${formatNumber(runState.maxHp)}`,
        cx,
        y + barH / 2 + 0.5
    );
}

function drawSickleSlash(cx, cy, anim, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha = anim;

    const radius = 125;
    const startAngle = -Math.PI * 0.75 + (1 - anim) * 0.8;
    const endAngle = Math.PI * 0.15;

    ctx.strokeStyle = "rgba(254, 240, 138, 0.9)";
    ctx.lineWidth = 12 * anim;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.stroke();

    ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// ==========================================
// 7. UI更新 & スキルツリーCanvas描画
// ==========================================

function updateHudUI() {
    const stats = getCurrentRiceStats();
    const interval = getSwingInterval();
    const dmg = getAttackDamage();
    const simCount = getSimultaneousCount();
    const activeLv = state.skills.active_slash || 0;

    document.getElementById("hudMoney").textContent = `${formatNumber(state.money)} 円`;
    document.getElementById("hudRiceName").textContent = stats.name;
    document.getElementById("hudRiceGrade").textContent = `G${stats.grade}`;
    document.getElementById("hudRiceHp").textContent = formatNumber(stats.maxHp);
    document.getElementById("hudRiceVal").textContent = `${formatNumber(stats.value)}円`;

    document.getElementById("hudAttackInfo").textContent = `${formatNumber(dmg)}ダメ×${simCount}株 / ${interval.toFixed(2)}秒`;
    const pActiveLv = state.pUpgrades.p_active_power || 0;
    document.getElementById("hudClickInfo").textContent = `+${(0.3 + activeLv * 0.12 + pActiveLv * 0.08).toFixed(2)}秒短縮`;

    if (state.seeds > 0 || state.prestigeCount > 0) {
        document.getElementById("hudPrestigeBox").classList.remove("hidden");
        document.getElementById("hudSeeds").textContent = `${formatNumber(state.seeds)} 魂`;
        document.getElementById("hubSeedDisplay").classList.remove("hidden");
        document.getElementById("hubSeeds").textContent = `${formatNumber(state.seeds)} 魂`;
    } else {
        document.getElementById("hudPrestigeBox").classList.add("hidden");
        document.getElementById("hudSeeds").textContent = "0 魂";
        document.getElementById("hubSeedDisplay").classList.add("hidden");
        document.getElementById("hubSeeds").textContent = "0 魂";
    }

    document.getElementById("hubMoney").textContent = `${formatNumber(state.money)} 円`;
    document.getElementById("hubRiceName").textContent = stats.name;
    const maxGradeLabel = stats.grade > MAX_GRADE_PER_SPECIES ? "∞" : MAX_GRADE_PER_SPECIES;
    document.getElementById("hubRiceGrade").textContent = `グレード ${stats.grade} / ${maxGradeLabel}`;
    document.getElementById("hubRiceHp").textContent = formatNumber(stats.maxHp);
    document.getElementById("hubRiceVal").textContent = `${formatNumber(stats.value)} 円`;

    const bgInd = document.getElementById("bgHarvestIndicator");
    if (getBackgroundEfficiencyPercent() > 0) {
        bgInd.classList.remove("hidden");
    } else {
        bgInd.classList.add("hidden");
    }

    const achCount = getUnlockedAchievementCount(state);
    document.getElementById("tabAchBadge").textContent = `${achCount}/${ACHIEVEMENTS.length}`;

    updateTreeStatsUI();
}

function updateTreeStatsUI() {
    const atkEl = document.getElementById("statAtkDmg");
    if (!atkEl) return;

    const dmg = getAttackDamage();
    const interval = getSwingInterval();
    const simCount = getSimultaneousCount();
    const maxTime = getMaxRunTime();
    const bgEff = getBackgroundEfficiencyPercent();

    const critRate = Math.min(100, (state.skills.crit_mastery || 0) * 4 + (state.pUpgrades.p_crit_chance || 0) * 3);
    const critMult = 3.0 + (state.skills.fatal_execution || 0) * 0.25 + (state.pUpgrades.p_crit_mult || 0) * 0.5;

    const jackpotRate = Math.min(100, (state.skills.golden_grain || 0) * 5 + (state.pUpgrades.p_golden_chance || 0) * 3);
    const jackpotMult = 2.5 + (state.skills.miracle_harvest || 0) * 0.35 + (state.pUpgrades.p_golden_mult || 0) * 0.6;

    const chainRate = Math.min(95, (state.skills.chain_lightning || 0) * 4 + (state.pUpgrades.p_chain_chance || 0) * 2);
    const perSeedPct = 20
        + (state.skills.soul_resonance || 0) * 4
        + (state.skills.astral_soul_link || 0) * 6
        + (state.pUpgrades.p_seed_power || 0) * 8;
    const seedBonusPct = (state.seeds || 0) * perSeedPct;
    const achBonusPct = getUnlockedAchievementCount(state) * 2;

    atkEl.textContent = formatNumber(dmg);
    document.getElementById("statSwingInt").textContent = `${interval.toFixed(2)}秒`;
    document.getElementById("statSimCount").textContent = `${formatNumber(simCount)}株`;
    document.getElementById("statMaxTime").textContent = `${maxTime.toFixed(1)}秒`;
    document.getElementById("statCritInfo").textContent = `${critRate}% (${critMult.toFixed(1)}倍)`;
    document.getElementById("statJackpotInfo").textContent = `${jackpotRate}% (${jackpotMult.toFixed(1)}倍)`;
    document.getElementById("statChainRate").textContent = `${chainRate}%`;
    document.getElementById("statTotalBonus").textContent = `+${formatNumber(seedBonusPct + achBonusPct)}%`;
    document.getElementById("statBgEfficiency").textContent = `待機効率 ${bgEff}%`;
}

// --- スキルツリーCanvas制御 ---
const treeCanvas = document.getElementById("treeCanvas");
const tCtx = treeCanvas.getContext("2d");

const treeView = {
    offsetX: 0,
    offsetY: 0,
    scale: 0.9,
    minScale: 0.35,
    maxScale: 2.2,
    isDragging: false,
    hasMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    pointerDownX: 0,
    pointerDownY: 0,
    activePointers: new Map(),
    isPinching: false,
    lastPinchDist: 0,
    lastPinchMidX: 0,
    lastPinchMidY: 0,
    selectedNodeId: "rice_evolution"
};

function updateZoomLabel() {
    const label = document.getElementById("treeZoomLabel");
    if (label) {
        label.textContent = `${Math.round(treeView.scale * 100)}%`;
    }
}

function zoomTreeAt(newScale, pivotX, pivotY) {
    const rect = treeCanvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const clampedScale = Math.max(treeView.minScale, Math.min(treeView.maxScale, newScale));
    if (Math.abs(clampedScale - treeView.scale) < 0.0001) return;

    const px = pivotX !== undefined ? pivotX : rect.width / 2;
    const py = pivotY !== undefined ? pivotY : rect.height / 2;

    const worldX = (px - (rect.width / 2 + treeView.offsetX)) / treeView.scale;
    const worldY = (py - (rect.height / 2 + treeView.offsetY)) / treeView.scale;

    treeView.scale = clampedScale;

    treeView.offsetX = px - rect.width / 2 - worldX * treeView.scale;
    treeView.offsetY = py - rect.height / 2 - worldY * treeView.scale;

    updateZoomLabel();
    renderSkillTreeCanvas();
}

function resizeTreeCanvas() {
    if (!treeCanvas.parentElement) return;
    const rect = treeCanvas.parentElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    treeCanvas.width = rect.width * dpr;
    treeCanvas.height = rect.height * dpr;
    tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateZoomLabel();
    renderSkillTreeCanvas();
}
window.addEventListener("resize", () => {
    if (isOverlayOpen("hubModal")) {
        resizeTreeCanvas();
    }
});

function isNodeUnlocked(node) {
    if (!node.parent) return true;
    return (state.skills[node.parent] || 0) >= 1;
}

function renderSkillTreeCanvas() {
    const rect = treeCanvas.parentElement.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w === 0 || h === 0) return;

    tCtx.clearRect(0, 0, w, h);

    tCtx.fillStyle = "#0c0a09";
    tCtx.fillRect(0, 0, w, h);

    const centerX = w / 2 + treeView.offsetX;
    const centerY = h / 2 + treeView.offsetY;
    const scale = treeView.scale;

    if (!settings.reduceMotion) {
        tCtx.strokeStyle = "rgba(245, 158, 11, 0.06)";
        tCtx.lineWidth = 1;
        const gridSize = 40 * scale;
        const startGridX = ((centerX % gridSize) + gridSize) % gridSize;
        const startGridY = ((centerY % gridSize) + gridSize) % gridSize;
        for (let gx = startGridX; gx < w; gx += gridSize) {
            tCtx.beginPath(); tCtx.moveTo(gx, 0); tCtx.lineTo(gx, h); tCtx.stroke();
        }
        for (let gy = startGridY; gy < h; gy += gridSize) {
            tCtx.beginPath(); tCtx.moveTo(0, gy); tCtx.lineTo(w, gy); tCtx.stroke();
        }
    }

    tCtx.save();
    tCtx.translate(centerX, centerY);
    tCtx.scale(scale, scale);

    SKILL_NODES.forEach(node => {
        if (!node.parent) return;
        const parent = SKILL_NODES.find(n => n.id === node.parent);
        if (!parent) return;

        const unlocked = isNodeUnlocked(node);
        tCtx.strokeStyle = unlocked ? "#d97706" : "#292524";
        tCtx.lineWidth = unlocked ? 4 : 2.5;
        tCtx.beginPath();
        tCtx.moveTo(parent.x, parent.y);
        tCtx.lineTo(node.x, node.y);
        tCtx.stroke();
    });

    SKILL_NODES.forEach(node => {
        const nx = node.x;
        const ny = node.y;
        const lv = state.skills[node.id] || 0;
        const unlocked = isNodeUnlocked(node);
        const isMax = lv >= node.maxLevel;
        const cost = getNodeCost(node, lv);
        const canAfford = unlocked && !isMax && state.money >= cost;
        const isSelected = treeView.selectedNodeId === node.id;

        const radius = node.id === "rice_evolution" ? 36 : 29;

        if (isSelected) {
            tCtx.strokeStyle = "#fde047";
            tCtx.lineWidth = 3;
            tCtx.beginPath();
            tCtx.arc(nx, ny, radius + 7, 0, Math.PI * 2);
            tCtx.stroke();
        }

        if (canAfford && !settings.reduceMotion) {
            tCtx.fillStyle = "rgba(245, 158, 11, 0.22)";
            tCtx.beginPath();
            tCtx.arc(nx, ny, radius + 5, 0, Math.PI * 2);
            tCtx.fill();
        }

        tCtx.fillStyle = !unlocked ? "#1c1917" : isMax ? "#065f46" : canAfford ? "#78350f" : "#292524";
        tCtx.beginPath();
        tCtx.arc(nx, ny, radius, 0, Math.PI * 2);
        tCtx.fill();

        tCtx.strokeStyle = !unlocked ? "#44403c" : isMax ? "#34d399" : canAfford ? "#fbbf24" : "#78716c";
        tCtx.lineWidth = 2.5;
        tCtx.stroke();

        tCtx.font = `${node.id === "rice_evolution" ? 24 : 20}px sans-serif`;
        tCtx.textAlign = "center";
        tCtx.textBaseline = "middle";
        tCtx.globalAlpha = unlocked ? 1 : 0.35;
        tCtx.fillText(node.icon, nx, ny - 2);
        tCtx.globalAlpha = 1;

        const badgeText = isMax ? "MAX" : Number.isFinite(node.maxLevel) ? `${lv}/${node.maxLevel}` : `Lv.${lv}`;
        tCtx.fillStyle = "#0c0a09";
        roundRect(tCtx, nx - 24, ny + radius - 9, 48, 16, 6);
        tCtx.fill();
        tCtx.strokeStyle = isMax ? "#34d399" : "#b45309";
        tCtx.lineWidth = 1;
        tCtx.stroke();

        tCtx.fillStyle = isMax ? "#6ee7b7" : "#fef3c7";
        tCtx.font = "bold 10px 'Noto Sans JP', sans-serif";
        tCtx.fillText(badgeText, nx, ny + radius - 1);

        if (unlocked) {
            tCtx.fillStyle = "#e7e5e4";
            tCtx.font = "bold 11px 'Noto Sans JP', sans-serif";
            tCtx.fillText(node.title, nx, ny + radius + 17);
        }
    });

    tCtx.restore();
}

treeCanvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const rect = treeCanvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const zoomFactor = Math.exp(-e.deltaY * 0.0012);
    zoomTreeAt(treeView.scale * zoomFactor, px, py);
}, { passive: false });

function getPinchMetrics(p1, p2) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    return {
        dist: Math.hypot(dx, dy),
        midX: (p1.x + p2.x) / 2,
        midY: (p1.y + p2.y) / 2
    };
}

treeCanvas.addEventListener("pointerdown", (e) => {
    try {
        treeCanvas.setPointerCapture(e.pointerId);
    } catch (err) { }
    const rect = treeCanvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    treeView.activePointers.set(e.pointerId, { x: px, y: py });

    if (treeView.activePointers.size === 1) {
        treeView.isPinching = false;
        treeView.isDragging = true;
        treeView.hasMoved = false;
        treeView.pointerDownX = px;
        treeView.pointerDownY = py;
        treeView.dragStartX = px - treeView.offsetX;
        treeView.dragStartY = py - treeView.offsetY;
    } else if (treeView.activePointers.size === 2) {
        treeView.isDragging = false;
        treeView.hasMoved = true;
        treeView.isPinching = true;
        const pts = Array.from(treeView.activePointers.values());
        const metrics = getPinchMetrics(pts[0], pts[1]);
        treeView.lastPinchDist = metrics.dist;
        treeView.lastPinchMidX = metrics.midX;
        treeView.lastPinchMidY = metrics.midY;
    }
});

treeCanvas.addEventListener("pointermove", (e) => {
    if (!treeView.activePointers.has(e.pointerId)) return;
    const rect = treeCanvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    treeView.activePointers.set(e.pointerId, { x: px, y: py });

    if (treeView.activePointers.size === 2) {
        const pts = Array.from(treeView.activePointers.values());
        const metrics = getPinchMetrics(pts[0], pts[1]);

        if (!treeView.isPinching) {
            treeView.isPinching = true;
            treeView.lastPinchDist = metrics.dist;
            treeView.lastPinchMidX = metrics.midX;
            treeView.lastPinchMidY = metrics.midY;
            return;
        }

        const panDx = metrics.midX - treeView.lastPinchMidX;
        const panDy = metrics.midY - treeView.lastPinchMidY;
        treeView.offsetX += panDx;
        treeView.offsetY += panDy;

        if (treeView.lastPinchDist > 5 && metrics.dist > 5) {
            const scaleRatio = metrics.dist / treeView.lastPinchDist;
            zoomTreeAt(treeView.scale * scaleRatio, metrics.midX, metrics.midY);
        } else {
            renderSkillTreeCanvas();
        }

        treeView.lastPinchDist = metrics.dist;
        treeView.lastPinchMidX = metrics.midX;
        treeView.lastPinchMidY = metrics.midY;
    } else if (treeView.activePointers.size === 1 && treeView.isDragging && !treeView.isPinching) {
        const moveDist = Math.hypot(px - treeView.pointerDownX, py - treeView.pointerDownY);
        if (moveDist > 6) {
            treeView.hasMoved = true;
        }
        treeView.offsetX = px - treeView.dragStartX;
        treeView.offsetY = py - treeView.dragStartY;
        renderSkillTreeCanvas();
    }
});

function handleTreePointerEnd(e) {
    if (!treeView.activePointers.has(e.pointerId)) return;
    const rect = treeCanvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (treeView.activePointers.size === 1 && !treeView.hasMoved && !treeView.isPinching) {
        const worldX = (px - (rect.width / 2 + treeView.offsetX)) / treeView.scale;
        const worldY = (py - (rect.height / 2 + treeView.offsetY)) / treeView.scale;

        for (const node of SKILL_NODES) {
            const dx = worldX - node.x;
            const dy = worldY - node.y;
            if (dx * dx + dy * dy <= 38 * 38) {
                treeView.selectedNodeId = node.id;
                updateNodeDetailPanel();
                renderSkillTreeCanvas();
                break;
            }
        }
    }

    treeView.activePointers.delete(e.pointerId);

    if (treeView.activePointers.size === 1) {
        const remaining = Array.from(treeView.activePointers.values())[0];
        treeView.isDragging = true;
        treeView.hasMoved = true;
        treeView.dragStartX = remaining.x - treeView.offsetX;
        treeView.dragStartY = remaining.y - treeView.offsetY;
    } else if (treeView.activePointers.size === 0) {
        treeView.isDragging = false;
        treeView.isPinching = false;
        treeView.hasMoved = false;
    }
}

treeCanvas.addEventListener("pointerup", handleTreePointerEnd);
treeCanvas.addEventListener("pointercancel", handleTreePointerEnd);

document.getElementById("btnZoomIn").addEventListener("click", () => {
    zoomTreeAt(treeView.scale * 1.25);
});

document.getElementById("btnZoomOut").addEventListener("click", () => {
    zoomTreeAt(treeView.scale / 1.25);
});

document.getElementById("btnCenterTree").addEventListener("click", () => {
    treeView.offsetX = 0;
    treeView.offsetY = 0;
    treeView.scale = 0.9;
    updateZoomLabel();
    renderSkillTreeCanvas();
});

function updateNodeDetailPanel() {
    const node = SKILL_NODES.find(n => n.id === treeView.selectedNodeId) || SKILL_NODES[0];
    const lv = state.skills[node.id] || 0;
    const unlocked = isNodeUnlocked(node);
    const isMax = lv >= node.maxLevel;
    const cost = getNodeCost(node, lv);

    document.getElementById("nodeCategoryBadge").textContent = node.category;
    document.getElementById("nodeTitle").textContent = `${node.icon} ${node.title}`;
    document.getElementById("nodeLevelText").textContent = Number.isFinite(node.maxLevel) ? `Lv. ${lv} / ${node.maxLevel}` : `Lv. ${lv} / ∞`;
    document.getElementById("nodeDesc").textContent = node.desc;

    document.getElementById("nodeCurrentEffect").textContent = node.effectText(lv);
    document.getElementById("nodeNextEffect").textContent = isMax ? "最大レベル到達" : node.effectText(lv + 1);

    const btnBuy = document.getElementById("btnBuyNode");
    const btnBuyMax = document.getElementById("btnBuyMaxNode");
    const lbl = document.getElementById("btnBuyNodeLabel");
    const costEl = document.getElementById("btnBuyNodeCost");

    if (!unlocked) {
        const parentNode = SKILL_NODES.find(n => n.id === node.parent);
        lbl.textContent = `未解放 (要: ${parentNode ? parentNode.title : "前提スキル"})`;
        costEl.textContent = "---";
        btnBuy.disabled = true;
        btnBuyMax.disabled = true;
    } else if (isMax) {
        lbl.textContent = "強化完了 (MAX)";
        costEl.textContent = "---";
        btnBuy.disabled = true;
        btnBuyMax.disabled = true;
    } else {
        const isLastSpecies = Math.floor(lv / MAX_GRADE_PER_SPECIES) >= RICE_SPECIES.length - 1;
        if (node.id === "rice_evolution" && !isLastSpecies && ((lv % MAX_GRADE_PER_SPECIES) + 1 === MAX_GRADE_PER_SPECIES)) {
            lbl.textContent = "次の品種へ進化！";
        } else {
            lbl.textContent = "強化する";
        }
        costEl.textContent = `${formatNumber(cost)} 円`;
        const canAfford = state.money >= cost;
        btnBuy.disabled = !canAfford;
        btnBuyMax.disabled = !canAfford;
    }
}

function buySelectedNode(buyMax = false) {
    const node = SKILL_NODES.find(n => n.id === treeView.selectedNodeId);
    if (!node || !isNodeUnlocked(node)) return;

    let bought = false;
    let evolvedSpecies = false;

    // 買えるだけ最大強化（無限レベルノード時は1クリック最大100回までに制限しフリーズ防止）
    let safetyLoop = 0;
    while (safetyLoop < 100) {
        const lv = state.skills[node.id] || 0;
        if (lv >= node.maxLevel) break;
        const cost = getNodeCost(node, lv);
        if (state.money < cost) break;

        const isLastSpecies = Math.floor(lv / MAX_GRADE_PER_SPECIES) >= RICE_SPECIES.length - 1;
        if (node.id === "rice_evolution" && !isLastSpecies && ((lv % MAX_GRADE_PER_SPECIES) + 1 === MAX_GRADE_PER_SPECIES)) {
            evolvedSpecies = true;
        }

        state.money -= cost;
        state.skills[node.id] = lv + 1;
        bought = true;
        safetyLoop++;
        if (!buyMax) break;
    }

    if (bought) {
        audio.playSE(evolvedSpecies ? "evolve" : "buy");
        checkAchievements();
        saveGame();
        updateHudUI();
        updateNodeDetailPanel();
        renderSkillTreeCanvas();
    }
}

document.getElementById("btnBuyNode").addEventListener("click", () => buySelectedNode(false));
document.getElementById("btnBuyMaxNode").addEventListener("click", () => buySelectedNode(true));

// ==========================================
// 8. プレステージ（転生）システム（所持米資金1億以上で獲得・強化による獲得量増加なし）
// ==========================================

const PRESTIGE_MIN_MONEY = 100000000; // 1億円

function calculatePendingSeeds() {
    // 所持米資金が1億（100,000,000）円未満の場合は獲得できない
    if (state.money < PRESTIGE_MIN_MONEY) return 0;
    const seedGainMult = 1 + ((state.pUpgrades && state.pUpgrades.p_seed_gain) || 0) * 0.25;
    return Math.floor(Math.pow(state.money / PRESTIGE_MIN_MONEY, 0.45) * seedGainMult);
}

function updatePrestigeUI() {
    const pending = calculatePendingSeeds();
    const perSeedPct = 20
        + (state.skills.soul_resonance || 0) * 4
        + (state.skills.astral_soul_link || 0) * 6
        + (state.pUpgrades.p_seed_power || 0) * 8;
    document.getElementById("prestigeCurrentSeeds").textContent = `${formatNumber(state.seeds)} 魂`;
    document.getElementById("prestigeCurrentBonus").textContent = `永続ボーナス: +${formatNumber(state.seeds * perSeedPct)}%`;
    document.getElementById("prestigePendingSeeds").textContent = `+${formatNumber(pending)} 魂`;

    const btnPrestige = document.getElementById("btnDoPrestige");
    if (pending > 0) {
        btnPrestige.disabled = false;
        document.getElementById("prestigeRequirementText").textContent = `転生すると合計 ${formatNumber(state.seeds + pending)} 魂になります`;
    } else {
        btnPrestige.disabled = true;
        document.getElementById("prestigeRequirementText").textContent = `条件: 所持米資金 ${formatNumber(PRESTIGE_MIN_MONEY)} 円以上`;
    }

    const grid = document.getElementById("prestigeUpgradesGrid");
    grid.innerHTML = "";

    PRESTIGE_UPGRADES.forEach(up => {
        const lv = state.pUpgrades[up.id] || 0;
        const isMax = lv >= up.maxLevel;
        const cost = Math.floor(up.baseCost * Math.pow(up.costMult, lv));
        const canAfford = !isMax && state.seeds >= cost;

        const card = document.createElement("div");
        card.className = "bg-stone-900 border border-emerald-500/30 rounded-2xl p-4 flex flex-col justify-between gap-3";
        card.innerHTML = `
      <div>
        <div class="flex justify-between items-center mb-1">
          <span class="font-bold text-white text-sm sm:text-base">${up.title}</span>
          <span class="text-xs font-bold text-emerald-400">Lv. ${lv} / ${up.maxLevel}</span>
        </div>
        <p class="text-xs text-stone-400 mb-2">${up.desc}</p>
        <div class="text-xs text-amber-300 font-bold">${up.effectText(lv)}</div>
      </div>
      <button type="button" ${canAfford ? "" : "disabled"} class="w-full py-2 px-3 rounded-xl font-black text-xs sm:text-sm bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:pointer-events-none text-stone-950 transition cursor-pointer">
        ${isMax ? "最大強化済み" : `強化する (${formatNumber(cost)} 魂)`}
      </button>
    `;
        card.querySelector("button").addEventListener("click", () => {
            if (state.seeds >= cost && lv < up.maxLevel) {
                state.seeds -= cost;
                state.pUpgrades[up.id] = lv + 1;
                audio.playSE("buy");
                checkAchievements();
                saveGame();
                updateHudUI();
                updatePrestigeUI();
            }
        });
        grid.appendChild(card);
    });
}

// ==========================================
// 8.5 実績一覧UIレンダリング
// ==========================================

function renderAchievementsUI() {
    const unlockedCount = getUnlockedAchievementCount(state);
    document.getElementById("achSummaryCount").textContent = `${unlockedCount} / ${ACHIEVEMENTS.length}`;
    document.getElementById("achSummaryBonus").textContent = `${unlockedCount * 2}`;

    const grid = document.getElementById("achievementsGrid");
    grid.innerHTML = "";

    ACHIEVEMENTS.forEach((ach, idx) => {
        const isUnlocked = !!state.unlockedAchievements[ach.id];
        const card = document.createElement("div");
        card.className = isUnlocked
            ? "bg-gradient-to-br from-stone-900 to-amber-950/35 border border-amber-400/60 rounded-2xl p-3.5 flex items-center gap-3 shadow-md"
            : "bg-stone-900/50 border border-stone-800 rounded-2xl p-3.5 flex items-center gap-3 opacity-60";

        card.innerHTML = `
      <div class="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 ${isUnlocked ? "bg-amber-500/20 border border-amber-400/50" : "bg-stone-800 border border-stone-700 grayscale"}">
        ${ach.icon}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10px] font-bold ${isUnlocked ? "text-amber-400" : "text-stone-500"}">No.${String(idx + 1).padStart(2, "0")}</span>
          <span class="text-[10px] font-black px-1.5 py-0.5 rounded ${isUnlocked ? "bg-emerald-500/20 text-emerald-300" : "bg-stone-800 text-stone-500"}">
            ${isUnlocked ? "達成済" : "未達成"}
          </span>
        </div>
        <div class="font-bold text-sm ${isUnlocked ? "text-white" : "text-stone-400"} truncate mt-0.5">${ach.title}</div>
        <div class="text-[11px] text-stone-400 leading-snug mt-0.5">${ach.desc}</div>
      </div>
    `;
        grid.appendChild(card);
    });
}

// ==========================================
// 9. 設定モーダル制御 & イベント
// ==========================================

const settingsModal = document.getElementById("settingsModal");

function syncSettingsUI() {
    const toggleBgm = document.getElementById("toggleBgm");
    const toggleBgmKnob = document.getElementById("toggleBgmKnob");
    if (settings.bgmEnabled) {
        toggleBgm.className = "w-14 h-7 rounded-full bg-amber-500 p-1 transition flex items-center cursor-pointer";
        toggleBgmKnob.className = "w-5 h-5 rounded-full bg-stone-950 shadow transform translate-x-7 transition";
    } else {
        toggleBgm.className = "w-14 h-7 rounded-full bg-stone-700 p-1 transition flex items-center cursor-pointer";
        toggleBgmKnob.className = "w-5 h-5 rounded-full bg-stone-300 shadow transform translate-x-0 transition";
    }

    const bgmPct = Math.round(settings.bgmVolume * 100);
    document.getElementById("sliderBgmVol").value = bgmPct;
    document.getElementById("labelBgmVol").textContent = `${bgmPct}%`;

    const toggleSe = document.getElementById("toggleSe");
    const toggleSeKnob = document.getElementById("toggleSeKnob");
    if (settings.seEnabled) {
        toggleSe.className = "w-14 h-7 rounded-full bg-amber-500 p-1 transition flex items-center cursor-pointer";
        toggleSeKnob.className = "w-5 h-5 rounded-full bg-stone-950 shadow transform translate-x-7 transition";
    } else {
        toggleSe.className = "w-14 h-7 rounded-full bg-stone-700 p-1 transition flex items-center cursor-pointer";
        toggleSeKnob.className = "w-5 h-5 rounded-full bg-stone-300 shadow transform translate-x-0 transition";
    }

    const sePct = Math.round(settings.seVolume * 100);
    document.getElementById("sliderSeVol").value = sePct;
    document.getElementById("labelSeVol").textContent = `${sePct}%`;

    document.querySelectorAll(".fps-btn").forEach(btn => {
        const fpsVal = Number(btn.dataset.fps);
        if (fpsVal === settings.fpsLimit) {
            btn.className = "fps-btn py-2 px-2 rounded-xl text-xs font-black border border-amber-400 bg-amber-500 text-stone-950 transition cursor-pointer";
        } else {
            btn.className = "fps-btn py-2 px-2 rounded-xl text-xs font-bold border border-stone-700 bg-stone-900 text-stone-300 hover:bg-stone-800 transition cursor-pointer";
        }
    });

    const toggleRM = document.getElementById("toggleReduceMotion");
    const toggleRMKnob = document.getElementById("toggleReduceMotionKnob");
    if (settings.reduceMotion) {
        toggleRM.className = "shrink-0 w-14 h-7 rounded-full bg-emerald-500 p-1 transition flex items-center cursor-pointer";
        toggleRMKnob.className = "w-5 h-5 rounded-full bg-stone-950 shadow transform translate-x-7 transition";
    } else {
        toggleRM.className = "shrink-0 w-14 h-7 rounded-full bg-stone-700 p-1 transition flex items-center cursor-pointer";
        toggleRMKnob.className = "w-5 h-5 rounded-full bg-stone-300 shadow transform translate-x-0 transition";
    }
}

function openSettingsModal() {
    audio.initContext();
    syncSettingsUI();
    setOverlayOpen(settingsModal, true);
}

function closeSettingsModal() {
    setOverlayOpen(settingsModal, false);
    if (isOverlayOpen("hubModal")) {
        renderSkillTreeCanvas();
    }
}

document.getElementById("btnOpenSettingsTop").addEventListener("click", openSettingsModal);
document.getElementById("btnOpenSettingsStart").addEventListener("click", openSettingsModal);
document.getElementById("btnOpenSettingsHub").addEventListener("click", openSettingsModal);
document.getElementById("btnCloseSettingsTop").addEventListener("click", closeSettingsModal);
document.getElementById("btnCloseSettingsBottom").addEventListener("click", closeSettingsModal);

settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) {
        closeSettingsModal();
    }
});

document.getElementById("toggleBgm").addEventListener("click", () => {
    settings.bgmEnabled = !settings.bgmEnabled;
    saveSettings();
    audio.initContext();
    audio.updateVolumes();
    syncSettingsUI();
});

document.getElementById("sliderBgmVol").addEventListener("input", (e) => {
    settings.bgmVolume = Number(e.target.value) / 100;
    saveSettings();
    audio.initContext();
    audio.updateVolumes();
    syncSettingsUI();
});

document.getElementById("toggleSe").addEventListener("click", () => {
    settings.seEnabled = !settings.seEnabled;
    saveSettings();
    audio.initContext();
    audio.updateVolumes();
    syncSettingsUI();
    if (settings.seEnabled) audio.playSE("buy");
});

document.getElementById("sliderSeVol").addEventListener("input", (e) => {
    settings.seVolume = Number(e.target.value) / 100;
    saveSettings();
    audio.initContext();
    audio.updateVolumes();
    syncSettingsUI();
});

document.getElementById("btnTestSound").addEventListener("click", () => {
    audio.initContext();
    audio.playSE("evolve");
});

document.querySelectorAll(".fps-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        settings.fpsLimit = Number(btn.dataset.fps);
        saveSettings();
        syncSettingsUI();
    });
});

document.getElementById("toggleReduceMotion").addEventListener("click", () => {
    settings.reduceMotion = !settings.reduceMotion;
    saveSettings();
    applyMotionSetting();
    syncSettingsUI();
});

// ==========================================
// 10. 画面遷移・カスタムダイアログ制御
// ==========================================

function openHub(initialTab = "skill") {
    audio.initContext();
    runState.mode = "hub";
    setOverlayOpen("startOverlay", false);
    setOverlayOpen("resultModal", false);
    setOverlayOpen("hubModal", true);

    updateHudUI();
    switchHubTab(initialTab);
}

function switchHubTab(tab) {
    const tabSkill = document.getElementById("tabSkillTree");
    const tabPres = document.getElementById("tabPrestige");
    const tabAch = document.getElementById("tabAchievements");

    const panelSkill = document.getElementById("panelSkillTree");
    const panelPres = document.getElementById("panelPrestige");
    const panelAch = document.getElementById("panelAchievements");

    const inactiveCls = "px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold text-stone-300 hover:text-white transition cursor-pointer whitespace-nowrap";

    tabSkill.className = inactiveCls;
    tabPres.className = inactiveCls;
    tabAch.className = inactiveCls;

    panelSkill.classList.add("hidden");
    panelPres.classList.add("hidden");
    panelAch.classList.add("hidden");

    if (tab === "skill") {
        tabSkill.className = "px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold bg-amber-500 text-stone-950 transition cursor-pointer whitespace-nowrap";
        panelSkill.classList.remove("hidden");
        updateTreeStatsUI();
        updateNodeDetailPanel();
        setTimeout(resizeTreeCanvas, 10);
    } else if (tab === "prestige") {
        tabPres.className = "px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold bg-emerald-500 text-stone-950 transition cursor-pointer whitespace-nowrap";
        panelPres.classList.remove("hidden");
        updatePrestigeUI();
    } else {
        tabAch.className = "px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold bg-amber-400 text-stone-950 transition cursor-pointer whitespace-nowrap";
        panelAch.classList.remove("hidden");
        renderAchievementsUI();
    }
}

function showCustomConfirm(title, message, onConfirm) {
    const dialog = document.getElementById("customDialog");
    document.getElementById("dialogTitle").textContent = title;
    document.getElementById("dialogMessage").textContent = message;
    setOverlayOpen(dialog, true);

    const btnCancel = document.getElementById("dialogCancel");
    const btnOk = document.getElementById("dialogConfirm");

    const cleanup = () => {
        setOverlayOpen(dialog, false);
        btnCancel.onclick = null;
        btnOk.onclick = null;
    };

    btnCancel.onclick = cleanup;
    btnOk.onclick = () => {
        cleanup();
        onConfirm();
    };
}

document.getElementById("btnStartRun").addEventListener("click", startNewRun);
document.getElementById("btnGoSkillTreeFromStart").addEventListener("click", () => openHub("skill"));
document.getElementById("btnOpenSkillTree").addEventListener("click", () => {
    if (runState.resultLockRemaining > 0) return;
    openHub("skill");
});
document.getElementById("btnOpenHubTop").addEventListener("click", () => openHub("skill"));
document.getElementById("btnRetryImmediate").addEventListener("click", () => {
    if (runState.resultLockRemaining > 0) return;
    startNewRun();
});
document.getElementById("btnStartNextRun").addEventListener("click", startNewRun);

document.getElementById("tabSkillTree").addEventListener("click", () => switchHubTab("skill"));
document.getElementById("tabPrestige").addEventListener("click", () => switchHubTab("prestige"));
document.getElementById("tabAchievements").addEventListener("click", () => switchHubTab("achievements"));

document.getElementById("btnDoPrestige").addEventListener("click", () => {
    const pending = calculatePendingSeeds();
    if (pending <= 0) return;

    showCustomConfirm(
        "新米の季節（転生）の確認",
        `現在の米資金・通常スキル・稲品種をリセットし、新たに ${formatNumber(pending)} 魂の「稲魂」を獲得します。よろしいですか？`,
        () => {
            state.seeds += pending;
            state.prestigeCount += 1;
            state.money = (state.pUpgrades.p_start_money || 0) * 500;
            SKILL_NODES.forEach(n => state.skills[n.id] = 0);

            audio.playSE("prestige");
            checkAchievements();
            saveGame();
            updateHudUI();
            updatePrestigeUI();
        }
    );
});

function performHardReset() {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem("golden_rice_incremental_v1");
    state = createDefaultState();
    saveGame();

    // 実行中の収穫状態・タイマーも初期値へリセット
    const stats = getCurrentRiceStats();
    runState.timeLeft = getMaxRunTime();
    runState.swingTimer = 0;
    runState.bgHarvestTimer = 0;
    runState.currentHp = stats.maxHp;
    runState.maxHp = stats.maxHp;
    runState.runHarvested = 0;
    runState.runEarned = 0;
    runState.particles.length = 0;
    runState.floatingTexts.length = 0;

    document.getElementById("hudTimer").innerHTML = `${runState.timeLeft.toFixed(1)}<span class="text-[10px] sm:text-xs ml-0.5">秒</span>`;
    document.getElementById("swingProgressBar").style.width = "0%";
    document.getElementById("resHarvestCount").textContent = "0 株";
    document.getElementById("resEarnedMoney").textContent = "+0 円";
    document.getElementById("resRiceTier").textContent = `${stats.name} (グレード ${stats.grade})`;

    // 実績トーストキューもクリア
    toastQueue = [];

    updateHudUI();
    updatePrestigeUI();
    updateNodeDetailPanel();
    renderSkillTreeCanvas();
    renderAchievementsUI();
}

document.getElementById("btnHardReset").addEventListener("click", () => {
    showCustomConfirm(
        "セーブデータの完全初期化",
        "全ての進行状況・稲魂・スキル・実績を完全に消去して最初からやり直します。本当によろしいですか？",
        () => {
            performHardReset();
            switchHubTab("skill");
        }
    );
});

document.getElementById("btnHardResetFromSettings").addEventListener("click", () => {
    showCustomConfirm(
        "セーブデータの完全初期化",
        "全ての進行状況・稲魂・スキル・実績を完全に消去して最初からやり直します。本当によろしいですか？",
        () => {
            performHardReset();
            closeSettingsModal();
        }
    );
});

function generateFavicon() {
    const size = 64;
    const favCanvas = document.createElement("canvas");
    favCanvas.width = size;
    favCanvas.height = size;
    const fCtx = favCanvas.getContext("2d");

    // 背景：和風の濃い焦げ茶〜夕焼けグラデーションの角丸アイコン
    const bgGrad = fCtx.createLinearGradient(0, 0, 0, size);
    bgGrad.addColorStop(0, "#451a03");
    bgGrad.addColorStop(1, "#1c1917");
    fCtx.fillStyle = bgGrad;
    roundRect(fCtx, 2, 2, size - 4, size - 4, 14);
    fCtx.fill();

    // 金色の外枠
    fCtx.strokeStyle = "#f59e0b";
    fCtx.lineWidth = 3;
    fCtx.stroke();

    // 背後の満月（太陽）の光
    fCtx.fillStyle = "rgba(253, 224, 71, 0.25)";
    fCtx.beginPath();
    fCtx.arc(32, 30, 18, 0, Math.PI * 2);
    fCtx.fill();

    // 稲の茎（緑〜黄金）
    fCtx.strokeStyle = "#84cc16";
    fCtx.lineWidth = 3.5;
    fCtx.lineCap = "round";
    fCtx.beginPath();
    fCtx.moveTo(22, 54);
    fCtx.quadraticCurveTo(20, 32, 28, 16);
    fCtx.stroke();

    // 垂れ下がる黄金の穂軸
    fCtx.strokeStyle = "#fbbf24";
    fCtx.lineWidth = 3.5;
    fCtx.beginPath();
    fCtx.moveTo(28, 16);
    fCtx.quadraticCurveTo(42, 16, 48, 36);
    fCtx.stroke();

    // 黄金の籾粒（もみつぶ）
    const grains = [
        { x: 31, y: 15, r: -0.2 },
        { x: 37, y: 17, r: 0.2 },
        { x: 42, y: 21, r: 0.5 },
        { x: 46, y: 27, r: 0.8 },
        { x: 48, y: 34, r: 1.1 },
        { x: 34, y: 22, r: 0.4 },
        { x: 39, y: 27, r: 0.7 },
        { x: 42, y: 33, r: 1.0 }
    ];
    grains.forEach((g, idx) => {
        fCtx.save();
        fCtx.translate(g.x, g.y);
        fCtx.rotate(g.r);
        fCtx.fillStyle = idx % 2 === 0 ? "#fef08a" : "#f59e0b";
        fCtx.beginPath();
        fCtx.ellipse(0, 0, 5.2, 2.7, 0, 0, Math.PI * 2);
        fCtx.fill();
        fCtx.restore();
    });

    // <link rel="icon"> を動的に生成・更新
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
    }
    link.type = "image/png";
    link.href = favCanvas.toDataURL("image/png");
}

// ==========================================
// 11. アプリケーション起動
// ==========================================
window.onload = function () {
    infoMsg();
    generateFavicon();
    syncSettingsUI();
    checkAchievements();
    updateHudUI();
    renderStartScreenCanvas(0);
    requestAnimationFrame(mainLoop);
};