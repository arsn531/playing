// =========================================================================
// 1. 定数・マスターデータ定義
// =========================================================================
const SAVE_KEY = 'abyssal_clicker_save_v1';
const MAX_INVENTORY = 40;

// SVGアイコン
const svgIcon = {
    title: '<svg class="w-5 h-5" viewBox="2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M14.5 6.5 18 3h3v3l-3.5 3.5"/><path d="M5 14l4 4"/><path d="M7 17l-3 3"/><path d="M3 19l2 2"/></svg>',
    gold: '<svg class="w-3.5 h-3.5 text-amber-400 shrink-0" viewBox="2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.2"/><path d="M12 7v10M9.5 9.5c0-1.1 1.1-2 2.5-2s2.5.9 2.5 2-1.1 2-2.5 2-2.5.9-2.5 2 1.1 2 2.5 2 2.5-.9 2.5-2"/></svg>',
    hp: '<svg class="w-3.5 h-3.5 text-emerald-400 shrink-0" viewBox="1.5 1.5 21 21" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    lock: '<svg class="w-3.5 h-3.5 shrink-0" viewBox="1.5 1.5 21 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1"/></svg>',
    unlock: '<svg class="w-3.5 h-3.5 shrink-0" viewBox="1.5 1.5 21 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/><circle cx="12" cy="16" r="1"/></svg>',
    sword: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>',
    greatsword: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="1 1 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.5 3.5V16h-5V5.5L12 2z"/><path d="M7 16h10"/><path d="M12 16v6"/><path d="M10 22h4"/></svg>',
    staff: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="2.5 3.5 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l11-11"/><path d="M14 5l1.5 3.5L19 10l-3.5 1.5L14 15l-1.5-3.5L9 10l3.5-1.5L14 5z" fill="currentColor" fill-opacity="0.2"/></svg>',
    axe: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v18"/><path d="M9 6h-2v5h2"/><path d="M9 6c3 0 6-1 8-2 2 3 2 7 0 10-2-1-5-2-8-2z" fill="currentColor" fill-opacity="0.2"/></svg>',
    bow: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4c8 0 10 4 10 8s-2 8-10 8"/><path d="M6 4v16" stroke-width="1.2"/><path d="M3 12h18"/><path d="M18 9l3 3-3 3"/></svg>',
    spear: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="2.5 1.5 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L17 7"/><polygon points="21 3 15 6 18 9 21 3"/></svg>',
    grimoire: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="1 1 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M12 7v6M9 10h6"/></svg>',
    head: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="3.5 4.5 17 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13a7 7 0 0 1 14 0v5a2 2 0 0 1-2 2h-3l-2-3-2 3H7a2 2 0 0 1-2-2v-5z"/><path d="M9 13h6"/></svg>',
    body: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="1 1 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    legs: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="2.5 1.5 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h6l1 10 5 3v4H6v-4l1-13z"/><path d="M6 16h13"/></svg>',
    acc: '<svg class="w-3.5 h-3.5 shrink-0 inline-block" viewBox="1.5 0.5 21 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="6"/><path d="M9 5l3-3 3 3-3 3-3-3z"/></svg>',
    settings: '<svg class="w-3.5 h-3.5 shrink-0" viewBox="1 1 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    save: '<svg class="w-3.5 h-3.5 shrink-0" viewBox="2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
};

// レア度定義（最低値・最大値の倍率、カラー、基本重み）
const RARITIES = [
    { id: 'common', name: 'コモン', color: '#d4d4d8', bg: 'bg-zinc-900/90', border: 'border-zinc-700', minMul: 0.8, maxMul: 1.15, sellMul: 1.0, textClass: 'text-zinc-300' },
    { id: 'uncommon', name: 'アンコモン', color: '#4ade80', bg: 'bg-emerald-950/50', border: 'border-emerald-700', minMul: 1.15, maxMul: 1.55, sellMul: 2.2, textClass: 'text-emerald-400' },
    { id: 'rare', name: 'レア', color: '#60a5fa', bg: 'bg-sky-950/50', border: 'border-sky-600', minMul: 1.6, maxMul: 2.2, sellMul: 5.0, textClass: 'text-sky-400' },
    { id: 'epic', name: 'エピック', color: '#c084fc', bg: 'bg-purple-950/50', border: 'border-purple-500', minMul: 2.3, maxMul: 3.1, sellMul: 12, textClass: 'text-purple-400' },
    { id: 'legendary', name: 'レジェンダリー', color: '#fbbf24', bg: 'bg-amber-950/50', border: 'border-amber-500', minMul: 3.3, maxMul: 4.5, sellMul: 30, textClass: 'text-amber-400' },
    { id: 'mythic', name: 'ミシック', color: '#f87171', bg: 'bg-rose-950/60', border: 'border-rose-500 rarity-mythic', minMul: 4.8, maxMul: 6.5, sellMul: 80, textClass: 'text-mythic' }
];

// 装備スロット定義（全8枠）
const SLOTS = [
    { id: 'mainWeapon', name: 'メイン武器', short: 'メイン武器', isWeapon: true },
    { id: 'subWeapon', name: 'サブ武器', short: 'サブ武器', isWeapon: true },
    { id: 'head', name: '頭防具', short: '頭', isWeapon: false },
    { id: 'body', name: '胴防具', short: '胴', isWeapon: false },
    { id: 'legs', name: '脚防具', short: '脚', isWeapon: false },
    { id: 'acc1', name: 'アクセ1', short: 'アクセ1', isWeapon: false },
    { id: 'acc2', name: 'アクセ2', short: 'アクセ2', isWeapon: false },
    { id: 'acc3', name: 'アクセ3', short: 'アクセ3', isWeapon: false }
];

// 武器種（全7種）: 各ステータスへの最低値保証係数
const WEAPON_TYPES = [
    { id: 'sword', name: '剣', icon: svgIcon.sword, minStats: { atk: 1.0, aspd: 0.12, def: 0, hp: 0, regen: 0 } },
    { id: 'greatsword', name: '大剣', icon: svgIcon.greatsword, minStats: { atk: 1.65, aspd: 0, def: 0, hp: 1.5, regen: 0 } },
    { id: 'staff', name: '杖', icon: svgIcon.staff, minStats: { atk: 1.1, aspd: 0, def: 0, hp: 0, regen: 0.35 } },
    { id: 'axe', name: '斧', icon: svgIcon.axe, minStats: { atk: 1.45, aspd: 0, def: 0.35, hp: 0, regen: 0 } },
    { id: 'bow', name: '弓', icon: svgIcon.bow, minStats: { atk: 0.8, aspd: 0.28, def: 0, hp: 0, regen: 0 } },
    { id: 'spear', name: '槍', icon: svgIcon.spear, minStats: { atk: 1.05, aspd: 0.10, def: 0.3, hp: 0, regen: 0 } },
    { id: 'grimoire', name: '魔導書', icon: svgIcon.grimoire, minStats: { atk: 0.7, aspd: 0, def: 0, hp: 2.2, regen: 0.55 } }
];

// 防具・アクセサリの名前・アイコン
const ARMOR_NAMES = {
    head: ['革の兜', '鉄のヘルム', '騎士のサレット', '賢者のサークレット', '深淵の王冠'],
    body: ['旅人の外套', '鎖帷子', '鋼鉄の鎧', '魔導ローブ', '竜鱗の胸当て'],
    legs: ['革のレギンス', '鉄のグリーブ', '疾風のブーツ', '聖騎士の脚甲', '星詠みの靴'],
    acc: ['銅の指輪', '銀の首飾り', '守護の護符', '紅玉のブローチ', '魂の宝石']
};

// 階層テーマ（背景色・装飾）
const BIOMES = [
    { name: '静寂の草原', skyTop: '#0f2027', skyBot: '#203a43', ground: '#1a2e22', accent: '#4ade80', enemyHue: 120 },
    { name: '幽暗の洞窟', skyTop: '#141418', skyBot: '#27272a', ground: '#18181b', accent: '#94a3b8', enemyHue: 220 },
    { name: '忘却の古城', skyTop: '#1e1b2e', skyBot: '#312e81', ground: '#1f1d2b', accent: '#a78bfa', enemyHue: 270 },
    { name: '灼熱の溶岩', skyTop: '#2b0d0d', skyBot: '#7c2d12', ground: '#2a120a', accent: '#fb923c', enemyHue: 15 },
    { name: '深淵の回廊', skyTop: '#09090b', skyBot: '#3b0764', ground: '#110a1c', accent: '#e879f9', enemyHue: 300 },
    { name: '天空の神殿', skyTop: '#0c4a6e', skyBot: '#1e3a8a', ground: '#1e293b', accent: '#38bdf8', enemyHue: 195 }
];

// =========================================================================
// 2. ゲーム状態管理
// =========================================================================
function createInitialState() {
    return {
        floor: 1,
        stage: 1,
        maxFloorReached: 1,
        maxStageReached: 1,
        clearedStages: {},
        endlessUnlocked: false,
        stageLocked: false,

        gold: 0,
        level: 1,
        exp: 0,
        expToNext: 50,

        // ゴールド強化レベル
        upgrades: {
            atk: 0,
            aspd: 0,
            def: 0,
            hp: 0,
            regen: 0
        },

        // 装備スロット (8枠)
        equipped: {
            mainWeapon: null,
            subWeapon: null,
            head: null,
            body: null,
            legs: null,
            acc1: null,
            acc2: null,
            acc3: null
        },
        inventory: [],

        // 自動売却設定（レア度ID -> trueで常に売却）
        autoSell: {
            common: false,
            uncommon: false,
            rare: false,
            epic: false,
            legendary: false,
            mythic: false
        },

        // UI設定（保存対象）
        settings: {
            showLog: true,
            invSort: 'obtained',
            invSortAsc: false,
            playerName: 'プレイヤー',
            screenShake: true,
            fps: 60,
            liteMode: false,
            panelOpen: true
        },

        // 統計
        stats: {
            kills: 0,
            bossKills: 0,
            clicks: 0,
            drops: 0
        }
    };
}

let state = createInitialState();
let invFilter = 'all';      // 'all' | 'weapon' | 'head' | 'body' | 'legs' | 'acc'
let invSort = 'obtained';   // 'obtained' | 'rarity'
let invSortAsc = false;     // false: 降順, true: 昇順

// 戦闘用ランタイム状態
let runtime = {
    started: false,
    paused: false,
    lastRenderTime: 0,
    playerHp: 100,
    playerMaxHp: 100,
    attackTimer: 0,
    enemyAttackTimer: 0,
    bossTimer: 30,
    enemy: null,
    shakeTime: 0,
    shakeMag: 0,
    hitstop: 0,
    playerAttackAnim: 0,
    enemyHitAnim: 0,
    floatingTexts: [],
    particles: [],
    slashEffects: [],
    dropEffects: [],
    lastTime: performance.now(),
    regenAccum: 0
};

// ステータス計算結果キャッシュ
let computed = {
    atk: 10,
    aspd: 1.0,
    def: 2,
    hp: 100,
    regen: 1.0
};
let selectedStatKey = null;

// ステータス詳細内訳キャッシュ
let statBreakdown = {
    atk: { base: 10, level: 0, upgrade: 0, equip: 0, total: 10 },
    aspd: { base: 1.0, level: 0, upgrade: 0, equip: 0, total: 1.0 },
    def: { base: 2, level: 0, upgrade: 0, equip: 0, total: 2 },
    hp: { base: 100, level: 0, upgrade: 0, equip: 0, total: 100 },
    regen: { base: 1.0, level: 0, upgrade: 0, equip: 0, total: 1.0 }
};

// =========================================================================
// 3. ユーティリティ & モーダル
// =========================================================================
function formatNum(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
    return Math.floor(n).toLocaleString();
}

function addLog(msg, colorClass = 'text-zinc-300') {
    const logEl = document.getElementById('ui-log');
    const div = document.createElement('div');
    div.className = `log-entry ${colorClass}`;
    div.textContent = msg;
    logEl.prepend(div);
    while (logEl.children.length > 20) {
        logEl.removeChild(logEl.lastChild);
    }
}

function showModal(title, message, buttons = [{ text: 'OK', className: 'bg-amber-700 hover:bg-amber-600 text-white' }], stackButtons = false, isHtml = false) {
    const overlay = document.getElementById('modal-overlay');
    document.getElementById('modal-title').textContent = title;
    const msgEl = document.getElementById('modal-message');
    if (isHtml) {
        msgEl.innerHTML = message;
    } else {
        msgEl.textContent = message;
    }
    const btnContainer = document.getElementById('modal-buttons');
    btnContainer.innerHTML = '';
    btnContainer.className = stackButtons
        ? 'flex flex-col gap-2'
        : 'flex justify-end gap-2';

    buttons.forEach(b => {
        const btn = document.createElement('button');
        if (b.html) {
            btn.innerHTML = b.html;
        } else {
            btn.textContent = b.text;
        }
        btn.className = `px-4 py-2 rounded-lg text-xs font-bold transition ${b.className || 'bg-zinc-700 hover:bg-zinc-600 text-white'}`;
        btn.onclick = () => {
            overlay.classList.add('hidden');
            if (b.onClick) b.onClick();
        };
        btnContainer.appendChild(btn);
    });

    overlay.classList.remove('hidden');
}

// =========================================================================
// 4. ステータス計算 & 強化
// =========================================================================
function getUpgradeCost(key) {
    const lv = state.upgrades[key];
    const base = { atk: 20, aspd: 45, def: 25, hp: 20, regen: 35 }[key];
    return Math.floor(base * Math.pow(1.42, lv));
}

function recalcStats() {
    const lv = state.level;
    const base = { atk: 10, aspd: 1.0, def: 2, hp: 100, regen: 1.0 };
    const levelBonus = {
        atk: (lv - 1) * 3,
        aspd: 0,
        def: (lv - 1) * 1,
        hp: (lv - 1) * 20,
        regen: Number(((lv - 1) * 0.3).toFixed(1))
    };
    const upgradeBonus = {
        atk: state.upgrades.atk * 4,
        aspd: Number((state.upgrades.aspd * 0.08).toFixed(2)),
        def: state.upgrades.def * 2,
        hp: state.upgrades.hp * 28,
        regen: Number((state.upgrades.regen * 1.2).toFixed(1))
    };
    const equipBonus = { atk: 0, aspd: 0, def: 0, hp: 0, regen: 0 };

    for (const slot of SLOTS) {
        const item = state.equipped[slot.id];
        if (!item) continue;
        equipBonus.atk += item.stats.atk || 0;
        equipBonus.aspd += item.stats.aspd || 0;
        equipBonus.def += item.stats.def || 0;
        equipBonus.hp += item.stats.hp || 0;
        equipBonus.regen += item.stats.regen || 0;
    }
    equipBonus.aspd = Number(equipBonus.aspd.toFixed(2));
    equipBonus.regen = Number(equipBonus.regen.toFixed(1));

    const atk = base.atk + levelBonus.atk + upgradeBonus.atk + equipBonus.atk;
    const aspd = base.aspd + levelBonus.aspd + upgradeBonus.aspd + equipBonus.aspd;
    const def = base.def + levelBonus.def + upgradeBonus.def + equipBonus.def;
    const hp = base.hp + levelBonus.hp + upgradeBonus.hp + equipBonus.hp;
    const regen = base.regen + levelBonus.regen + upgradeBonus.regen + equipBonus.regen;

    computed = {
        atk: Math.max(1, Math.round(atk)),
        aspd: Math.min(8.0, Math.max(0.5, Number(aspd.toFixed(2)))),
        def: Math.max(0, Math.round(def)),
        hp: Math.max(10, Math.round(hp)),
        regen: Math.max(0, Number(regen.toFixed(1)))
    };

    statBreakdown = {
        atk: { base: base.atk, level: levelBonus.atk, upgrade: upgradeBonus.atk, equip: equipBonus.atk, total: computed.atk },
        aspd: { base: base.aspd, level: levelBonus.aspd, upgrade: upgradeBonus.aspd, equip: equipBonus.aspd, total: computed.aspd },
        def: { base: base.def, level: levelBonus.def, upgrade: upgradeBonus.def, equip: equipBonus.def, total: computed.def },
        hp: { base: base.hp, level: levelBonus.hp, upgrade: upgradeBonus.hp, equip: equipBonus.hp, total: computed.hp },
        regen: { base: base.regen, level: levelBonus.regen, upgrade: upgradeBonus.regen, equip: equipBonus.regen, total: computed.regen }
    };

    runtime.playerMaxHp = computed.hp;
    if (runtime.playerHp > runtime.playerMaxHp) runtime.playerHp = runtime.playerMaxHp;

    updateStatusUI();
}

function showStatBreakdown(key) {
    const panel = document.getElementById('stat-detail-panel');
    if (!panel) return;

    if (!key) {
        selectedStatKey = null;
        panel.classList.add('hidden');
        panel.innerHTML = '';
        document.querySelectorAll('.stat-detail-btn').forEach(b => b.classList.remove('ring-1', 'ring-amber-400'));
        return;
    }

    const meta = {
        atk: { label: '攻撃力 (ATK)', color: 'text-rose-400', digits: 0 },
        aspd: { label: '攻撃速度 (ASPD)', color: 'text-sky-400', digits: 2, capNote: '（上限: 8.00）' },
        def: { label: '防御力 (DEF)', color: 'text-amber-400', digits: 0 },
        hp: { label: '最大体力 (HP)', color: 'text-emerald-400', digits: 0 },
        regen: { label: '秒間回復 (REGEN)', color: 'text-teal-300', digits: 1, unit: '/秒' }
    }[key];
    const d = statBreakdown[key];
    if (!meta || !d) return;

    selectedStatKey = key;
    const fmt = (v) => meta.digits > 0 ? v.toFixed(meta.digits) : formatNum(v);
    const unit = meta.unit || '';

    panel.innerHTML = `
      <div class="flex items-center justify-between border-b border-zinc-800 pb-1 mb-0.5">
        <span class="font-bold ${meta.color}">${meta.label} の内訳</span>
        <button type="button" id="btn-close-stat-detail" class="text-zinc-400 hover:text-zinc-100 px-1">✕</button>
      </div>
      <div class="flex justify-between text-zinc-300"><span>基礎値</span><span class="tabular-nums">${fmt(d.base)}${unit}</span></div>
      <div class="flex justify-between text-zinc-300"><span>レベル補正 (Lv.${state.level})</span><span class="tabular-nums">+${fmt(d.level)}${unit}</span></div>
      <div class="flex justify-between text-zinc-300"><span>ゴールド強化 (Lv.${state.upgrades[key]})</span><span class="tabular-nums">+${fmt(d.upgrade)}${unit}</span></div>
      <div class="flex justify-between text-zinc-300"><span>装備補正</span><span class="tabular-nums">+${fmt(d.equip)}${unit}</span></div>
      <div class="flex justify-between font-bold text-zinc-100 border-t border-zinc-800 pt-1 mt-0.5">
        <span>合計${meta.capNote || ''}</span>
        <span class="tabular-nums ${meta.color}">${fmt(d.total)}${unit}</span>
      </div>
    `;
    panel.classList.remove('hidden');

    document.querySelectorAll('.stat-detail-btn').forEach(b => {
        b.classList.toggle('ring-1', b.dataset.stat === key);
        b.classList.toggle('ring-amber-400', b.dataset.stat === key);
    });

    const closeBtn = document.getElementById('btn-close-stat-detail');
    if (closeBtn) closeBtn.onclick = () => showStatBreakdown(null);
}

// =========================================================================
// 5. アイテム生成システム（レア度 & 武器種ごとの最低値保証）
// =========================================================================
function rollRarity(floor, isBoss) {
    // 階層が上がるほど高レアの確率上昇
    const f = Math.min(floor, 150);
    const weights = [
        Math.max(10, 100 - f * 0.9),        // Common
        35 + f * 0.3,                       // Uncommon
        12 + f * 0.45 + (isBoss ? 15 : 0),  // Rare
        2 + f * 0.28 + (isBoss ? 12 : 0),   // Epic
        0.2 + f * 0.12 + (isBoss ? 6 : 0),  // Legendary
        f >= 10 ? 0.05 + f * 0.04 + (isBoss ? 2.5 : 0) : 0 // Mythic
    ];

    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r <= 0) return i;
    }
    return 0;
}

function generateItem(floor, isBoss = false) {
    const rarityIdx = rollRarity(floor, isBoss);
    const rarity = RARITIES[rarityIdx];

    // 武器か防具・アクセか
    const slotRoll = Math.random();
    let category, slotType, weaponType = null, name = '', icon = '';

    if (slotRoll < 0.42) {
        category = 'weapon';
        slotType = 'weapon';
        weaponType = WEAPON_TYPES[Math.floor(Math.random() * WEAPON_TYPES.length)];
        name = `${weaponType.name}`;
        icon = weaponType.icon;
    } else if (slotRoll < 0.56) {
        category = 'head'; slotType = 'head'; icon = svgIcon.head;
        const list = ARMOR_NAMES.head;
        name = list[Math.min(list.length - 1, Math.floor(floor / 20))];
    } else if (slotRoll < 0.70) {
        category = 'body'; slotType = 'body'; icon = svgIcon.body;
        const list = ARMOR_NAMES.body;
        name = list[Math.min(list.length - 1, Math.floor(floor / 20))];
    } else if (slotRoll < 0.84) {
        category = 'legs'; slotType = 'legs'; icon = svgIcon.legs;
        const list = ARMOR_NAMES.legs;
        name = list[Math.min(list.length - 1, Math.floor(floor / 20))];
    } else {
        category = 'acc'; slotType = 'acc'; icon = svgIcon.acc;
        const list = ARMOR_NAMES.acc;
        name = list[Math.min(list.length - 1, Math.floor(floor / 20))];
    }

    // 基礎スケール（階層に応じて指数的に成長）
    const power = 1 + (floor - 1) * 0.42 + Math.pow(floor, 1.32) * 0.12;
    const randRange = (min, max) => min + Math.random() * (max - min);

    const stats = { atk: 0, aspd: 0, def: 0, hp: 0, regen: 0 };

    if (category === 'weapon') {
        const w = weaponType.minStats;
        const baseAtk = 6 * power;
        const baseHp = 18 * power;
        const baseDef = 2 * power;
        const baseRegen = 0.8 * power;

        // 武器種とレア度に応じた最低値保証 + ランダム値
        if (w.atk > 0) stats.atk = Math.max(1, Math.round(baseAtk * w.atk * randRange(rarity.minMul, rarity.maxMul)));
        if (w.aspd > 0) stats.aspd = Number((w.aspd * (0.8 + rarityIdx * 0.18) * randRange(0.9, 1.3)).toFixed(2));
        if (w.def > 0) stats.def = Math.max(1, Math.round(baseDef * w.def * randRange(rarity.minMul, rarity.maxMul)));
        if (w.hp > 0) stats.hp = Math.max(5, Math.round(baseHp * w.hp * randRange(rarity.minMul, rarity.maxMul)));
        if (w.regen > 0) stats.regen = Number((baseRegen * w.regen * randRange(rarity.minMul, rarity.maxMul)).toFixed(1));
    } else {
        // 防具・アクセサリの最低値保証
        if (category === 'head') {
            stats.def = Math.max(1, Math.round(2.5 * power * randRange(rarity.minMul, rarity.maxMul)));
            stats.hp = Math.max(5, Math.round(18 * power * randRange(rarity.minMul, rarity.maxMul)));
        } else if (category === 'body') {
            stats.def = Math.max(1, Math.round(4.0 * power * randRange(rarity.minMul, rarity.maxMul)));
            stats.hp = Math.max(10, Math.round(35 * power * randRange(rarity.minMul, rarity.maxMul)));
        } else if (category === 'legs') {
            stats.def = Math.max(1, Math.round(2.2 * power * randRange(rarity.minMul, rarity.maxMul)));
            stats.aspd = Number((0.05 + rarityIdx * 0.03 + Math.random() * 0.05).toFixed(2));
        } else if (category === 'acc') {
            stats.atk = Math.max(1, Math.round(3.0 * power * randRange(rarity.minMul, rarity.maxMul)));
            stats.regen = Number((0.6 * power * randRange(rarity.minMul, rarity.maxMul)).toFixed(1));
        }
    }

    // 高レアは追加ボーナスオプションを1つ付与
    if (rarityIdx >= 2 && Math.random() < 0.75) {
        const bonusKeys = ['atk', 'def', 'hp', 'regen'];
        const bKey = bonusKeys[Math.floor(Math.random() * bonusKeys.length)];
        if (bKey === 'atk') stats.atk += Math.round(2 * power * rarity.minMul);
        if (bKey === 'def') stats.def += Math.round(1.5 * power * rarity.minMul);
        if (bKey === 'hp') stats.hp += Math.round(15 * power * rarity.minMul);
        if (bKey === 'regen') stats.regen = Number((stats.regen + 0.5 * power * rarity.minMul).toFixed(1));
    }

    const sellValue = Math.max(5, Math.round((10 + floor * 6) * rarity.sellMul));

    return {
        id: 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        name: `+${floor} ${name}`,
        rarityIdx,
        rarityId: rarity.id,
        category,
        slotType,
        weaponTypeId: weaponType ? weaponType.id : null,
        icon,
        floor,
        stats,
        sellValue,
        obtainedAt: Date.now() + Math.random()
    };
}

// 指定スロットに装備を適用する内部関数
function applyEquipToSlot(itemId, targetSlot) {
    const idx = state.inventory.findIndex(i => i.id === itemId);
    if (idx === -1) return;
    const item = state.inventory[idx];

    const prev = state.equipped[targetSlot];
    state.equipped[targetSlot] = item;
    state.inventory.splice(idx, 1);
    if (prev) state.inventory.unshift(prev);

    recalcStats();
    renderEquippedSlot(targetSlot);
    renderInventoryUI();
    saveGame();
}

// 装備する（武器・アクセは装備枠を選択）
function equipItem(itemId) {
    const item = state.inventory.find(i => i.id === itemId);
    if (!item) return;

    if (item.slotType === 'weapon' || item.slotType === 'acc') {
        const candidates = item.slotType === 'weapon'
            ? [{ id: 'mainWeapon', label: 'メイン武器' }, { id: 'subWeapon', label: 'サブ武器' }]
            : [{ id: 'acc1', label: 'アクセ1' }, { id: 'acc2', label: 'アクセ2' }, { id: 'acc3', label: 'アクセ3' }];
        
        const keys = [
            { k: 'atk', label: '攻' },
            { k: 'aspd', label: '速' },
            { k: 'def', label: '防' },
            { k: 'hp', label: 'HP' },
            { k: 'regen', label: '回' }
        ];

        const buttons = candidates.map(c => {
            const eq = state.equipped[c.id];
            const eqText = eq ? eq.name : '空き';
            const diffParts = [];
            for (const { k, label } of keys) {
                const curVal = eq ? (eq.stats[k] || 0) : 0;
                const newVal = item.stats[k] || 0;
                const d = newVal - curVal;
                if (Math.abs(d) > 0.01) {
                    const valStr = (k === 'aspd' || k === 'regen') ? Math.abs(d).toFixed(k === 'aspd' ? 2 : 1) : formatNum(Math.round(Math.abs(d)));
                    const colorClass = d > 0 ? 'text-emerald-400' : 'text-rose-400';
                    diffParts.push(`<span class="${colorClass}">${label}${d > 0 ? '+' : '-'}${valStr}</span>`);
                }
            }
            const diffHtml = diffParts.length > 0
                ? `<div class="flex flex-wrap gap-x-2 gap-y-0.5 mt-1 text-[11px] font-bold">${diffParts.join('')}</div>`
                : `<div class="mt-1 text-[11px] text-zinc-400">変化なし</div>`;

            return {
                html: `
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-bold text-amber-200">${c.label}</span>
                        <span class="text-[11px] text-zinc-300 truncate">${eqText}</span>
                    </div>
                    ${diffHtml}
                `,
                className: 'bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500 text-white w-full text-left',
                onClick: () => applyEquipToSlot(itemId, c.id)
            };
        });
        buttons.push({
            text: 'キャンセル',
            className: 'bg-zinc-700 hover:bg-zinc-600 text-white self-end mt-1'
        });

        showModal(
            '装備枠を選択',
            `「${item.name}」をどの枠に装備しますか？`,
            buttons,
            true
        );
        return;
    }

    applyEquipToSlot(itemId, item.slotType);
}

function unequipSlot(slotId) {
    const item = state.equipped[slotId];
    if (!item) return;
    if (state.inventory.length >= MAX_INVENTORY) {
        addLog('所持品がいっぱいです！不要な装備を売却してください。', 'text-red-400');
        return;
    }
    state.equipped[slotId] = null;
    state.inventory.unshift(item);
    recalcStats();
    renderEquippedSlot(slotId);
    renderInventoryUI();
    saveGame();
}

function sellItem(itemId) {
    const idx = state.inventory.findIndex(i => i.id === itemId);
    if (idx === -1) return;
    const item = state.inventory[idx];
    state.gold += item.sellValue;
    state.inventory.splice(idx, 1);
    updateHeaderUI();
    renderInventoryUI();
    saveGame();
}

function bulkSell(maxRarityIdx) {
    let count = 0;
    let earned = 0;
    state.inventory = state.inventory.filter(item => {
        if (item.rarityIdx <= maxRarityIdx) {
            count++;
            earned += item.sellValue;
            return false;
        }
        return true;
    });
    if (count > 0) {
        state.gold += earned;
        addLog(`${count}個の装備を一括売却し、${formatNum(earned)}Gを獲得！`, 'text-amber-300');
        updateHeaderUI();
        renderInventoryUI();
        saveGame();
    } else {
        addLog('対象の装備はありませんでした。', 'text-zinc-500');
    }
}

// =========================================================================
// 6. 敵生成 & 戦闘ロジック
// =========================================================================
function getCurrentBiome() {
    const idx = Math.floor((state.floor - 1) / 10) % BIOMES.length;
    return BIOMES[idx];
}

// 指定ステージがクリア済みか判定（1回でも撃破していればtrue）
function isStageCleared(floor, stage) {
    if (state.clearedStages && state.clearedStages[`${floor}-${stage}`]) return true;
    if (floor < state.maxFloorReached) return true;
    if (floor === state.maxFloorReached && stage < (state.maxStageReached || 1)) return true;
    return false;
}

function spawnEnemy() {
    const isBoss = state.stage === 5;
    const f = state.floor;
    const s = state.stage;
    const power = Math.pow(f, 1.48) * (1 + (s - 1) * 0.14);

    const normalDefs = [
        { name: 'スライム', kind: 'slime' },
        { name: 'ゴブリン', kind: 'goblin' },
        { name: '骸骨兵', kind: 'skeleton' },
        { name: 'ダークウルフ', kind: 'wolf' },
        { name: 'ガーゴイル', kind: 'gargoyle' },
        { name: '魔界騎士', kind: 'knight' },
        { name: '深淵の使徒', kind: 'apostle' }
    ];
    const bossDefs = [
        { name: '巨骸王', kind: 'king' },
        { name: '炎獄の竜', kind: 'dragon' },
        { name: '虚無の魔神', kind: 'demon' },
        { name: '終焉の審判者', kind: 'judge' }
    ];
    const def = isBoss ? bossDefs[f % bossDefs.length] : normalDefs[(f + s) % normalDefs.length];
    const name = isBoss
        ? `【BOSS】${def.name} Lv.${f}`
        : `${def.name} Lv.${f}`;

    const maxHp = Math.round((isBoss ? 190 : 38) * power);
    const atk = Math.round((isBoss ? 11 : 4.5) * Math.pow(f, 1.25));
    const gold = Math.round((isBoss ? 48 : 11) * Math.pow(f, 1.25));
    const exp = Math.round((isBoss ? 55 : 14) * Math.pow(f, 1.18));

    runtime.enemy = {
        name,
        kind: def.kind,
        isBoss,
        maxHp,
        hp: maxHp,
        atk,
        gold,
        exp,
        attackInterval: isBoss ? 1.5 : 1.9,
        shape: (f + s) % 3 // 0: 丸, 1: ひし形, 2: 角型
    };
    runtime.bossTimer = 30;
    runtime.enemyAttackTimer = 0.8;

    updateStageUI();
}

function playerAttack(isClick = false) {
    if (!runtime.enemy) return;

    const isCrit = Math.random() < (isClick ? 0.22 : 0.12);
    const clickMul = isClick ? 1.25 : 1.0;
    const dmg = Math.max(1, Math.round(computed.atk * clickMul * (isCrit ? 1.85 : 1.0) * (0.9 + Math.random() * 0.2)));

    runtime.enemy.hp -= dmg;
    runtime.playerAttackAnim = 1.0;
    runtime.enemyHitAnim = 1.0;
    if (state.settings && state.settings.screenShake !== false) {
        runtime.shakeTime = isCrit ? 0.16 : 0.08;
        runtime.shakeMag = isCrit ? 7 : 3;
    }
    if (isCrit) runtime.hitstop = 0.03;

    if (isClick) {
        state.stats.clicks++;
    }

    const isLite = !!(state.settings && state.settings.liteMode);

    // ダメージポップアップ
    if (!isLite) {
        const ex = canvas.width * 0.72 + (Math.random() - 0.5) * 40;
        const ey = canvas.height * 0.58 + (Math.random() - 0.5) * 30;
        runtime.floatingTexts.push({
            text: isCrit ? `${formatNum(dmg)}!` : formatNum(dmg),
            x: ex,
            y: ey,
            vy: isCrit ? -90 : -65,
            life: 0.75,
            maxLife: 0.75,
            color: isCrit ? '#fbbf24' : '#ffffff',
            size: isCrit ? 26 : 18
        });
    }

    // 斬撃エフェクト
    if (!isLite) {
        runtime.slashEffects.push({
            x: canvas.width * 0.72,
            y: canvas.height * 0.68,
            angle: (Math.random() - 0.5) * 1.4,
            life: 0.18,
            maxLife: 0.18,
            color: isCrit ? '#fbbf24' : '#38bdf8'
        });
    }

    // パーティクル
    if (!isLite) {
        for (let i = 0; i < (isCrit ? 10 : 5); i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 80 + Math.random() * 140;
            runtime.particles.push({
                x: canvas.width * 0.72,
                y: canvas.height * 0.68,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0.35 + Math.random() * 0.25,
                maxLife: 0.6,
                color: isCrit ? '#fbbf24' : '#e4e4e7',
                size: 2 + Math.random() * 3
            });
        }
    }

    if (runtime.enemy.hp <= 0) {
        onEnemyDefeated();
    }
}

function onEnemyDefeated() {
    const e = runtime.enemy;
    state.gold += e.gold;
    state.exp += e.exp;
    state.stats.kills++;
    if (e.isBoss) state.stats.bossKills++;

    // 1回でもモンスターを倒したらそのステージをクリア済みとして記録
    if (!state.clearedStages) state.clearedStages = {};
    state.clearedStages[`${state.floor}-${state.stage}`] = true;

    // レベルアップ判定
    while (state.exp >= state.expToNext) {
        state.exp -= state.expToNext;
        state.level++;
        state.expToNext = Math.floor(50 * Math.pow(1.32, state.level - 1));
        recalcStats();
        runtime.playerHp = runtime.playerMaxHp;
        addLog(`レベルアップ！ Lv.${state.level} になった！`, 'text-sky-300 font-bold');
    }

    // アイテムドロップ判定
    const dropChance = e.isBoss ? 1.0 : 0.38;
    if (Math.random() < dropChance) {
        const item = generateItem(state.floor, e.isBoss);
        const r = RARITIES[item.rarityIdx];
        if (state.autoSell && state.autoSell[item.rarityId]) {
            state.gold += item.sellValue;
            addLog(`自動売却: [${r.name}] ${item.name} (+${formatNum(item.sellValue)}G)`, 'text-zinc-500');
        } else if (state.inventory.length < MAX_INVENTORY) {
            state.inventory.unshift(item);
            state.stats.drops++;
            addLog(`ドロップ: [${r.name}] ${item.name}`, r.textClass);
            prependInventoryItem(item);
            if (!(state.settings && state.settings.liteMode)) {
                runtime.dropEffects.push({
                    x: canvas.width * 0.72,
                    y: canvas.height * 0.78,
                    life: 1.0,
                    color: r.color
                });
            }
        } else {
            state.gold += item.sellValue;
            addLog(`荷物満杯のため自動売却: +${formatNum(item.sellValue)}G`, 'text-zinc-500');
        }
    }

    // ステージ進行処理
    if (!state.stageLocked) {
        if (state.stage < 5) {
            state.stage++;
            if (state.floor === state.maxFloorReached && state.stage > (state.maxStageReached || 1)) {
                state.maxStageReached = state.stage;
            }
        } else {
            // 100階層クリアお祝い
            if (state.floor === 100 && !state.endlessUnlocked) {
                state.endlessUnlocked = true;
                runtime.paused = true;
                showModal(
                    '🎉 100階層制覇おめでとう！',
                    '深淵の覇者を打ち倒し、全500ステージをクリアしました！\nこれより未知なる「エンドレスモード（101階層以降）」へ突入できます。',
                    [{
                        text: 'エンドレスへ挑む',
                        className: 'bg-purple-700 hover:bg-purple-600 text-white',
                        onClick: () => {
                            runtime.paused = false;
                            runtime.lastTime = performance.now();
                        }
                    }]
                );
            }
            state.floor++;
            state.stage = 1;
            if (state.floor > state.maxFloorReached) {
                state.maxFloorReached = state.floor;
                state.maxStageReached = 1;
            }
        }
    }

    spawnEnemy();
    updateHeaderUI();
    updateStatsTabUI();
}

function enemyAttack() {
    if (!runtime.enemy) return;
    // 防御力による軽減計算
    const raw = runtime.enemy.atk;
    const dmg = Math.max(1, Math.round(raw - computed.def * 0.65));
    runtime.playerHp -= dmg;

    // 被弾ポップアップ
    runtime.floatingTexts.push({
        text: `-${formatNum(dmg)}`,
        x: canvas.width * 0.28 + (Math.random() - 0.5) * 20,
        y: canvas.height * 0.60,
        vy: -50,
        life: 0.7,
        maxLife: 0.7,
        color: '#f87171',
        size: 16
    });

    if (runtime.playerHp <= 0) {
        onPlayerDefeated();
    }
}

function onPlayerDefeated() {
    runtime.playerHp = runtime.playerMaxHp;
    if (state.stage > 1) {
        state.stage--;
        addLog('敗北したため前のステージへ後退しました。', 'text-red-400');
    } else if (state.floor > 1) {
        state.floor--;
        state.stage = 5;
        addLog('敗北したため前の階層へ後退しました。', 'text-red-400');
    } else {
        addLog('体力を回復して再挑戦！', 'text-emerald-400');
    }
    spawnEnemy();
}

// =========================================================================
// 7. Canvas 描画ロジック
// =========================================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    const container = document.getElementById('canvas-container');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
}
window.addEventListener('resize', resizeCanvas);

function drawWeapon(x, y, weaponTypeId) {
    ctx.save();
    ctx.translate(x, y);
    const swing = Math.sin(runtime.playerAttackAnim * Math.PI) * 0.9;
    ctx.rotate(swing - 0.2);

    switch (weaponTypeId) {
        case 'greatsword':
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(10, -50, 12, 58);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(2, 4, 28, 7);
            break;
        case 'staff':
            ctx.fillStyle = '#78350f';
            ctx.fillRect(8, -42, 6, 60);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(11, -46, 9, 0, Math.PI * 2);
            ctx.fill();
            break;
        case 'axe':
            ctx.fillStyle = '#78350f';
            ctx.fillRect(8, -36, 6, 54);
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.moveTo(14, -36);
            ctx.lineTo(36, -26);
            ctx.lineTo(28, -8);
            ctx.lineTo(14, -14);
            ctx.closePath();
            ctx.fill();
            break;
        case 'bow':
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(12, -10, 26, -Math.PI * 0.45, Math.PI * 0.45);
            ctx.stroke();
            break;
        case 'spear':
            ctx.fillStyle = '#78350f';
            ctx.fillRect(6, -54, 5, 76);
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.moveTo(8.5, -70);
            ctx.lineTo(16, -50);
            ctx.lineTo(1, -50);
            ctx.closePath();
            ctx.fill();
            break;
        case 'grimoire':
            ctx.fillStyle = '#7e22ce';
            ctx.fillRect(10, -24, 20, 26);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(13, -21, 14, 20);
            break;
        default: // sword
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(12, -38, 7, 44);
            ctx.fillStyle = '#eab308';
            ctx.fillRect(6, 2, 19, 5);
            break;
    }
    ctx.restore();
}

function drawBackground(w, h, groundY, biomeIdx, biome, now, isLite) {
    ctx.save();

    switch (biomeIdx) {
        case 0: { // 静寂の草原（月・遠景の丘・木・草の粒子）
            // 月
            ctx.fillStyle = 'rgba(254, 249, 195, 0.85)';
            ctx.beginPath();
            ctx.arc(w * 0.18, h * 0.22, Math.min(w, h) * 0.09, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(254, 249, 195, 0.12)';
            ctx.beginPath();
            ctx.arc(w * 0.18, h * 0.22, Math.min(w, h) * 0.16, 0, Math.PI * 2);
            ctx.fill();

            // 遠景の丘
            ctx.fillStyle = 'rgba(20, 42, 34, 0.75)';
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.quadraticCurveTo(w * 0.25, groundY - h * 0.26, w * 0.55, groundY - h * 0.08);
            ctx.quadraticCurveTo(w * 0.8, groundY - h * 0.22, w, groundY - h * 0.06);
            ctx.lineTo(w, groundY);
            ctx.closePath();
            ctx.fill();

            // 近景の丘
            ctx.fillStyle = 'rgba(22, 46, 35, 0.9)';
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.quadraticCurveTo(w * 0.18, groundY - h * 0.14, w * 0.42, groundY);
            ctx.quadraticCurveTo(w * 0.72, groundY - h * 0.16, w, groundY);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 1: { // 幽暗の洞窟（鍾乳石・岩柱・淡い鉱石の光）
            ctx.fillStyle = 'rgba(15, 15, 18, 0.7)';
            // 上の鍾乳石
            for (let i = 0; i < 8; i++) {
                const x = (i + 0.3) * (w / 8);
                const len = h * (0.14 + (i % 3) * 0.08);
                const bw = w * 0.045;
                ctx.beginPath();
                ctx.moveTo(x - bw, 0);
                ctx.lineTo(x + bw, 0);
                ctx.lineTo(x, len);
                ctx.closePath();
                ctx.fill();
            }
            // 遠景の岩柱
            ctx.fillStyle = 'rgba(24, 24, 27, 0.65)';
            ctx.fillRect(w * 0.12, 0, w * 0.06, groundY);
            ctx.fillRect(w * 0.82, 0, w * 0.05, groundY);
            // 光る鉱石
            ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.beginPath();
            ctx.arc(w * 0.15, groundY - h * 0.32, 3, 0, Math.PI * 2);
            ctx.arc(w * 0.84, groundY - h * 0.45, 2.5, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case 2: { // 忘却の古城（城のシルエット・窓明かり・満月）
            ctx.fillStyle = 'rgba(226, 232, 240, 0.18)';
            ctx.beginPath();
            ctx.arc(w * 0.5, h * 0.25, Math.min(w, h) * 0.14, 0, Math.PI * 2);
            ctx.fill();
            // 城壁・尖塔
            ctx.fillStyle = 'rgba(15, 13, 28, 0.78)';
            ctx.fillRect(w * 0.35, groundY - h * 0.38, w * 0.3, h * 0.38);
            ctx.fillRect(w * 0.22, groundY - h * 0.5, w * 0.09, h * 0.5);
            ctx.fillRect(w * 0.69, groundY - h * 0.46, w * 0.09, h * 0.46);
            ctx.beginPath();
            ctx.moveTo(w * 0.22, groundY - h * 0.5);
            ctx.lineTo(w * 0.265, groundY - h * 0.66);
            ctx.lineTo(w * 0.31, groundY - h * 0.5);
            ctx.moveTo(w * 0.69, groundY - h * 0.46);
            ctx.lineTo(w * 0.735, groundY - h * 0.62);
            ctx.lineTo(w * 0.78, groundY - h * 0.46);
            ctx.fill();
            // 窓明かり
            ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
            ctx.fillRect(w * 0.258, groundY - h * 0.38, 6, 10);
            ctx.fillRect(w * 0.728, groundY - h * 0.34, 6, 10);
            ctx.fillRect(w * 0.49, groundY - h * 0.24, 8, 12);
            break;
        }
        case 3: { // 灼熱の溶岩（火山シルエット・溶岩の輝き）
            ctx.fillStyle = 'rgba(42, 10, 10, 0.75)';
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.lineTo(w * 0.2, groundY - h * 0.32);
            ctx.lineTo(w * 0.36, groundY - h * 0.14);
            ctx.lineTo(w * 0.62, groundY - h * 0.44);
            ctx.lineTo(w * 0.76, groundY - h * 0.44);
            ctx.lineTo(w, groundY - h * 0.1);
            ctx.lineTo(w, groundY);
            ctx.closePath();
            ctx.fill();
            // 火口の照り返し
            const glow = ctx.createRadialGradient(w * 0.69, groundY - h * 0.44, 4, w * 0.69, groundY - h * 0.44, w * 0.22);
            glow.addColorStop(0, 'rgba(251, 146, 60, 0.5)');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, groundY);
            break;
        }
        case 4: { // 深淵の回廊（魔法陣・浮遊するモノリス）
            ctx.strokeStyle = 'rgba(232, 121, 249, 0.22)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.28, now * 0.2, now * 0.2 + Math.PI * 1.6);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.2, -now * 0.3, -now * 0.3 + Math.PI * 1.4);
            ctx.stroke();
            // 浮遊する柱
            ctx.fillStyle = 'rgba(24, 16, 38, 0.8)';
            const bob1 = Math.sin(now * 1.5) * 6;
            const bob2 = Math.cos(now * 1.3) * 6;
            ctx.fillRect(w * 0.1, groundY - h * 0.52 + bob1, w * 0.04, h * 0.26);
            ctx.fillRect(w * 0.86, groundY - h * 0.48 + bob2, w * 0.04, h * 0.22);
            break;
        }
        case 5: { // 天空の神殿（雲海・神殿の列柱・差し込む光）
            // 光の筋
            const beam = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, groundY);
            beam.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
            beam.addColorStop(1, 'transparent');
            ctx.fillStyle = beam;
            ctx.beginPath();
            ctx.moveTo(w * 0.38, 0);
            ctx.lineTo(w * 0.62, 0);
            ctx.lineTo(w * 0.74, groundY);
            ctx.lineTo(w * 0.26, groundY);
            ctx.closePath();
            ctx.fill();
            // 列柱
            ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
            for (const ratio of [0.14, 0.28, 0.72, 0.86]) {
                ctx.fillRect(w * ratio - 8, 0, 16, groundY);
            }
            // 雲海
            ctx.fillStyle = 'rgba(240, 249, 255, 0.18)';
            ctx.beginPath();
            ctx.arc(w * 0.2, groundY, w * 0.16, Math.PI, Math.PI * 2);
            ctx.arc(w * 0.5, groundY, w * 0.2, Math.PI, Math.PI * 2);
            ctx.arc(w * 0.82, groundY, w * 0.18, Math.PI, Math.PI * 2);
            ctx.fill();
            break;
        }
    }

    // 浮遊する環境パーティクル（軽量化モード時は非表示）
    if (!isLite) {
        ctx.fillStyle = biome.accent + '66';
        for (let i = 0; i < 10; i++) {
            const seed = i * 97.3;
            const px = ((seed * 13 + now * (biomeIdx === 3 ? 8 : 4) * (i % 2 ? 1 : -1)) % w + w) % w;
            const py = ((seed * 7 - now * (10 + (i % 4) * 5)) % groundY + groundY) % groundY;
            const r = 1.2 + (i % 3) * 0.8;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
}

function renderCanvas(dt) {
    const w = canvas.width;
    const h = canvas.height;
    const biome = getCurrentBiome();
    const now = performance.now() / 1000;
    const groundY = h * 0.84;
    const scale = Math.max(0.55, Math.min(1.0, h / 260));

    ctx.save();
    if (runtime.shakeTime > 0 && (!state.settings || state.settings.screenShake !== false)) {
        const dx = (Math.random() - 0.5) * runtime.shakeMag * 2;
        const dy = (Math.random() - 0.5) * runtime.shakeMag * 2;
        ctx.translate(dx, dy);
    }

    // 背景グラデーション
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, biome.skyTop);
    grad.addColorStop(1, biome.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // バイオームごとの背景装飾
    const isLite = !!(state.settings && state.settings.liteMode);
    const biomeIdx = Math.floor((state.floor - 1) / 10) % BIOMES.length;
    drawBackground(w, h, groundY, biomeIdx, biome, now, isLite);

    // 地面
    ctx.fillStyle = biome.ground;
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.strokeStyle = biome.accent + '44';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w, groundY);
    ctx.stroke();

    // プレイヤーキャラ
    const px = w * 0.26 + Math.sin(runtime.playerAttackAnim * Math.PI) * 28;
    const py = groundY;
    const pBob = Math.sin(now * 3.5) * 2;
    const capeWave = Math.sin(now * 5.0) * 5;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(scale, scale);

    // 影
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // マント（なびき）
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-10, -48 + pBob);
    ctx.quadraticCurveTo(-28, -28 + capeWave * 0.5, -34 + capeWave, -8);
    ctx.lineTo(-10, -12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 脚・ブーツ
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-11, -16, 9, 16);
    ctx.fillRect(2, -16, 9, 16);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-12, -6, 11, 6);
    ctx.fillRect(2, -6, 11, 6);

    // 胴体（アーマー）
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-15, -50 + pBob, 30, 36, 6);
    ctx.fill();
    // 胸当てハイライト & ベルト
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-11, -46 + pBob, 22, 16);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-15, -24 + pBob, 30, 5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-4, -25 + pBob, 8, 7);

    // 肩当て
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(-15, -44 + pBob, 7, Math.PI * 0.8, Math.PI * 2.1);
    ctx.arc(15, -44 + pBob, 7, -Math.PI * 0.1, Math.PI * 1.2);
    ctx.fill();
    
    // 頭部（兜・バイザー）
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -62 + pBob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, -64 + pBob, 14, Math.PI, Math.PI * 2);
    ctx.fill();
    // 兜のスリット & 眼光
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -65 + pBob, 15, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(4, -63 + pBob, 4, 2);

    // 装備武器
    const mainW = state.equipped.mainWeapon ? state.equipped.mainWeapon.weaponTypeId : 'sword';
    drawWeapon(8, -30 + pBob, mainW);
    ctx.restore();

    // プレイヤーHPバー（モンスターと同様に頭上に描画）
    const barH = Math.max(9, Math.round(12 * scale));
    const pBarW = Math.min(180, w * 0.34);
    const pBarX = px - pBarW / 2;
    const pBarY = py - Math.round(94 * scale) + pBob * scale;
    const pHpRatio = Math.max(0, Math.min(1, runtime.playerHp / runtime.playerMaxHp));

    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(pBarX, pBarY, pBarW, barH);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(pBarX, pBarY, pBarW * pHpRatio, barH);
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1;
    ctx.strokeRect(pBarX, pBarY, pBarW, barH);

    ctx.fillStyle = '#f4f4f5';
    ctx.font = `bold ${Math.max(10, Math.round(12 * scale))}px "Noto Sans JP", sans-serif`;
    ctx.textAlign = 'center';
    const pName = (state.settings && state.settings.playerName) ? state.settings.playerName : 'プレイヤー';
    ctx.fillText(`Lv.${state.level} ${pName}`, px, pBarY - 4);
    ctx.font = `bold ${Math.max(8, Math.round(10 * scale))}px sans-serif`;
    ctx.fillText(`${formatNum(Math.ceil(runtime.playerHp))} / ${formatNum(runtime.playerMaxHp)}`, px, pBarY + barH - 2);

    // モンスター種別ごとの詳細描画ヘルパー
    function drawEnemyBody(e, ex, ey, size, eBob, biome, now) {
        const isHit = runtime.enemyHitAnim > 0.3;
        const baseColor = isHit ? '#ffffff' : (e.isBoss ? '#991b1b' : `hsl(${biome.enemyHue}, 52%, 42%)`);
        const darkColor = isHit ? '#e4e4e7' : (e.isBoss ? '#450a0a' : `hsl(${biome.enemyHue}, 45%, 24%)`);
        const lightColor = isHit ? '#ffffff' : (e.isBoss ? '#f87171' : `hsl(${biome.enemyHue}, 65%, 64%)`);

        ctx.save();
        ctx.translate(ex, ey + eBob);

        switch (e.kind) {
            case 'slime': {
                // ぷるぷるスライム（半透明ボディ＋気泡＋ハイライト＋口）
                ctx.fillStyle = baseColor;
                ctx.beginPath();
                ctx.moveTo(-size * 0.85, 0);
                ctx.bezierCurveTo(-size * 0.9, -size * 1.15, size * 0.9, -size * 1.15, size * 0.85, 0);
                ctx.closePath();
                ctx.fill();
                // 気泡・コア
                ctx.fillStyle = lightColor;
                ctx.globalAlpha = 0.45;
                ctx.beginPath();
                ctx.arc(-size * 0.25, -size * 0.45, size * 0.14, 0, Math.PI * 2);
                ctx.arc(size * 0.3, -size * 0.3, size * 0.09, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                // ハイライト
                ctx.fillStyle = 'rgba(255,255,255,0.45)';
                ctx.beginPath();
                ctx.ellipse(-size * 0.32, -size * 0.72, size * 0.2, size * 0.09, -0.5, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 'goblin': {
                // ゴブリン（尖った耳＋腰布＋棍棒）
                ctx.fillStyle = darkColor;
                ctx.fillRect(-size * 0.36, -size * 0.45, size * 0.72, size * 0.45);
                // 棍棒
                ctx.fillStyle = isHit ? '#fff' : '#78350f';
                ctx.beginPath();
                ctx.moveTo(-size * 0.55, -size * 0.35);
                ctx.lineTo(-size * 1.05, -size * 0.95);
                ctx.lineTo(-size * 0.85, -size * 1.08);
                ctx.lineTo(-size * 0.42, -size * 0.45);
                ctx.closePath();
                ctx.fill();
                // 胴体・頭
                ctx.fillStyle = baseColor;
                ctx.beginPath();
                ctx.roundRect(-size * 0.42, -size * 0.9, size * 0.84, size * 0.65, 8);
                ctx.arc(0, -size * 1.05, size * 0.42, 0, Math.PI * 2);
                ctx.fill();
                // 尖り耳
                ctx.beginPath();
                ctx.moveTo(-size * 0.35, -size * 1.05);
                ctx.lineTo(-size * 0.82, -size * 1.25);
                ctx.lineTo(-size * 0.32, -size * 0.9);
                ctx.moveTo(size * 0.35, -size * 1.05);
                ctx.lineTo(size * 0.82, -size * 1.25);
                ctx.lineTo(size * 0.32, -size * 0.9);
                ctx.fill();
                break;
            }
            case 'skeleton':
            case 'king': {
                // 骸骨兵 / 巨骸王（頭蓋骨＋肋骨＋大剣）
                const sc = e.kind === 'king' ? 1.08 : 1.0;
                ctx.scale(sc, sc);
                ctx.fillStyle = isHit ? '#fff' : '#e4e4e7';
                // 背骨・肋骨
                ctx.fillRect(-size * 0.1, -size * 0.95, size * 0.2, size * 0.75);
                ctx.fillStyle = isHit ? '#fff' : '#d4d4d8';
                for (let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    ctx.roundRect(-size * 0.42 + i * 2, -size * 0.82 + i * size * 0.18, size * 0.84 - i * 4, size * 0.1, 4);
                    ctx.fill();
                }
                // 頭蓋骨
                ctx.fillStyle = isHit ? '#fff' : '#f4f4f5';
                ctx.beginPath();
                ctx.arc(0, -size * 1.12, size * 0.42, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillRect(-size * 0.26, -size * 0.9, size * 0.52, size * 0.2);
                // 巨骸王の赤いマント
                if (e.kind === 'king') {
                    ctx.fillStyle = isHit ? '#fff' : '#7f1d1d';
                    ctx.beginPath();
                    ctx.moveTo(-size * 0.48, -size * 0.85);
                    ctx.lineTo(size * 0.48, -size * 0.85);
                    ctx.lineTo(size * 0.72, 0);
                    ctx.lineTo(-size * 0.72, 0);
                    ctx.closePath();
                    ctx.globalAlpha = 0.55;
                    ctx.fill();
                    ctx.globalAlpha = 1;
                }
                break;
            }
            case 'wolf': {
                // ダークウルフ（四足シルエット＋立てた耳＋尻尾）
                ctx.fillStyle = darkColor;
                ctx.beginPath();
                ctx.moveTo(size * 0.5, -size * 0.55);
                ctx.quadraticCurveTo(size * 1.05, -size * 0.95, size * 0.95, -size * 0.35);
                ctx.lineTo(size * 0.55, -size * 0.3);
                ctx.fill();
                ctx.fillStyle = baseColor;
                // 胴体
                ctx.beginPath();
                ctx.roundRect(-size * 0.65, -size * 0.78, size * 1.2, size * 0.52, 12);
                ctx.fill();
                // 脚
                ctx.fillRect(-size * 0.52, -size * 0.3, size * 0.16, size * 0.3);
                ctx.fillRect(-size * 0.18, -size * 0.3, size * 0.16, size * 0.3);
                ctx.fillRect(size * 0.2, -size * 0.3, size * 0.16, size * 0.3);
                // 頭部 & 尖り耳
                ctx.beginPath();
                ctx.moveTo(-size * 0.95, -size * 0.72);
                ctx.lineTo(-size * 0.45, -size * 1.08);
                ctx.lineTo(-size * 0.15, -size * 0.85);
                ctx.lineTo(-size * 0.2, -size * 0.55);
                ctx.lineTo(-size * 0.88, -size * 0.52);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-size * 0.52, -size * 1.0);
                ctx.lineTo(-size * 0.58, -size * 1.38);
                ctx.lineTo(-size * 0.32, -size * 1.02);
                ctx.fill();
                break;
            }
            case 'gargoyle':
            case 'dragon': {
                // ガーゴイル / 炎獄の竜（コウモリ翼＋角＋尾）
                const wingFlap = Math.sin(now * 6) * 8;
                ctx.fillStyle = darkColor;
                // 左翼・右翼
                ctx.beginPath();
                ctx.moveTo(-size * 0.2, -size * 0.9);
                ctx.lineTo(-size * 1.25, -size * 1.5 + wingFlap);
                ctx.lineTo(-size * 0.95, -size * 0.75 + wingFlap * 0.5);
                ctx.lineTo(-size * 0.35, -size * 0.5);
                ctx.moveTo(size * 0.2, -size * 0.9);
                ctx.lineTo(size * 1.25, -size * 1.5 + wingFlap);
                ctx.lineTo(size * 0.95, -size * 0.75 + wingFlap * 0.5);
                ctx.lineTo(size * 0.35, -size * 0.5);
                ctx.fill();
                // 尻尾
                ctx.strokeStyle = darkColor;
                ctx.lineWidth = e.kind === 'dragon' ? 7 : 5;
                ctx.beginPath();
                ctx.moveTo(size * 0.3, -size * 0.25);
                ctx.quadraticCurveTo(size * 0.95, -size * 0.1, size * 0.85, -size * 0.55);
                ctx.stroke();
                // 胴体・頭
                ctx.fillStyle = baseColor;
                ctx.beginPath();
                ctx.roundRect(-size * 0.52, -size * 1.1, size * 1.04, size * 0.98, 12);
                ctx.arc(0, -size * 1.18, size * 0.44, 0, Math.PI * 2);
                ctx.fill();
                // 角
                ctx.fillStyle = lightColor;
                ctx.beginPath();
                ctx.moveTo(-size * 0.28, -size * 1.45);
                ctx.lineTo(-size * 0.55, -size * 1.88);
                ctx.lineTo(-size * 0.08, -size * 1.5);
                ctx.moveTo(size * 0.28, -size * 1.45);
                ctx.lineTo(size * 0.55, -size * 1.88);
                ctx.lineTo(size * 0.08, -size * 1.5);
                ctx.fill();
                break;
            }
            case 'knight':
            case 'demon':
            case 'judge':
            default: {
                // 魔界騎士 / 深淵の使徒 / 魔神 / 審判者（鎧＋角兜＋背後の光輪/魔法陣）
                if (e.kind === 'apostle' || e.kind === 'demon' || e.kind === 'judge') {
                    ctx.strokeStyle = e.isBoss ? '#fbbf24' : lightColor;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(0, -size * 1.05, size * 0.88, now * 1.2, now * 1.2 + Math.PI * 1.5);
                    ctx.stroke();
                }
                ctx.fillStyle = darkColor;
                ctx.beginPath();
                ctx.moveTo(-size * 0.5, -size * 1.05);
                ctx.lineTo(size * 0.5, -size * 1.05);
                ctx.lineTo(size * 0.72, 0);
                ctx.lineTo(-size * 0.72, 0);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = baseColor;
                ctx.beginPath();
                ctx.roundRect(-size * 0.48, -size * 1.15, size * 0.96, size * 0.85, 10);
                ctx.arc(0, -size * 1.22, size * 0.4, 0, Math.PI * 2);
                ctx.fill();
                // 肩アーマー & ツノ
                ctx.fillStyle = lightColor;
                ctx.beginPath();
                ctx.arc(-size * 0.52, -size * 0.98, size * 0.22, 0, Math.PI * 2);
                ctx.arc(size * 0.52, -size * 0.98, size * 0.22, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-size * 0.28, -size * 1.48);
                ctx.lineTo(-size * 0.52, -size * 1.85);
                ctx.lineTo(-size * 0.1, -size * 1.52);
                ctx.moveTo(size * 0.28, -size * 1.48);
                ctx.lineTo(size * 0.52, -size * 1.85);
                ctx.lineTo(size * 0.1, -size * 1.52);
                ctx.fill();
                break;
            }
        }
        ctx.restore();
    }

    // 敵モンスター
    if (runtime.enemy) {
        const e = runtime.enemy;
        const size = (e.isBoss ? 54 : 36) * scale;
        const ex = w * 0.72 + (runtime.enemyHitAnim > 0 ? Math.sin(runtime.enemyHitAnim * 20) * 6 : 0);
        const ey = groundY;
        const eBob = (e.shape === 1 ? Math.sin(now * 3.0) * 6 - 6 : Math.sin(now * 4.0) * 2.5) * scale;

        // 影
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.ellipse(ex, ey + 4 * scale, size * 0.85, 9 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // ボスオーラ
        if (e.isBoss) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(ex, ey - size * 0.85 + eBob, size * 0.98 + Math.sin(now * 6) * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // 本体（種別ごとの詳細描画）
        drawEnemyBody(e, ex, ey, size, eBob, biome, now);
        
        // ボス王冠
        if (e.isBoss) {
            const cy = ey - size * 1.82 + eBob;
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(ex - 18 * scale, cy);
            ctx.lineTo(ex - 20 * scale, cy - 16 * scale);
            ctx.lineTo(ex - 8 * scale, cy - 8 * scale);
            ctx.lineTo(ex, cy - 20 * scale);
            ctx.lineTo(ex + 8 * scale, cy - 8 * scale);
            ctx.lineTo(ex + 20 * scale, cy - 16 * scale);
            ctx.lineTo(ex + 18 * scale, cy);
            ctx.closePath();
            ctx.fill();
        }

        // 目（種別ごとに顔の位置へ合わせる）
        let eyeDefs;
        switch (e.kind) {
            case 'slime':
                eyeDefs = [{ x: -size * 0.26, y: -size * 0.42 }, { x: size * 0.26, y: -size * 0.42 }];
                break;
            case 'wolf':
                // 左向きの横顔なので目を1つに
                eyeDefs = [{ x: -size * 0.56, y: -size * 0.78 }];
                break;
            case 'goblin':
                eyeDefs = [{ x: -size * 0.17, y: -size * 1.06 }, { x: size * 0.17, y: -size * 1.06 }];
                break;
            case 'skeleton':
            case 'king':
                eyeDefs = [{ x: -size * 0.18, y: -size * 1.15 }, { x: size * 0.18, y: -size * 1.15 }];
                break;
            case 'gargoyle':
            case 'dragon':
            case 'knight':
            case 'apostle':
            case 'demon':
            case 'judge':
            default:
                eyeDefs = [{ x: -size * 0.18, y: -size * 1.22 }, { x: size * 0.18, y: -size * 1.22 }];
                break;
        }

        ctx.fillStyle = e.isBoss ? '#fde047' : '#fef2f2';
        for (const ed of eyeDefs) {
            ctx.beginPath();
            ctx.arc(ex + ed.x, ey + ed.y + eBob, (e.isBoss ? 5.5 : 3.8) * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = e.isBoss ? '#7f1d1d' : '#18181b';
            ctx.beginPath();
            ctx.arc(ex + ed.x - scale, ey + ed.y + eBob, (e.isBoss ? 2.2 : 1.4) * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = e.isBoss ? '#fde047' : '#fef2f2';
        }

        // 敵HPバー
        const barW = Math.min(180, w * 0.34);
        const barX = ex - barW / 2;
        const barY = ey - size * 1.95 - (e.isBoss ? 26 : 16) * scale;
        const hpRatio = Math.max(0, e.hp / e.maxHp);

        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(barX, barY, barW, 12);
        ctx.fillStyle = e.isBoss ? '#ef4444' : '#f97316';
        ctx.fillRect(barX, barY, barW * hpRatio, 12);
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, 12);

        ctx.fillStyle = '#f4f4f5';
        ctx.font = 'bold 12px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(e.name, ex, barY - 6);
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(`${formatNum(Math.max(0, e.hp))} / ${formatNum(e.maxHp)}`, ex, barY + 10);

        // ボス戦タイマー
        if (e.isBoss) {
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 13px sans-serif';
            ctx.fillText(`残り時間: ${runtime.bossTimer.toFixed(1)}秒`, ex, barY - 22);
        }
    }

    // 斬撃エフェクト
    for (const s of runtime.slashEffects) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.globalAlpha = s.life / s.maxLife;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-45, 0);
        ctx.lineTo(45, 0);
        ctx.stroke();
        ctx.restore();
    }

    // パーティクル
    for (const p of runtime.particles) {
        ctx.save();
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // ドロップ光柱演出
    for (const d of runtime.dropEffects) {
        ctx.save();
        ctx.globalAlpha = d.life * 0.7;
        const g = ctx.createLinearGradient(d.x, d.y, d.x, d.y - 160);
        g.addColorStop(0, d.color);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(d.x - 10, d.y - 160, 20, 160);
        ctx.restore();
    }

    // ダメージポップアップ
    for (const ft of runtime.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = `bold ${ft.size}px "Cinzel", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }

    ctx.restore();
}

// =========================================================================
// 8. UI描画関数群
// =========================================================================
function updateHeaderUI() {
    document.getElementById('ui-gold').textContent = formatNum(state.gold);
    document.getElementById('ui-level').textContent = state.level;
    document.getElementById('ui-exp-fill').style.width = `${Math.min(100, (state.exp / state.expToNext) * 100)}%`;
}

function updateStageUI() {
    const biome = getCurrentBiome();
    document.getElementById('ui-theme-badge').textContent = biome.name;
    document.getElementById('ui-floor').textContent = `${state.floor}階層`;
    document.getElementById('ui-endless-badge').classList.toggle('hidden', state.floor <= 100);
    document.getElementById('input-jump-floor').value = `${state.floor}-${state.stage}`;

    // ステージ進捗インジケーター（●─●─◎─○─○BOSS）
    const stageEl = document.getElementById('ui-stage');
    if (stageEl) {
        const dots = [];
        for (let i = 1; i <= 5; i++) {
            if (i < state.stage) {
                dots.push('<span class="text-amber-400">●</span>');
            } else if (i === state.stage) {
                dots.push(i === 5 ? '<span class="text-red-400 font-bold animate-pulse">●</span>' : '<span class="text-sky-300 font-bold animate-pulse">●</span>');
            } else {
                dots.push('<span class="font-bold text-zinc-400">○</span>');
            }
        }
        const bossClass = state.stage === 5 ? 'text-red-300 font-bold animate-pulse' : 'text-zinc-500';
        stageEl.innerHTML = `${dots.join('<span class="text-[5px] font-bold text-zinc-300">━</span>')}<span class="ml-1 text-[10px] sm:text-xs ${bossClass}">BOSS</span>`;
    }

    // ▶ボタンの有効/無効（未クリア時は無効表示）
    const nextBtn = document.getElementById('btn-next-stage');
    if (nextBtn) {
        const canNext = isStageCleared(state.floor, state.stage);
        nextBtn.disabled = !canNext;
        nextBtn.classList.toggle('opacity-40', !canNext);
        nextBtn.classList.toggle('cursor-not-allowed', !canNext);
    }

    const lockIcon = document.getElementById('ui-lock-icon');
    //const lockText = document.getElementById('ui-lock-text');
    if (state.stageLocked) {
        lockIcon.innerHTML = svgIcon.lock;
        lockIcon.title = '周回ロック中';
        //lockText.textContent = '周回ロック中';
    } else {
        lockIcon.innerHTML = svgIcon.unlock;
        lockIcon.title = '進行モード';
        //lockText.textContent = '進行モード';
    }
}

function updateStatusUI() {
    document.getElementById('stat-atk').textContent = formatNum(computed.atk);
    document.getElementById('stat-aspd').textContent = computed.aspd.toFixed(2);
    document.getElementById('stat-def').textContent = formatNum(computed.def);
    document.getElementById('stat-hp').textContent = formatNum(computed.hp);
    document.getElementById('stat-regen').textContent = computed.regen.toFixed(1);
    if (selectedStatKey) showStatBreakdown(selectedStatKey);
}

function formatStatsInline(stats) {
    const parts = [];
    if (stats.atk) parts.push(`攻+${formatNum(stats.atk)}`);
    if (stats.aspd) parts.push(`速+${stats.aspd.toFixed(2)}`);
    if (stats.def) parts.push(`防+${formatNum(stats.def)}`);
    if (stats.hp) parts.push(`HP+${formatNum(stats.hp)}`);
    if (stats.regen) parts.push(`回+${stats.regen.toFixed(1)}`);
    return parts.join(' ');
}

function getComparisonHTML(item) {
    let targetSlot = item.slotType === 'weapon' ? 'mainWeapon' : (item.slotType === 'acc' ? 'acc1' : item.slotType);
    const eq = state.equipped[targetSlot];
    if (!eq) return `<span class="text-emerald-400 text-[10px]">▲ 未装備枠</span>`;

    const diffs = [];
    const keys = [['atk', '攻'], ['aspd', '速'], ['def', '防'], ['hp', 'HP'], ['regen', '回']];
    for (const [k, label] of keys) {
        const d = (item.stats[k] || 0) - (eq.stats[k] || 0);
        if (Math.abs(d) > 0.01) {
            const val = k === 'aspd' || k === 'regen' ? d.toFixed(1) : Math.round(d);
            diffs.push(d > 0
                ? `<span class="text-emerald-400">${label}▲${val}</span>`
                : `<span class="text-rose-400">${label}▼${Math.abs(val)}</span>`
            );
        }
    }
    return diffs.length ? `<div class="flex flex-wrap gap-1.5 text-[10px]">${diffs.join('')}</div>` : '';
}

function createEquippedSlotElement(slot) {
    const item = state.equipped[slot.id];
    const card = document.createElement('button');
    card.dataset.slotId = slot.id;
    const spanClass = slot.isWeapon ? 'col-span-3' : 'col-span-2';
    if (item) {
        const r = RARITIES[item.rarityIdx];
        card.className = `${spanClass} text-left p-1.5 rounded-lg border ${r.bg} ${r.border} hover:brightness-110 transition min-w-0`;
        card.innerHTML = `
          <div class="flex items-center justify-between text-[9px] text-zinc-400">
            <span>${slot.short}</span>
            <span>${item.icon}</span>
          </div>
          <div class="text-[10px] font-bold truncate ${r.textClass}">${item.name}</div>
          <div class="text-[9px] text-zinc-300 truncate">${formatStatsInline(item.stats)}</div>
        `;
        card.onclick = () => unequipSlot(slot.id);
    } else {
        card.className = `${spanClass} text-left p-1.5 rounded-lg border border-dashed border-zinc-700 bg-zinc-950/60 text-zinc-500 min-w-0`;
        card.innerHTML = `
          <div class="text-[9px]">${slot.short}</div>
          <div class="text-[10px] mt-0.5">空き</div>
        `;
    }
    return card;
}

function renderEquippedSlot(slotId) {
    const slot = SLOTS.find(s => s.id === slotId);
    const eqGrid = document.getElementById('equipped-grid');
    if (!slot || !eqGrid) return;
    const nextEl = createEquippedSlotElement(slot);
    const curEl = eqGrid.querySelector(`[data-slot-id="${slotId}"]`);
    if (curEl) {
        eqGrid.replaceChild(nextEl, curEl);
    } else {
        eqGrid.appendChild(nextEl);
    }
}

function renderEquippedAll() {
    const eqGrid = document.getElementById('equipped-grid');
    eqGrid.innerHTML = '';
    for (const slot of SLOTS) {
        eqGrid.appendChild(createEquippedSlotElement(slot));
    }
}

function createInventoryItemElement(item) {
    const r = RARITIES[item.rarityIdx];
    const row = document.createElement('div');
    row.dataset.itemId = item.id;
    row.className = `p-1.5 rounded-lg border ${r.bg} ${r.border} flex flex-col justify-between gap-1.5 min-w-0`;
    row.innerHTML = `
      <div class="min-w-0">
        <div class="flex items-center gap-1">
          ${item.icon}
          <span class="text-[11px] font-bold truncate ${r.textClass}">${item.name}</span>
        </div>
        <div class="text-[9px] text-zinc-200 mt-0.5 truncate">${formatStatsInline(item.stats)}</div>
        <div class="mt-0.5">${getComparisonHTML(item)}</div>
      </div>
      <div class="flex gap-1 shrink-0">
        <button data-equip="${item.id}" class="flex-1 text-[9px] px-1.5 py-1 rounded bg-amber-700 hover:bg-amber-600 text-white font-bold transition">装備</button>
        <button data-sell="${item.id}" class="flex-1 text-[9px] px-1.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition">${formatNum(item.sellValue)}G</button>
      </div>
    `;
    return row;
}

// ドロップ時に既存DOMを壊さず1件だけ追加する
function prependInventoryItem(item) {
    document.getElementById('ui-inv-count').textContent = `(${state.inventory.length}/${MAX_INVENTORY})`;
    // フィルタに一致しない場合は件数だけ更新
    if (invFilter !== 'all' && item.slotType !== invFilter) return;
    // レア度ソート時や昇順時は並び順が崩れるため再描画せず、標準(入手順・降順)なら先頭に差し込む
    if (invSort !== 'obtained' || invSortAsc) {
        // ただしボタンを押下中でなければ更新
        if (!document.activeElement || !document.getElementById('inventory-list').contains(document.activeElement)) {
            renderInventoryUI();
        }
        return;
    }
    const invList = document.getElementById('inventory-list');
    if (!invList) return;
    // 「所持品はありません」の空表示があれば消す
    if (invList.children.length === 1 && !invList.firstElementChild.dataset.itemId) {
        invList.innerHTML = '';
    }
    invList.prepend(createInventoryItemElement(item));
}

function renderInventoryUI() {
    // 自動売却設定チェックボックス
    const autoSellEl = document.getElementById('auto-sell-settings');
    if (autoSellEl && autoSellEl.children.length === 0) {
        RARITIES.forEach(r => {
            const label = document.createElement('label');
            label.className = `flex items-center gap-1 cursor-pointer ${r.textClass}`;
            label.innerHTML = `<input type="checkbox" data-autosell="${r.id}" class="accent-amber-500"> <span>${r.name}</span>`;
            const cb = label.querySelector('input');
            cb.checked = !!(state.autoSell && state.autoSell[r.id]);
            cb.onchange = () => {
                if (!state.autoSell) state.autoSell = {};
                state.autoSell[r.id] = cb.checked;
                saveGame();
            };
            autoSellEl.appendChild(label);
        });
    } else if (autoSellEl) {
        autoSellEl.querySelectorAll('input[data-autosell]').forEach(cb => {
            cb.checked = !!(state.autoSell && state.autoSell[cb.dataset.autosell]);
        });
    }

    // インベントリ
    const filtered = state.inventory.filter(item => invFilter === 'all' || item.slotType === invFilter);
    const sorted = [...filtered].sort((a, b) => {
        let diff = 0;
        if (invSort === 'rarity') {
            diff = b.rarityIdx - a.rarityIdx;
        }
        if (diff === 0) {
            diff = (b.obtainedAt || 0) - (a.obtainedAt || 0);
        }
        return invSortAsc ? -diff : diff;
    });

    document.getElementById('ui-inv-count').textContent = `(${state.inventory.length}/${MAX_INVENTORY})`;
    const invList = document.getElementById('inventory-list');
    invList.innerHTML = '';

    if (sorted.length === 0) {
        invList.innerHTML = `<div class="col-span-full text-center text-xs text-zinc-500 py-8">${state.inventory.length === 0 ? '所持品はありません。敵を倒して装備を集めよう！' : '該当する装備はありません。'}</div>`;
        return;
    }

    for (const item of sorted) {
        invList.appendChild(createInventoryItemElement(item));
    }
}

function renderEquipUI() {
    renderEquippedAll();
    renderInventoryUI();
}

function renderUpgradeUI() {
    const list = document.getElementById('upgrade-list');
    list.innerHTML = '';
    const defs = [
        { key: 'atk', name: '攻撃力 (ATK)', desc: 'Lvごと +4', color: 'text-rose-400' },
        { key: 'aspd', name: '攻撃速度 (ASPD)', desc: 'Lvごと +0.08', color: 'text-sky-400' },
        { key: 'def', name: '防御力 (DEF)', desc: 'Lvごと +2', color: 'text-amber-400' },
        { key: 'hp', name: '最大体力 (HP)', desc: 'Lvごと +28', color: 'text-emerald-400' },
        { key: 'regen', name: '秒間回復 (REGEN)', desc: 'Lvごと +1.2/秒', color: 'text-teal-300' }
    ];

    for (const d of defs) {
        const lv = state.upgrades[d.key];
        const cost = getUpgradeCost(d.key);
        const canBuy = state.gold >= cost;

        const el = document.createElement('div');
        el.className = 'bg-zinc-950 border border-zinc-800 rounded-lg p-3 flex items-center justify-between gap-2';
        el.innerHTML = `
          <div>
            <div class="text-xs font-bold ${d.color}">${d.name} <span class="text-zinc-400">Lv.${lv}</span></div>
            <div class="text-[11px] text-zinc-400">${d.desc}</div>
          </div>
          <button data-upg="${d.key}" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${canBuy ? 'bg-amber-700 hover:bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'}">
            ${formatNum(cost)} G
          </button>
        `;
        list.appendChild(el);
    }

    list.querySelectorAll('[data-upg]').forEach(btn => {
        btn.onclick = () => {
            const key = btn.dataset.upg;
            const cost = getUpgradeCost(key);
            if (state.gold >= cost) {
                state.gold -= cost;
                state.upgrades[key]++;
                recalcStats();
                updateHeaderUI();
                renderUpgradeUI();
                saveGame();
            }
        };
    });
}

function updateStatsTabUI() {
    document.getElementById('rec-max-floor').textContent = `${state.maxFloorReached}階層`;
    document.getElementById('rec-kills').textContent = `${formatNum(state.stats.kills)}体`;
    document.getElementById('rec-boss-kills').textContent = `${formatNum(state.stats.bossKills)}体`;
    document.getElementById('rec-clicks').textContent = `${formatNum(state.stats.clicks)}回`;
    document.getElementById('rec-drops').textContent = `${formatNum(state.stats.drops)}個`;
    const endEl = document.getElementById('rec-endless');
    if (state.endlessUnlocked) {
        endEl.textContent = '解放済み ∞';
        endEl.className = 'font-bold text-purple-400';
    }
}

// =========================================================================
// 9. セーブ & ロード
// =========================================================================
function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {
        console.error('Save failed:', e);
    }
}

function loadGame() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        state = Object.assign(createInitialState(), parsed);
        state.upgrades = Object.assign(createInitialState().upgrades, parsed.upgrades || {});
        state.equipped = Object.assign(createInitialState().equipped, parsed.equipped || {});
        state.autoSell = Object.assign(createInitialState().autoSell, parsed.autoSell || {});
        state.settings = Object.assign(createInitialState().settings, parsed.settings || {});
        state.clearedStages = Object.assign({}, parsed.clearedStages || {});
        state.stats = Object.assign(createInitialState().stats, parsed.stats || {});

        // 並び替え設定をランタイム変数に反映
        invSort = state.settings.invSort || 'obtained';
        invSortAsc = !!state.settings.invSortAsc;

        // 既存セーブデータのアイコンをsvgIconに再割り当て
        const syncItemIcon = (item) => {
            if (!item) return;
            if (item.category === 'weapon' && item.weaponTypeId && svgIcon[item.weaponTypeId]) {
                item.icon = svgIcon[item.weaponTypeId];
            } else if (item.category && svgIcon[item.category]) {
                item.icon = svgIcon[item.category];
            } else if (item.slotType && svgIcon[item.slotType]) {
                item.icon = svgIcon[item.slotType];
            }
        };
        Object.values(state.equipped).forEach(syncItemIcon);
        if (Array.isArray(state.inventory)) {
            state.inventory.forEach(syncItemIcon);
        }
    } catch (e) {
        console.error('Load failed:', e);
    }
}

// =========================================================================
// 10. メインゲームループ
// =========================================================================
function gameLoop(now) {
    const rawDt = (now - runtime.lastTime) / 1000;
    runtime.lastTime = now;
    const dt = Math.min(rawDt, 0.1);

    if (!runtime.started || runtime.paused) {
        requestAnimationFrame(gameLoop);
        return;
    }

    if (runtime.hitstop > 0) {
        runtime.hitstop -= dt;
    } else {
        // オートアタック
        runtime.attackTimer += dt * computed.aspd;
        if (runtime.attackTimer >= 1.0) {
            runtime.attackTimer -= 1.0;
            playerAttack(false);
        }

        // 敵攻撃 & ボスタイマー
        if (runtime.enemy) {
            runtime.enemyAttackTimer -= dt;
            if (runtime.enemyAttackTimer <= 0) {
                runtime.enemyAttackTimer = runtime.enemy.attackInterval;
                enemyAttack();
            }
            if (runtime.enemy.isBoss) {
                runtime.bossTimer -= dt;
                if (runtime.bossTimer <= 0) {
                    onPlayerDefeated();
                }
            }
        }

        // 秒間回復
        runtime.regenAccum += dt;
        if (runtime.regenAccum >= 0.2) {
            runtime.playerHp = Math.min(runtime.playerMaxHp, runtime.playerHp + computed.regen * runtime.regenAccum);
            runtime.regenAccum = 0;
        }
    }

    // アニメーション更新
    runtime.shakeTime = Math.max(0, runtime.shakeTime - dt);
    runtime.playerAttackAnim = Math.max(0, runtime.playerAttackAnim - dt * 5);
    runtime.enemyHitAnim = Math.max(0, runtime.enemyHitAnim - dt * 6);

    runtime.floatingTexts = runtime.floatingTexts.filter(ft => {
        ft.y += ft.vy * dt;
        ft.vy *= 0.92;
        ft.life -= dt;
        return ft.life > 0;
    });
    runtime.particles = runtime.particles.filter(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
    });
    runtime.slashEffects = runtime.slashEffects.filter(s => {
        s.life -= dt;
        return s.life > 0;
    });
    runtime.dropEffects = runtime.dropEffects.filter(d => {
        d.life -= dt;
        return d.life > 0;
    });

    // FPS制限に応じた描画スキップ
    const targetFps = (state.settings && state.settings.fps) ? Number(state.settings.fps) : 60;
    const frameInterval = 1000 / Math.max(15, targetFps);
    if (now - runtime.lastRenderTime >= frameInterval - 1) {
        runtime.lastRenderTime = now;
        renderCanvas(dt);
    }

    requestAnimationFrame(gameLoop);
}

// =========================================================================
// 11. イベントリスナー登録 & 初期化
// =========================================================================
function setFavicon() {
    const faviconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
            <defs>
                <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#d97706"/>
                    <stop offset="100%" stop-color="#991b1b"/>
                </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="url(#bg)"/>
            <g transform="translate(12, 12) scale(1.67)" fill="none" stroke="#fef3c7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M14.5 6.5 18 3h3v3l-3.5 3.5"/><path d="M5 14l4 4"/><path d="M7 17l-3 3"/><path d="M3 19l2 2"/>
            </g>
        </svg>
    `.trim();
    const link = document.querySelector('link[rel="icon"]') || document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(faviconSvg);
    document.head.appendChild(link);
}

function init() {
    setFavicon();
    loadGame();
    resizeCanvas();
    const titleIconEl = document.getElementById('ui-title-icon');
    if (titleIconEl) titleIconEl.innerHTML = svgIcon.title;
    const goldIconEl = document.getElementById('ui-gold-icon');
    if (goldIconEl) goldIconEl.innerHTML = svgIcon.gold;
    const startTitleIconEl = document.getElementById('start-title-icon');
    if (startTitleIconEl) startTitleIconEl.innerHTML = svgIcon.title;
    const settingsIconEl = document.getElementById('ui-settings-icon');
    if (settingsIconEl) settingsIconEl.innerHTML = svgIcon.settings;
    const startSettingsIconEl = document.getElementById('start-settings-icon');
    if (startSettingsIconEl) startSettingsIconEl.innerHTML = svgIcon.settings;
    const saveIconEl = document.getElementById('ui-save-icon');
    if (saveIconEl) saveIconEl.innerHTML = svgIcon.save;
    const hpIconEl = document.getElementById('ui-hp-icon');
    if (hpIconEl) hpIconEl.innerHTML = svgIcon.hp;

    // ログ表示状態の復元
    const applyLogVisibility = () => {
        const logEl = document.getElementById('ui-log');
        const btnEl = document.getElementById('btn-toggle-log');
        const show = !state.settings || state.settings.showLog !== false;
        if (logEl) logEl.classList.toggle('hidden', !show);
        if (btnEl) btnEl.textContent = show ? '非表示' : '表示';
    };
    applyLogVisibility();

    // 並び替えUIの復元
    const sortSelectEl = document.getElementById('inv-sort-select');
    const sortOrderEl = document.getElementById('inv-sort-order');
    if (sortSelectEl) sortSelectEl.value = invSort;
    if (sortOrderEl) sortOrderEl.textContent = invSortAsc ? '▲' : '▼';

    recalcStats();
    runtime.playerHp = runtime.playerMaxHp;
    spawnEnemy();
    updateHeaderUI();
    updateStageUI();
    renderEquipUI();
    renderUpgradeUI();
    updateStatsTabUI();

    // 開始画面のプレイヤー名初期値
    const startNameInput = document.getElementById('start-player-name');
    if (startNameInput) {
        startNameInput.value = (state.settings && state.settings.playerName) ? state.settings.playerName : 'プレイヤー';
    }

    // 開始画面ボタン
    document.getElementById('btn-start-game').addEventListener('click', () => {
        if (!state.settings) state.settings = createInitialState().settings;
        const rawName = startNameInput ? startNameInput.value.trim() : '';
        state.settings.playerName = rawName || 'プレイヤー';
        saveGame();
        runtime.started = true;
        runtime.lastTime = performance.now();
        document.getElementById('start-screen').classList.add('hidden');
    });

    // 開始画面：あそびかた
    document.getElementById('btn-start-help').addEventListener('click', () => {
        showModal(
            'あそびかた',
            `
            <div class="flex flex-col gap-2 text-xs leading-relaxed">
              <div class="bg-zinc-950/70 border border-zinc-800 rounded-lg px-3 py-2">
                <div class="font-bold text-amber-300 mb-0.5">基本バトル</div>
                <div class="text-zinc-300">自動攻撃でモンスターと戦います。戦闘画面をタップすると追加攻撃！</div>
              </div>
              <div class="bg-zinc-950/70 border border-zinc-800 rounded-lg px-3 py-2">
                <div class="font-bold text-emerald-400 mb-0.5">ドロップ報酬</div>
                <div class="text-zinc-300">敵を倒すとゴールド・経験値・装備が手に入ります。</div>
              </div>
              <div class="bg-zinc-950/70 border border-zinc-800 rounded-lg px-3 py-2">
                <div class="font-bold text-sky-400 mb-0.5">装備・荷物の管理</div>
                <div class="text-zinc-300"><span class="text-zinc-100 font-bold">「装備」</span>で装着・解除、<span class="text-zinc-100 font-bold">「荷物」</span>で付け替えや売却ができます。</div>
              </div>
              <div class="bg-zinc-950/70 border border-zinc-800 rounded-lg px-3 py-2">
                <div class="font-bold text-rose-400 mb-0.5">ステータス強化</div>
                <div class="text-zinc-300"><span class="text-zinc-100 font-bold">「強化」</span>タブでゴールドを使い、基本ステータスを強化できます。</div>
              </div>
              <div class="bg-zinc-950/70 border border-zinc-800 rounded-lg px-3 py-2">
                <div class="font-bold text-purple-400 mb-0.5">BOSS戦・エンドレス</div>
                <div class="text-zinc-300">各階層の5ステージ目はBOSS戦！100階層制覇でエンドレスモードが解放されます。</div>
              </div>
            </div>
            `,
            [{ text: '閉じる', className: 'bg-amber-700 hover:bg-amber-600 text-white' }],
            false,
            true
        );
    });

    // 設定モーダル
    const settingsModal = document.getElementById('settings-modal');
    const openSettings = () => {
        const s = state.settings || createInitialState().settings;
        document.getElementById('setting-player-name').value = s.playerName || 'プレイヤー';
        document.getElementById('setting-shake').checked = s.screenShake !== false;
        document.getElementById('setting-fps').value = String(s.fps || 60);
        document.getElementById('setting-lite').checked = !!s.liteMode;
        settingsModal.classList.remove('hidden');
    };
    const closeSettings = () => settingsModal.classList.add('hidden');

    document.getElementById('btn-open-settings').addEventListener('click', openSettings);
    document.getElementById('btn-start-settings').addEventListener('click', openSettings);
    document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-save-settings').addEventListener('click', () => {
        if (!state.settings) state.settings = createInitialState().settings;
        const rawName = document.getElementById('setting-player-name').value.trim();
        state.settings.playerName = rawName || 'プレイヤー';
        state.settings.screenShake = document.getElementById('setting-shake').checked;
        state.settings.fps = parseInt(document.getElementById('setting-fps').value, 10) || 60;
        state.settings.liteMode = document.getElementById('setting-lite').checked;
        saveGame();
        closeSettings();
        addLog('設定を保存しました。', 'text-emerald-400');
    });

    // Canvas クリック/タップ攻撃
    document.getElementById('canvas-container').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!runtime.started || runtime.paused) return;
        playerAttack(true);
    });

    // タブ切り替え
    let panelOpen = !state.settings || state.settings.panelOpen !== false;
    const mainLayout = document.getElementById('main-layout');
    const sidePanel = document.getElementById('side-panel');
    const panelsWrapper = document.getElementById('tab-panels-wrapper');
    const togglePanelBtn = document.getElementById('btn-toggle-panel');

    function setPanelOpen(open, shouldSave = true) {
        panelOpen = open;
        if (shouldSave) {
            if (!state.settings) state.settings = createInitialState().settings;
            state.settings.panelOpen = open;
            saveGame();
        }
        mainLayout.classList.toggle('panel-collapsed', !open);
        panelsWrapper.classList.toggle('hidden', !open);
        sidePanel.classList.toggle('flex-1', open);
        sidePanel.classList.toggle('lg:h-full', open);
        sidePanel.classList.toggle('shrink-0', !open);
        togglePanelBtn.textContent = open ? '▼' : '▲';
        resizeCanvas();
        renderCanvas(0);
    }
    // 起動時に保存された開閉状態を反映
    setPanelOpen(panelOpen, false);

    togglePanelBtn.addEventListener('click', () => {
        setPanelOpen(!panelOpen);
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            if (!panelOpen) setPanelOpen(true);

            document.querySelectorAll('.tab-btn').forEach(b => {
                b.className = 'tab-btn py-2 sm:py-3 text-zinc-400 border-b-2 border-transparent hover:text-zinc-200 transition';
            });
            btn.className = 'tab-btn py-2 sm:py-3 text-amber-300 border-b-2 border-amber-400 bg-zinc-900/80 transition';
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
            document.getElementById('tab-' + targetTab).classList.remove('hidden');
            if (targetTab === 'upgrade') renderUpgradeUI();
            if (targetTab === 'stats') updateStatsTabUI();
        });
    });

    // 進行ロック切り替え
    document.getElementById('btn-lock-stage').addEventListener('click', () => {
        state.stageLocked = !state.stageLocked;
        updateStageUI();
        saveGame();
    });

    // 5大ステータス詳細内訳
    document.querySelectorAll('.stat-detail-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.stat;
            showStatBreakdown(selectedStatKey === key ? null : key);
        });
    });

    // 階層・ステージ移動 (1-1形式)
    function moveToStage(floor, stage) {
        let f = Math.max(1, floor);
        let s = Math.max(1, Math.min(5, stage));

        // 次の階層へ移動しようとした場合、前の階層のボス(5ステージ目)がクリア済みなら許可
        if (f > state.maxFloorReached) {
            if (f === state.maxFloorReached + 1 && isStageCleared(f - 1, 5)) {
                state.maxFloorReached = f;
                state.maxStageReached = 1;
            } else {
                f = state.maxFloorReached;
            }
        }

        // 最高到達階層で未到達ステージへ移動しようとした場合、直前のステージがクリア済みなら許可
        if (f === state.maxFloorReached && s > (state.maxStageReached || 1)) {
            if (!isStageCleared(f, s - 1)) {
                s = state.maxStageReached || 1;
            } else {
                state.maxStageReached = s;
            }
        }
        state.floor = f;
        state.stage = s;
        spawnEnemy();
        addLog(`${f}-${s} へ移動しました。`, 'text-amber-300');
    }

    document.getElementById('btn-jump-floor').addEventListener('click', () => {
        const raw = document.getElementById('input-jump-floor').value.trim();
        const match = raw.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if (!match) return;
        const f = parseInt(match[1], 10);
        const s = match[2] ? parseInt(match[2], 10) : 1;
        if (isNaN(f) || f < 1) return;
        moveToStage(f, s);
    });

    document.getElementById('btn-prev-stage').addEventListener('click', () => {
        if (state.stage > 1) {
            moveToStage(state.floor, state.stage - 1);
        } else if (state.floor > 1) {
            moveToStage(state.floor - 1, 5);
        }
    });

    document.getElementById('btn-next-stage').addEventListener('click', () => {
        // 未クリアの場合は何もしない
        if (!isStageCleared(state.floor, state.stage)) return;
        if (state.stage < 5) {
            moveToStage(state.floor, state.stage + 1);
        } else {
            moveToStage(state.floor + 1, 1);
        }
    });

    // 一括売却
    document.getElementById('btn-sell-common').addEventListener('click', () => bulkSell(0));
    document.getElementById('btn-sell-uncommon').addEventListener('click', () => bulkSell(1));
    document.getElementById('btn-sell-rare').addEventListener('click', () => bulkSell(2));

    // 所持品リストのクリックをイベント委譲で処理（ドロップ再描画による押下抜け防止）
    document.getElementById('inventory-list').addEventListener('click', (e) => {
        const equipBtn = e.target.closest('[data-equip]');
        if (equipBtn) {
            equipItem(equipBtn.dataset.equip);
            return;
        }
        const sellBtn = e.target.closest('[data-sell]');
        if (sellBtn) {
            sellItem(sellBtn.dataset.sell);
        }
    });

    // 所持品フィルタタブ
    document.querySelectorAll('.inv-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            invFilter = btn.dataset.filter;
            document.querySelectorAll('.inv-filter-btn').forEach(b => {
                b.className = b.dataset.filter === invFilter
                    ? 'inv-filter-btn text-[10px] px-2 py-1 rounded bg-amber-700 text-white font-bold transition'
                    : 'inv-filter-btn text-[10px] px-2 py-1 rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition';
            });
            renderInventoryUI();
        });
    });

    // 所持品ソート
    document.getElementById('inv-sort-select').addEventListener('change', (e) => {
        invSort = e.target.value;
        state.settings.invSort = invSort;
        saveGame();
        renderInventoryUI();
    });

    document.getElementById('inv-sort-order').addEventListener('click', (e) => {
        invSortAsc = !invSortAsc;
        state.settings.invSortAsc = invSortAsc;
        e.currentTarget.textContent = invSortAsc ? '▲' : '▼';
        renderInventoryUI();
    });

    // ログ表示/非表示切り替え
    document.getElementById('btn-toggle-log').addEventListener('click', () => {
        if (!state.settings) state.settings = { showLog: true, invSort, invSortAsc };
        state.settings.showLog = state.settings.showLog === false;
        applyLogVisibility();
        resizeCanvas();
        renderCanvas(0);
        saveGame();
    });

    // 手動保存
    document.getElementById('btn-save').addEventListener('click', () => {
        saveGame();
        addLog('セーブデータを保存しました。', 'text-emerald-400');
    });

    // セーブ引継ぎ: エクスポート
    document.getElementById('btn-export-save').addEventListener('click', () => {
        try {
            saveGame();
            const json = JSON.stringify(state);
            const code = btoa(unescape(encodeURIComponent(json)));
            const ta = document.getElementById('input-save-code');
            ta.value = code;
            ta.select();
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).catch(() => {});
            }
            addLog('引継ぎコードを発行しました（コピー済み）。', 'text-emerald-400');
        } catch (e) {
            addLog('引継ぎコードの発行に失敗しました。', 'text-red-400');
        }
    });

    // セーブ引継ぎ: インポート
    document.getElementById('btn-import-save').addEventListener('click', () => {
        const input = document.getElementById('input-save-code');
        const code = input.value.trim();
        input.value = '';
        if (!code) {
            addLog('引継ぎコードを入力してください。', 'text-amber-300');
            return;
        }
        try {
            const json = decodeURIComponent(escape(atob(code)));
            const parsed = JSON.parse(json);
            if (!parsed || typeof parsed !== 'object' || typeof parsed.floor !== 'number') {
                throw new Error('Invalid format');
            }
            localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
            loadGame();
            recalcStats();
            runtime.playerHp = runtime.playerMaxHp;
            spawnEnemy();
            updateHeaderUI();
            updateStageUI();
            renderEquipUI();
            renderUpgradeUI();
            updateStatsTabUI();
            applyLogVisibility();
            setPanelOpen(!state.settings || state.settings.panelOpen !== false, false);
            const sortSelectEl = document.getElementById('inv-sort-select');
            const sortOrderEl = document.getElementById('inv-sort-order');
            if (sortSelectEl) sortSelectEl.value = invSort;
            if (sortOrderEl) sortOrderEl.textContent = invSortAsc ? '▲' : '▼';
            addLog('セーブデータを復元しました！', 'text-emerald-400');
        } catch (e) {
            addLog('無効な引継ぎコードです。', 'text-red-400');
        }
    });

    // リセット
    document.getElementById('btn-reset-save').addEventListener('click', () => {
        showModal(
            'セーブデータのリセット',
            'すべての進行状況・装備・記録が完全に削除されます。本当によろしいですか？',
            [
                { text: 'キャンセル', className: 'bg-zinc-700 hover:bg-zinc-600 text-white' },
                {
                    text: 'リセットする',
                    className: 'bg-red-700 hover:bg-red-600 text-white',
                    onClick: () => {
                        localStorage.removeItem(SAVE_KEY);
                        state = createInitialState();
                        recalcStats();
                        runtime.playerHp = runtime.playerMaxHp;
                        spawnEnemy();
                        updateHeaderUI();
                        updateStageUI();
                        renderEquipUI();
                        renderUpgradeUI();
                        updateStatsTabUI();
                        addLog('セーブデータをリセットしました。', 'text-zinc-300');
                    }
                }
            ]
        );
    });

    // 定期自動セーブ（15秒ごと）
    setInterval(saveGame, 15000);

    runtime.lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

window.addEventListener('load', init);