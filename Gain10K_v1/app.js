// --- 動的ファビコン生成（和風・米粒＆稲穂アイコン） ---
function setDynamicFavicon() {
    const favCanvas = document.createElement('canvas');
    favCanvas.width = 64;
    favCanvas.height = 64;
    const fctx = favCanvas.getContext('2d');
    if (!fctx) return;

    // 背景：和風の濃い木目・茶色＋金縁の丸アイコン
    fctx.fillStyle = '#4a3525';
    fctx.beginPath();
    fctx.arc(32, 32, 30, 0, Math.PI * 2);
    fctx.fill();

    fctx.strokeStyle = '#d4a338';
    fctx.lineWidth = 3.5;
    fctx.beginPath();
    fctx.arc(32, 32, 28, 0, Math.PI * 2);
    fctx.stroke();

    // 中央に艶やかな白米（米粒）を描画
    fctx.save();
    fctx.translate(32, 32);
    fctx.rotate(-Math.PI / 5);

    // 米粒の影
    fctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    fctx.beginPath();
    fctx.ellipse(2, 4, 18, 10.5, 0, 0, Math.PI * 2);
    fctx.fill();

    // 米粒本体
    const riceGrad = fctx.createRadialGradient(-5, -4, 2, 0, 0, 18);
    riceGrad.addColorStop(0, '#ffffff');
    riceGrad.addColorStop(0.65, '#f9f6ec');
    riceGrad.addColorStop(1, '#dcd4be');
    fctx.fillStyle = riceGrad;
    fctx.beginPath();
    fctx.ellipse(0, 0, 18, 10.5, 0, 0, Math.PI * 2);
    fctx.fill();

    // ハイライト（艶）
    fctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    fctx.beginPath();
    fctx.ellipse(-5, -3, 7.5, 2.8, -0.15, 0, Math.PI * 2);
    fctx.fill();
    fctx.restore();

    // <link rel="icon"> を挿入（既存があれば差し替え）
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = favCanvas.toDataURL('image/png');
}

// --- Web Audio API 効果音生成器 ---
const sound = {
    ctx: null,
    muted: false,
    volume: 0.7,
    lastNonZeroVolume: 0.7,
    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },
    isSilent() {
        return this.muted || this.volume <= 0;
    },
    setVolume(val) {
        const clamped = Math.max(0, Math.min(1, val));
        this.volume = clamped;
        if (clamped > 0) {
            this.lastNonZeroVolume = clamped;
            this.muted = false;
        } else {
            this.muted = true;
        }
    },
    toggleMute() {
        if (this.isSilent()) {
            this.muted = false;
            if (this.volume <= 0) {
                this.volume = this.lastNonZeroVolume > 0 ? this.lastNonZeroVolume : 0.7;
            }
        } else {
            this.muted = true;
        }
    },
    playPickup(combo = 1) {
        if (this.isSilent()) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        // 和風のペンタトニック音階（ヨナ抜き長音階）で心地よい音色を鳴らす
        const scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
        const freq = scale[Math.min(combo - 1, scale.length - 1)] || 523.25;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.08);

        const peak = 0.16 * this.volume;
        gain.gain.setValueAtTime(Math.max(0.0001, peak), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
    },
    playTick() {
        if (this.isSilent()) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        const peak = 0.06 * this.volume;
        gain.gain.setValueAtTime(Math.max(0.0001, peak), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
    },
    playUpgrade() {
        if (this.isSilent()) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.055);
            const peak = 0.14 * this.volume;
            gain.gain.setValueAtTime(Math.max(0.0001, peak), now + i * 0.055);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.18);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + i * 0.055);
            osc.stop(now + i * 0.055 + 0.2);
        });
    }
};

// --- Web Audio API 和風BGM生成器（効果音とは独立制御） ---
const bgm = {
    muted: false,
    volume: 0.45,
    lastNonZeroVolume: 0.45,
    masterGain: null,
    timerId: null,
    step: 0,
    isPlaying: false,
    // 和風ヨナ抜き長音階（C4, D4, E4, G4, A4, C5, D5, E5, G5）の穏やかな旋律フレーズ
    melodyPattern: [
        523.25, 0, 659.25, 587.33,
        523.25, 392.00, 440.00, 0,
        523.25, 659.25, 783.99, 659.25,
        587.33, 0, 440.00, 392.00,
        329.63, 392.00, 440.00, 523.25,
        659.25, 0, 587.33, 523.25,
        440.00, 392.00, 329.63, 293.66,
        261.63, 0, 392.00, 0
    ],
    bassPattern: [
        130.81, 0, 0, 0, 196.00, 0, 0, 0,
        174.61, 0, 0, 0, 130.81, 0, 0, 0,
        110.00, 0, 0, 0, 164.81, 0, 0, 0,
        146.83, 0, 0, 0, 196.00, 0, 0, 0
    ],
    isSilent() {
        return this.muted || this.volume <= 0;
    },
    ensureNode() {
        sound.init();
        if (!sound.ctx) return false;
        if (!this.masterGain) {
            this.masterGain = sound.ctx.createGain();
            this.masterGain.gain.value = this.isSilent() ? 0 : this.volume * 0.22;
            this.masterGain.connect(sound.ctx.destination);
        }
        return true;
    },
    updateGain() {
        if (this.masterGain && sound.ctx) {
            const target = this.isSilent() ? 0 : this.volume * 0.22;
            this.masterGain.gain.setTargetAtTime(target, sound.ctx.currentTime, 0.04);
        }
    },
    setVolume(val) {
        const clamped = Math.max(0, Math.min(1, val));
        this.volume = clamped;
        if (clamped > 0) {
            this.lastNonZeroVolume = clamped;
            this.muted = false;
            this.start();
        } else {
            this.muted = true;
        }
        this.updateGain();
    },
    toggleMute() {
        if (this.isSilent()) {
            this.muted = false;
            if (this.volume <= 0) {
                this.volume = this.lastNonZeroVolume > 0 ? this.lastNonZeroVolume : 0.45;
            }
            this.start();
        } else {
            this.muted = true;
        }
        this.updateGain();
    },
    playKotoNote(freq, duration = 1.4, isBass = false) {
        if (!this.ensureNode() || this.isSilent()) return;
        const ctx = sound.ctx;
        if (ctx.state === 'suspended') return;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const noteGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        // 琴・篠笛を思わせる柔らかな倍音構成
        osc.type = isBass ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, now);

        const overtoneGain = ctx.createGain();
        overtoneGain.gain.setValueAtTime(isBass ? 0.08 : 0.18, now);
        overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.5);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isBass ? 420 : 1600, now);
        filter.frequency.exponentialRampToValueAtTime(isBass ? 180 : 480, now + duration);

        const peak = isBass ? 0.45 : 0.35;
        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.linearRampToValueAtTime(peak, now + 0.035);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(filter);
        overtone.connect(overtoneGain);
        overtoneGain.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(this.masterGain);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + duration + 0.05);
        overtone.stop(now + duration + 0.05);
    },
    start() {
        if (this.isSilent()) return;
        if (!this.ensureNode()) return;
        if (sound.ctx && sound.ctx.state === 'suspended') {
            sound.ctx.resume();
        }
        if (this.isPlaying) return;
        this.isPlaying = true;

        const tickStep = () => {
            if (!this.isPlaying) return;
            if (!this.isSilent() && sound.ctx && sound.ctx.state === 'running') {
                const idx = this.step % this.melodyPattern.length;
                const mFreq = this.melodyPattern[idx];
                const bFreq = this.bassPattern[idx];
                if (mFreq > 0) this.playKotoNote(mFreq, 1.5, false);
                if (bFreq > 0) this.playKotoNote(bFreq, 2.4, true);
                this.step++;
            }
        };

        tickStep();
        this.timerId = setInterval(tickStep, 620);
    }
};

// 初回ユーザー操作時にブラウザの自動再生制限を解除してBGMを開始
function unlockAudioOnGesture() {
    if (!bgm.isSilent()) {
        bgm.start();
    }
    if (sound.ctx && sound.ctx.state === 'running') {
        window.removeEventListener('pointerdown', unlockAudioOnGesture);
        window.removeEventListener('keydown', unlockAudioOnGesture);
    }
}
window.addEventListener('pointerdown', unlockAudioOnGesture);
window.addEventListener('keydown', unlockAudioOnGesture);

// --- ゲームデータ定義 ---
// カーソル強化項目（最初は10秒で1粒からスタート）
const UPGRADE_DEFS = [
    {
        id: 'speed',
        name: '指先の器用さ',
        icon: '👆',
        desc: '1粒拾うのにかかる時間を少しずつ短縮する（初期10.00秒）',
        baseCost: 3,
        costMult: 1.72,
        maxLevel: 30,
        getEffectText: (lv) => {
            const cur = getPickupDuration(lv);
            const nxt = getPickupDuration(lv + 1);
            if (lv >= 30) return `${cur.toFixed(2)}秒/粒 (最大)`;
            return `${cur.toFixed(2)}秒 → ${nxt.toFixed(2)}秒`;
        }
    },
    {
        id: 'radius',
        name: '拾い範囲拡大',
        icon: '⭕',
        desc: 'カーソルの有効範囲を広げ、近くの米粒も拾い始める',
        baseCost: 8,
        costMult: 1.95,
        maxLevel: 18,
        getEffectText: (lv) => {
            const cur = getCursorRadius(lv);
            const nxt = getCursorRadius(lv + 1);
            if (lv >= 18) return `半径 ${cur}px (最大)`;
            return `半径 ${cur}px → ${nxt}px`;
        }
    },
    {
        id: 'weight',
        name: '一粒の重み',
        icon: '✨',
        desc: '1粒拾い上げた時の獲得米粒数を増やす',
        baseCost: 22,
        costMult: 2.35,
        maxLevel: 25,
        getEffectText: (lv) => {
            const cur = getPickupMultiplier(lv);
            const nxt = getPickupMultiplier(lv + 1);
            if (lv >= 25) return `×${formatNumber(cur)} 粒 (最大)`;
            return `×${formatNumber(cur)} 粒 → ×${formatNumber(nxt)} 粒`;
        }
    },
    {
        id: 'goldenLuck',
        name: '黄金米の目利き',
        icon: '🌟',
        desc: 'ボーナス倍率つきの黄金米が畳に現れる確率を高める',
        baseCost: 40,
        costMult: 2.15,
        maxLevel: 18,
        getEffectText: (lv) => {
            const cur = (getGoldenChance(lv) * 100).toFixed(1);
            const nxt = (getGoldenChance(lv + 1) * 100).toFixed(1);
            if (lv >= 18) return `出現率 ${cur}% (最大)`;
            return `出現率 ${cur}% → ${nxt}%`;
        }
    },
    {
        id: 'clickPower',
        name: '早摘みタップ',
        icon: '⚡',
        desc: 'クリック・タップした時に進む拾いゲージの量を増やす',
        baseCost: 12,
        costMult: 1.85,
        maxLevel: 18,
        getEffectText: (lv) => {
            const cur = Math.round(getClickBoostRatio(lv) * 100);
            const nxt = Math.round(getClickBoostRatio(lv + 1) * 100);
            if (lv >= 18) return `1打 +${cur}% (最大)`;
            return `1打 +${cur}% → +${nxt}%`;
        }
    },
    {
        id: 'spawnRate',
        name: '豊作の気配',
        icon: '🌾',
        desc: '畳の上に米粒が現れる頻度と最大数を増やす',
        baseCost: 16,
        costMult: 1.80,
        maxLevel: 20,
        getEffectText: (lv) => {
            const cur = getMaxGrains(lv);
            const nxt = getMaxGrains(lv + 1);
            if (lv >= 20) return `最大 ${cur}粒 (最大)`;
            return `最大 ${cur}粒 → ${nxt}粒`;
        }
    }
];

// 実績定義
const ACHIEVEMENT_DEFS = [
    // 収穫量系
    { id: 'first_grain', icon: '🌱', name: '一粒の始まり', desc: '記念すべき最初の1粒を拾い上げた', check: (s) => s.allTimeRice >= 1 },
    { id: 'ten_grains', icon: '🥢', name: '箸使いの芽生え', desc: '通算10粒の米を集めた', check: (s) => s.allTimeRice >= 10 },
    { id: 'hundred_grains', icon: '🍚', name: 'お茶碗の底', desc: '通算100粒の米を集めた', check: (s) => s.allTimeRice >= 100 },
    { id: 'thousand_grains', icon: '🍱', name: 'おむすび一個分', desc: '通算1,000粒の米を集めた', check: (s) => s.allTimeRice >= 1000 },
    { id: 'one_go', icon: '🍶', name: '一人前の合（ごう）', desc: '1合（6,500粒）を達成した', check: (s) => s.allTimeRice >= 6500 },
    { id: 'ichiryu_manbai', icon: '🌾', name: '文字通りの一粒万倍', desc: '一粒が万倍に実り、通算10,000粒を達成した', check: (s) => s.allTimeRice >= 10000 },
    { id: 'one_sho', icon: '🎍', name: '一升の貫禄', desc: '1升（65,000粒）を達成した', check: (s) => s.allTimeRice >= 65000 },
    { id: 'one_to', icon: '🪣', name: '一斗の蔵出し', desc: '1斗（650,000粒）を達成した', check: (s) => s.allTimeRice >= 650000 },
    { id: 'one_hyo', icon: '💰', name: '黄金の米俵', desc: '1俵（260万粒）を達成した', check: (s) => s.allTimeRice >= 2600000 },
    { id: 'one_koku', icon: '🏯', name: '一石の大名気分', desc: '1石（650万粒・1000合）を達成した', check: (s) => s.allTimeRice >= 6500000 },
    { id: 'billion_rice', icon: '👑', name: '億万長者の米蔵', desc: '通算1億粒の米を収穫した', check: (s) => s.allTimeRice >= 100000000 },

    // 手拾い・黄金米系
    { id: 'manual_25', icon: '👆', name: '地道な手仕事', desc: '手拾いで累計25粒拾い上げた', check: (s) => (s.manualPickups || 0) >= 25 },
    { id: 'manual_150', icon: '👌', name: '職人の指さばき', desc: '手拾いで累計150粒拾い上げた', check: (s) => (s.manualPickups || 0) >= 150 },
    { id: 'manual_500', icon: '🔥', name: '無心の一粒拾い', desc: '手拾いで累計500粒拾い上げた', check: (s) => (s.manualPickups || 0) >= 500 },
    { id: 'golden_1', icon: '🌟', name: '黄金色の輝き', desc: '初めて「黄金米」を拾い上げた', check: (s) => (s.goldenPickups || 0) >= 1 },
    { id: 'golden_15', icon: '✨', name: '黄金米ハンター', desc: '「黄金米」を累計15粒拾い上げた', check: (s) => (s.goldenPickups || 0) >= 15 },

    // カーソル強化系
    { id: 'speed_master', icon: '⚡', name: '神速の指先', desc: '指先の器用さをLv.10以上にした', check: (s) => (s.upgrades.speed || 0) >= 10 },
    { id: 'speed_max', icon: '🌪️', name: '光速の領域', desc: '指先の器用さを最大レベル（Lv.30）まで極めた', check: (s) => (s.upgrades.speed || 0) >= 30 },
    { id: 'radius_10', icon: '⭕', name: '畳一面の掌握', desc: '拾い範囲拡大をLv.10以上にした', check: (s) => (s.upgrades.radius || 0) >= 10 },

    // 仲間・自動化系
    { id: 'friend_sparrow', icon: '🐦', name: 'スズメの恩返し', desc: '恩返しスズメを仲間に迎えた', check: (s) => (s.helpers.sparrow || 0) >= 1 },
    { id: 'friend_kobito', icon: '🍙', name: '畳の下の住人', desc: 'おむすび小人を仲間に迎えた', check: (s) => (s.helpers.kobito || 0) >= 1 },
    { id: 'helpers_25', icon: '🤝', name: 'にぎやかな米工房', desc: '仲間・施設の合計数が25以上に達した', check: (s) => Object.values(s.helpers || {}).reduce((a, b) => a + b, 0) >= 25 },
    { id: 'helpers_100', icon: '🎊', name: '百花繚乱の収穫祭', desc: '仲間・施設の合計数が100以上に達した', check: (s) => Object.values(s.helpers || {}).reduce((a, b) => a + b, 0) >= 100 },
    { id: 'galaxy_farmer', icon: '🌌', name: '銀河の豊穣神', desc: '銀河米農園を開墾した', check: (s) => (s.helpers.galaxy || 0) >= 1 },

    // 種籾継承（プレステージ）系
    { id: 'first_prestige', icon: '🌿', name: '一粒万倍の理', desc: '初めて「種籾の継承」を行った', check: (s) => (s.prestigeCount || 0) >= 1 },
    { id: 'prestige_5', icon: '🌳', name: '受け継がれる稲穂', desc: '「種籾の継承」を5回達成した', check: (s) => (s.prestigeCount || 0) >= 5 }
];

// プレステージ（種籾）永続強化定義
const PRESTIGE_UPGRADE_DEFS = [
    {
        id: 'seedPower',
        name: '品種改良・コシヒカリの魂',
        icon: '🌾',
        desc: '種籾1粒あたりの生産ボーナス倍率をさらに高める（+15% → +25%/粒...）',
        baseCost: 2,
        costMult: 2.2,
        maxLevel: 20,
        getEffectText: (lv) => {
            const perSeed = 15 + lv * 10;
            const nextPerSeed = 15 + (lv + 1) * 10;
            if (lv >= 20) return `1種籾あたり +${perSeed}% (最大)`;
            return `+${perSeed}%/粒 → +${nextPerSeed}%/粒`;
        }
    },
    {
        id: 'inheritedSkill',
        name: '先祖伝来の指さばき',
        icon: '👆',
        desc: '転生直後から「指先の器用さ」レベルが上がった状態で開始できる',
        baseCost: 3,
        costMult: 2.4,
        maxLevel: 12,
        getEffectText: (lv) => {
            if (lv >= 12) return `初期速度 Lv.${lv} (最大)`;
            return `初期速度 Lv.${lv} → Lv.${lv + 1}`;
        }
    },
    {
        id: 'inheritedRice',
        name: '備蓄米の蔵',
        icon: '🏯',
        desc: '転生直後からまとまった軍資金（米粒）を持った状態で開始できる',
        baseCost: 4,
        costMult: 2.5,
        maxLevel: 10,
        getEffectText: (lv) => {
            const cur = lv === 0 ? 0 : Math.floor(25 * Math.pow(3.2, lv - 1));
            const nxt = Math.floor(25 * Math.pow(3.2, lv));
            if (lv >= 10) return `初期所持 ${formatNumber(cur)} 粒 (最大)`;
            return `${formatNumber(cur)}粒 → ${formatNumber(nxt)}粒`;
        }
    },
    {
        id: 'goldenBlessing',
        name: '豊穣神の加護',
        icon: '🌟',
        desc: '黄金米のボーナス倍率が「5倍」からさらに増加する',
        baseCost: 6,
        costMult: 2.8,
        maxLevel: 10,
        getEffectText: (lv) => {
            const cur = 5 + lv * 2;
            const nxt = 5 + (lv + 1) * 2;
            if (lv >= 10) return `黄金米 ×${cur}倍 (最大)`;
            return `×${cur}倍 → ×${nxt}倍`;
        }
    }
];

// 自動化・仲間・施設項目
const HELPER_DEFS = [
    {
        id: 'autoCursor',
        name: '見習い指先',
        icon: '🤏',
        desc: 'あなたの代わりに20秒に1粒のペースからゆっくり自動で拾い始める',
        baseCost: 15,
        costMult: 1.28,
        baseRps: 0.05 // 20秒で1粒
    },
    {
        id: 'sparrow',
        name: '恩返しスズメ',
        icon: '🐦',
        desc: 'チュンチュンと鳴きながらどこからか米粒を運んでくる',
        baseCost: 95,
        costMult: 1.30,
        baseRps: 0.45
    },
    {
        id: 'chopsticks',
        name: '職人の割り箸',
        icon: '🥢',
        desc: '目にも止まらぬ早業で米粒を器用につまみ上げる',
        baseCost: 520,
        costMult: 1.32,
        baseRps: 2.4
    },
    {
        id: 'kobito',
        name: 'おむすび小人',
        icon: '🍙',
        desc: '畳の下から現れ、楽しそうに米粒を茶碗へ放り込む',
        baseCost: 3200,
        costMult: 1.34,
        baseRps: 13
    },
    {
        id: 'roomba',
        name: '米専用ロボット掃除機',
        icon: '🛸',
        desc: '畳の目に入り込んだ米粒まで1粒残らず吸引して回収する',
        baseCost: 19500,
        costMult: 1.35,
        baseRps: 72
    },
    {
        id: 'paddy',
        name: '棚田の開墾',
        icon: '🏞️',
        desc: 'もはや拾うだけでは飽き足らず、自ら稲を育てて収穫する',
        baseCost: 125000,
        costMult: 1.36,
        baseRps: 410
    },
    {
        id: 'mill',
        name: '全自動精米プラント',
        icon: '🏭',
        desc: '24時間稼働で黄金色の新米を絶え間なく精米し続ける',
        baseCost: 850000,
        costMult: 1.38,
        baseRps: 2400
    },
    {
        id: 'galaxy',
        name: '銀河米農園',
        icon: '🌌',
        desc: '無数の星々を水田へと変え、宇宙規模の豊穣をもたらす',
        baseCost: 6200000,
        costMult: 1.40,
        baseRps: 16500
    }
];

// --- ゲーム状態管理 ---
const SAVE_KEY = 'ichiryu_manbai_save_v1';
const PRESTIGE_UNLOCK_RICE = 6500; // 1合（6,500粒）で種籾継承が可能

let state = {
    rice: 0,
    totalRice: 0,
    allTimeRice: 0,
    manualPickups: 0,
    goldenPickups: 0,
    seeds: 0,
    prestigeCount: 0,
    upgrades: {
        speed: 0,
        radius: 0,
        weight: 0,
        goldenLuck: 0,
        clickPower: 0,
        spawnRate: 0
    },
    prestigeUpgrades: {
        seedPower: 0,
        inheritedSkill: 0,
        inheritedRice: 0,
        goldenBlessing: 0
    },
    helpers: {
        autoCursor: 0,
        sparrow: 0,
        chopsticks: 0,
        kobito: 0,
        roomba: 0,
        paddy: 0,
        mill: 0,
        galaxy: 0
    },
    unlockedAchievements: [],
    activeTab: 'upgrades',
    soundSettings: {
        muted: false,
        volume: 0.7
    },
    bgmSettings: {
        muted: false,
        volume: 0.45
    },
    lastTick: Date.now()
};

// --- 計算ヘルパー関数 ---

// 種籾による永続生産倍率（種籾1粒あたり基本+15%、品種改良で上昇）
function getPrestigeMultiplier(seeds = state.seeds, seedPowerLv = state.prestigeUpgrades.seedPower) {
    const bonusPerSeed = 0.15 + (seedPowerLv || 0) * 0.10;
    return 1 + (seeds || 0) * bonusPerSeed;
}

// 今回の周回の累計収穫量から獲得できる「黄金の種籾」数を計算
function calculatePendingSeeds(runTotalRice = state.totalRice) {
    if (runTotalRice < PRESTIGE_UNLOCK_RICE) return 0;
    return Math.floor(Math.sqrt(runTotalRice / PRESTIGE_UNLOCK_RICE));
}

// 次の種籾1粒を獲得するために必要な周回累計米粒数
function getNextSeedRequirement(currentPending = calculatePendingSeeds()) {
    const targetSeeds = currentPending + 1;
    return Math.pow(targetSeeds, 2) * PRESTIGE_UNLOCK_RICE;
}

// 種籾ショップのコスト計算
function getPrestigeUpgradeCost(def) {
    const lv = state.prestigeUpgrades[def.id] || 0;
    return Math.floor(def.baseCost * Math.pow(def.costMult, lv));
}

// 黄金米のボーナス倍率
function getGoldenBonusMultiplier() {
    return 5 + (state.prestigeUpgrades.goldenBlessing || 0) * 2;
}

// 1粒拾うのにかかる時間（秒）：初期はきっちり 10.00 秒
function getPickupDuration(lv = state.upgrades.speed) {
    if (lv === 0) return 10.0;
    // レベルごとに緩やかに短縮（Lv30で約0.15秒）
    const dur = 10.0 * Math.pow(0.87, lv);
    return Math.max(0.15, dur);
}

// カーソルの有効半径（px）
function getCursorRadius(lv = state.upgrades.radius) {
    return 11 + lv * 5;
}

// 1粒拾ったときの獲得倍率（種籾倍率も反映）
function getPickupMultiplier(lv = state.upgrades.weight) {
    const base = lv === 0 ? 1 : Math.floor(Math.pow(1.26, lv) + lv * 0.5);
    return Math.max(1, Math.floor(base * getPrestigeMultiplier()));
}

// 黄金米の出現確率
function getGoldenChance(lv = state.upgrades.goldenLuck) {
    return Math.min(0.35, 0.025 + lv * 0.015);
}

// 1クリックあたりのゲージ進行割合（初期は1クリックで10%）
function getClickBoostRatio(lv = state.upgrades.clickPower) {
    return Math.min(0.85, 0.10 + lv * 0.035);
}

// フィールド上の最大米粒数
function getMaxGrains(lv = state.upgrades.spawnRate) {
    return 10 + lv * 2;
}

// 米粒の出現間隔（秒）
function getSpawnInterval(lv = state.upgrades.spawnRate) {
    return Math.max(0.25, 2.4 * Math.pow(0.92, lv));
}

// アップグレードの現在コスト
function getUpgradeCost(def) {
    const lv = state.upgrades[def.id] || 0;
    return Math.floor(def.baseCost * Math.pow(def.costMult, lv));
}

// 仲間の現在コスト
function getHelperCost(def) {
    const count = state.helpers[def.id] || 0;
    return Math.floor(def.baseCost * Math.pow(def.costMult, count));
}

// 自動生産レート（粒/秒）
function getTotalRps() {
    let rps = 0;
    for (const h of HELPER_DEFS) {
        const count = state.helpers[h.id] || 0;
        rps += count * h.baseRps;
    }
    // 一粒の重みの一部と種籾の永続倍率が仲間にも恩恵を与える
    const weightBonus = 1 + state.upgrades.weight * 0.08;
    return rps * weightBonus * getPrestigeMultiplier();
}

// 現在の道具ランク名と絵文字
function getToolInfo() {
    const spd = state.upgrades.speed;
    if (spd >= 20) return { name: '神業・黄金の扇', icon: '🪭' };
    if (spd >= 14) return { name: '大しゃもじ', icon: '🥄' };
    if (spd >= 8) return { name: '竹の割り箸', icon: '🥢' };
    if (spd >= 3) return { name: '器用な指先', icon: '👌' };
    return { name: '素手（指先）', icon: '👆' };
}

// 数値フォーマット（日本語単位対応）
function formatNumber(num) {
    if (num < 10000) {
        return Math.floor(num).toLocaleString('ja-JP');
    }
    const units = [
        { val: 1e16, label: '京' },
        { val: 1e12, label: '兆' },
        { val: 1e8, label: '億' },
        { val: 1e4, label: '万' }
    ];
    for (const u of units) {
        if (num >= u.val) {
            return (num / u.val).toFixed(2) + u.label;
        }
    }
    return Math.floor(num).toLocaleString('ja-JP');
}

// 日本の米単位換算（1合 ≒ 6,500粒, 1升 = 10合, 1斗 = 10升, 1俵 = 4斗 = 400合 = 260万粒）
function formatRiceUnit(grains) {
    if (grains < 6500) {
        const go = grains / 6500;
        return {
            text: `換算: ${go.toFixed(3)} 合`,
            badge: grains === 0 ? '一粒の始まり' : grains < 100 ? 'お茶碗の底' : '茶碗一杯への道'
        };
    } else if (grains < 65000) {
        const go = grains / 6500;
        return {
            text: `換算: ${go.toFixed(2)} 合`,
            badge: '一人前の合（ごう）'
        };
    } else if (grains < 2600000) {
        const sho = grains / 65000;
        return {
            text: `換算: ${sho.toFixed(2)} 升`,
            badge: '一升の貫禄'
        };
    } else {
        const hyo = grains / 2600000;
        return {
            text: `換算: ${hyo.toFixed(2)} 俵`,
            badge: '黄金の米俵'
        };
    }
}

// --- Canvas＆ゲームフィールド管理 ---
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

let canvasWidth = 0;
let canvasHeight = 0;

let grains = [];
let floatingTexts = [];
let particles = [];

let spawnTimer = 0;
let rpsAccumulator = 0;
let comboCount = 0;
let comboResetTimer = 0;

const pointer = {
    x: 0,
    y: 0,
    active: false
};

// ポインター座標の更新とクリック・タップ時の早摘み処理
function updatePointerPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
    pointer.active = true;
}

function triggerManualClick() {
    if (!pointer.active) return;
    sound.init();

    const radius = getCursorRadius();
    const boost = getClickBoostRatio();
    let hitAny = false;

    // クリック波紋エフェクト
    particles.push({
        x: pointer.x,
        y: pointer.y,
        life: 1.0,
        color: 'rgba(255, 250, 235, 0.7)',
        isRing: true,
        maxR: radius
    });

    for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i];
        const dist = Math.hypot(g.x - pointer.x, g.y - pointer.y);
        if (dist <= radius + 8) {
            hitAny = true;
            g.progress += boost;
            if (g.progress >= 1.0) {
                collectGrain(i);
            }
        }
    }

    if (hitAny) {
        sound.playTick();
    }
}

canvas.addEventListener('pointermove', (e) => {
    updatePointerPos(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
    updatePointerPos(e.clientX, e.clientY);
    triggerManualClick();
});

canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
});

// Canvasのリサイズ処理（高DPI対応・親コンテナのFlex領域に厳密フィット）
function resizeCanvas() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvasWidth = Math.max(100, rect.width);
    canvasHeight = Math.max(100, rect.height);

    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 画面外に出た米粒を内側に収める
    grains.forEach(g => {
        g.x = Math.max(24, Math.min(canvasWidth - 24, g.x));
        g.y = Math.max(24, Math.min(canvasHeight - 24, g.y));
    });
}

window.addEventListener('resize', resizeCanvas);
if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    new ResizeObserver(() => resizeCanvas()).observe(canvas.parentElement);
}

// 茶碗エリアの座標を取得（右下に配置）
function getBowlPosition() {
    const radius = Math.min(canvasWidth, canvasHeight) * 0.17;
    const clampedR = Math.max(36, Math.min(68, radius));
    return {
        x: canvasWidth - clampedR - 18,
        y: canvasHeight - clampedR - 18,
        r: clampedR
    };
}

// 米粒を1つスポーンさせる
function spawnGrain(forceCenter = false) {
    if (canvasWidth <= 0 || canvasHeight <= 0) return;

    const bowl = getBowlPosition();
    let x, y;
    let attempts = 0;

    do {
        if (forceCenter) {
            x = canvasWidth * 0.45 + (Math.random() - 0.5) * 80;
            y = canvasHeight * 0.48 + (Math.random() - 0.5) * 80;
        } else {
            const margin = 28;
            x = margin + Math.random() * Math.max(20, canvasWidth - margin * 2);
            y = margin + Math.random() * Math.max(20, canvasHeight - margin * 2);
        }
        attempts++;
        // 茶碗と重なりすぎないように避ける
        const distToBowl = Math.hypot(x - bowl.x, y - bowl.y);
        if (distToBowl > bowl.r + 22 || attempts > 15) break;
    } while (true);

    grains.push({
        x,
        y,
        angle: Math.random() * Math.PI * 2,
        progress: 0, // 0.0 〜 1.0（1.0で拾い完了）
        scale: 0.1,  // 出現アニメーション用
        hovered: false,
        golden: Math.random() < getGoldenChance() // 黄金米判定（ボーナス5倍）
    });
}

// ポップアップテキスト追加
function addFloatingText(x, y, text, color = '#fcfaf2', size = 15) {
    floatingTexts.push({
        x,
        y,
        text,
        color,
        size,
        alpha: 1.0,
        vy: -42
    });
}

// パーティクル生成
function spawnParticles(x, y, color = '#fff8dc', count = 6) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const speed = 35 + Math.random() * 55;
        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1.0,
            color,
            size: 2 + Math.random() * 2.5
        });
    }
}

// 米粒回収時の処理
function collectGrain(index) {
    const g = grains[index];
    if (!g) return;

    const mult = getPickupMultiplier();
    const bonus = g.golden ? getGoldenBonusMultiplier() : 1;
    const gained = mult * bonus;

    state.rice += gained;
    state.totalRice += gained;
    state.allTimeRice += gained;
    state.manualPickups += 1;
    if (g.golden) {
        state.goldenPickups = (state.goldenPickups || 0) + 1;
    }

    comboCount++;
    comboResetTimer = 1.5;

    sound.playPickup(comboCount);

    const label = g.golden ? `✨黄金米 +${formatNumber(gained)}粒!` : `+${formatNumber(gained)}粒`;
    const color = g.golden ? '#ffd700' : '#ffffff';
    addFloatingText(g.x, g.y - 10, label, color, g.golden ? 17 : 15);
    spawnParticles(g.x, g.y, g.golden ? '#ffd700' : '#fffdf5', g.golden ? 14 : 6);

    // チュートリアルヒントを最初の1粒拾ったら薄くする
    if (state.totalRice >= 1) {
        const hint = document.getElementById('tutorial-hint');
        if (hint) hint.style.opacity = '0';
    }

    grains.splice(index, 1);

    // フィールドの米粒がゼロになったらすぐ次の1粒を落とす
    if (grains.length === 0) {
        spawnGrain(false);
    }

    checkAchievements();
    updateUI();
}

// プレステージ（種籾の継承）実行処理
function performPrestige() {
    const gainedSeeds = calculatePendingSeeds();
    if (gainedSeeds <= 0) return;

    state.seeds += gainedSeeds;
    state.prestigeCount += 1;

    // 種籾の永続特典（初期米粒・初期スキル）を適用して周回データをリセット
    const startRiceLv = state.prestigeUpgrades.inheritedRice || 0;
    const startRice = startRiceLv === 0 ? 0 : Math.floor(25 * Math.pow(3.2, startRiceLv - 1));
    const startSpeedLv = state.prestigeUpgrades.inheritedSkill || 0;

    state.rice = startRice;
    state.totalRice = startRice;
    state.allTimeRice = Math.max(state.allTimeRice, startRice);

    state.upgrades = {
        speed: startSpeedLv,
        radius: 0,
        weight: 0,
        goldenLuck: 0,
        clickPower: 0,
        spawnRate: 0
    };

    state.helpers = {
        autoCursor: 0,
        sparrow: 0,
        chopsticks: 0,
        kobito: 0,
        roomba: 0,
        paddy: 0,
        mill: 0,
        galaxy: 0
    };

    // フィールド上の米粒もリフレッシュ
    grains = [];
    spawnGrain(true);
    for (let i = 0; i < 4; i++) {
        spawnGrain(false);
    }

    sound.playUpgrade();
    showToast(`🌱 種籾を継承しました！（黄金の種籾 +${formatNumber(gainedSeeds)}粒）`);

    checkAchievements();
    saveGame(false);
    renderShop();
    updateUI();
}

// 実績解除チェック
function checkAchievements() {
    let newlyUnlocked = false;
    for (const ach of ACHIEVEMENT_DEFS) {
        if (!state.unlockedAchievements.includes(ach.id) && ach.check(state)) {
            state.unlockedAchievements.push(ach.id);
            newlyUnlocked = true;
            showToast(`🏆 実績解除「${ach.name}」！`);
        }
    }
    if (newlyUnlocked && state.activeTab === 'achievements') {
        renderShop();
    }
}

// --- 描画関数群 ---

// 畳と和風お盆の背景描画
function drawBackground() {
    // 畳ベース色
    ctx.fillStyle = '#b9c490';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 畳のい草の横縞テクスチャ
    ctx.fillStyle = 'rgba(92, 108, 52, 0.12)';
    for (let y = 0; y < canvasHeight; y += 6) {
        ctx.fillRect(0, y, canvasWidth, 2);
    }

    // 畳の縁（へり）を上下に描画
    const borderH = 14;
    ctx.fillStyle = '#2f4538';
    ctx.fillRect(0, 0, canvasWidth, borderH);
    ctx.fillRect(0, canvasHeight - borderH, canvasWidth, borderH);

    // 畳縁の金糸模様
    ctx.strokeStyle = 'rgba(212, 163, 56, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, borderH / 2);
    ctx.lineTo(canvasWidth, borderH / 2);
    ctx.moveTo(0, canvasHeight - borderH / 2);
    ctx.lineTo(canvasWidth, canvasHeight - borderH / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 柔らかな光のビネット効果
    const grad = ctx.createRadialGradient(
        canvasWidth * 0.5, canvasHeight * 0.5, canvasWidth * 0.15,
        canvasWidth * 0.5, canvasHeight * 0.5, canvasWidth * 0.75
    );
    grad.addColorStop(0, 'rgba(255, 252, 240, 0.18)');
    grad.addColorStop(1, 'rgba(42, 34, 20, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
}

// 右下の「お茶碗」を描画（累計米粒数で中身が進化）
function drawRiceBowl() {
    const { x, y, r } = getBowlPosition();

    ctx.save();
    ctx.translate(x, y);

    // お茶碗の影
    ctx.fillStyle = 'rgba(35, 25, 15, 0.25)';
    ctx.beginPath();
    ctx.ellipse(4, 8, r * 0.95, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    // お茶碗の外枠（陶器・藍色と白の和風デザイン）
    const bowlGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
    bowlGrad.addColorStop(0, '#ffffff');
    bowlGrad.addColorStop(0.75, '#e8eceb');
    bowlGrad.addColorStop(1, '#b8c4c2');

    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 藍色の縁取り模様
    ctx.strokeStyle = '#2c4c6e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.stroke();

    // 茶碗の内側の底
    ctx.fillStyle = '#d8dfde';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // 米粒の量に応じたご飯の盛り付け描画
    const total = state.totalRice;
    if (total > 0) {
        // ご飯の塊の半径（1粒から山盛りまで段階的に拡大）
        let fillRatio = 0;
        if (total < 10) fillRatio = 0.15 + (total / 10) * 0.15;
        else if (total < 100) fillRatio = 0.30 + (total / 100) * 0.20;
        else if (total < 6500) fillRatio = 0.50 + (total / 6500) * 0.25;
        else fillRatio = 0.78;

        const riceR = r * fillRatio;

        // 白米のベース
        const riceGrad = ctx.createRadialGradient(-riceR * 0.25, -riceR * 0.25, 2, 0, 0, riceR);
        riceGrad.addColorStop(0, '#ffffff');
        riceGrad.addColorStop(0.8, '#f7f5eb');
        riceGrad.addColorStop(1, '#dfd9c5');

        ctx.fillStyle = riceGrad;
        ctx.beginPath();
        ctx.arc(0, 0, riceR, 0, Math.PI * 2);
        ctx.fill();

        // ご飯の粒々テクスチャをいくつか描く
        ctx.fillStyle = 'rgba(210, 200, 175, 0.55)';
        const dots = Math.min(28, Math.floor(total));
        for (let i = 0; i < dots; i++) {
            const a = i * 2.39996; // 黄金角配置
            const d = Math.sqrt(i / dots) * (riceR * 0.75);
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 3.2, 1.8, a, 0, Math.PI * 2);
            ctx.fill();
        }

        // 1俵（260万粒）以上で黄金の輝きオーラ
        if (total >= 2600000) {
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.8)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // ラベル
    ctx.fillStyle = 'rgba(74, 53, 37, 0.85)';
    ctx.font = 'bold 11px "Zen Maru Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('お茶碗', 0, r + 15);

    ctx.restore();
}

// 米粒1つを描画
function drawGrain(g) {
    ctx.save();
    ctx.translate(g.x, g.y);

    // ホバー中は少し大きく強調
    const s = g.scale * (g.hovered ? 1.25 : 1.0);
    ctx.scale(s, s);

    // 拾い進行ゲージ（円形プログレスバー）
    if (g.progress > 0 || g.hovered) {
        const ringR = 17;
        // 背景リング
        ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // 進行リング
        if (g.progress > 0) {
            ctx.strokeStyle = g.golden ? '#f59e0b' : '#b83b2b';
            ctx.lineWidth = 3.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, g.progress));
            ctx.stroke();
        }
    }

    // 米粒本体を回転させて描画
    ctx.rotate(g.angle);

    // 米粒の影
    ctx.fillStyle = 'rgba(45, 38, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(1.5, 2.5, 7.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 米粒のグラデーション（艶やかな白米 or 金色米）
    const grad = ctx.createRadialGradient(-2, -1.5, 1, 0, 0, 8);
    if (g.golden) {
        grad.addColorStop(0, '#fffbeb');
        grad.addColorStop(0.5, '#fbbf24');
        grad.addColorStop(1, '#b45309');
    } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.65, '#f9f6ec');
        grad.addColorStop(1, '#dcd4be');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 米粒のハイライト（艶）
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-2, -1.2, 3.2, 1.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// カスタムカーソル（指先・道具と拾い範囲リング）を描画
function drawCustomCursor() {
    if (!pointer.active) return;

    const radius = getCursorRadius();
    const tool = getToolInfo();

    ctx.save();
    ctx.translate(pointer.x, pointer.y);

    // 拾い有効範囲の円
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.75)';
    ctx.fillStyle = 'rgba(255, 250, 235, 0.12)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    // 中心点
    ctx.fillStyle = '#b83b2b';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    // 道具アイコン（右下に少しずらして表示）
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 4;
    ctx.fillText(tool.icon, 6, 4);

    ctx.restore();
}

// --- メイン更新ループ ---
function update(dt) {
    // 1. 米粒のスポーン管理
    const maxGrains = getMaxGrains();
    if (grains.length < maxGrains) {
        spawnTimer += dt;
        const interval = getSpawnInterval();
        if (spawnTimer >= interval) {
            spawnTimer = 0;
            spawnGrain(false);
        }
    }

    // 2. 米粒のアニメーション＆カーソル判定
    const radius = getCursorRadius();
    const duration = getPickupDuration();
    const progressSpeed = 1.0 / duration; // 1秒あたりの進行度（最初は 1/10 = 0.1/秒）

    for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i];

        // 出現スケールアニメーション
        if (g.scale < 1.0) {
            g.scale = Math.min(1.0, g.scale + dt * 4.5);
        }

        // カーソルとの距離判定
        if (pointer.active) {
            const dist = Math.hypot(g.x - pointer.x, g.y - pointer.y);
            if (dist <= radius + 6) {
                g.hovered = true;
                g.progress += progressSpeed * dt;
                if (g.progress >= 1.0) {
                    collectGrain(i);
                    continue;
                }
            } else {
                g.hovered = false;
                // カーソルを外すとゆっくりゲージが戻る（ただし少し猶予を持たせる）
                if (g.progress > 0) {
                    g.progress = Math.max(0, g.progress - dt * 0.12);
                }
            }
        } else {
            g.hovered = false;
        }
    }

    // 3. 自動生産（仲間・施設）の加算
    const rps = getTotalRps();
    if (rps > 0) {
        rpsAccumulator += rps * dt;
        if (rpsAccumulator >= 0.1) {
            const gained = rpsAccumulator;
            rpsAccumulator = 0;
            state.rice += gained;
            state.totalRice += gained;
            state.allTimeRice += gained;
        }
    }

    // 4. コンボリセットタイマー
    if (comboResetTimer > 0) {
        comboResetTimer -= dt;
        if (comboResetTimer <= 0) {
            comboCount = 0;
        }
    }

    // 5. フローティングテキスト更新
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.alpha -= dt * 0.95;
        if (ft.alpha <= 0) {
            floatingTexts.splice(i, 1);
        }
    }

    // 6. パーティクル更新
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt * 2.2;
        if (!p.isRing) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 120 * dt; // 軽い重力
        }
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// --- メイン描画ループ ---
function render() {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    drawBackground();
    drawRiceBowl();

    // 米粒を描画
    for (const g of grains) {
        drawGrain(g);
    }

    // パーティクル描画
    for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        if (p.isRing) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.maxR * (1.15 - p.life * 0.4), 0, Math.PI * 2);
            ctx.stroke();
        } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // フローティングテキスト描画
    for (const ft of floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = `bold ${ft.size}px "Zen Maru Gothic", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(42, 28, 16, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }

    drawCustomCursor();
}

// --- UI＆ショップ更新 ---
function renderShop() {
    const container = document.getElementById('shop-list');
    container.innerHTML = '';

    if (state.activeTab === 'upgrades') {
        UPGRADE_DEFS.forEach(def => {
            const lv = state.upgrades[def.id] || 0;
            const isMax = lv >= def.maxLevel;
            const cost = getUpgradeCost(def);
            const canAfford = !isMax && state.rice >= cost;

            const card = document.createElement('div');
            card.className = 'bg-[#f4eee1] border border-[#d4c4a8] rounded-xl p-2.5 sm:p-3 flex items-center justify-between gap-2.5 transition';
            card.innerHTML = `
            <div class="flex items-start gap-2.5 min-w-0">
              <div class="text-xl sm:text-2xl bg-[#e6dac3] w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0 border border-[#cbb998]">
                ${def.icon}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-bold text-xs sm:text-sm text-[#3a2618]">${def.name}</span>
                  <span class="text-[10px] sm:text-[11px] bg-[#dfd2b8] text-[#4a3525] px-1.5 py-0.2 rounded font-bold">Lv.${lv}/${def.maxLevel}</span>
                </div>
                <p class="text-[11px] text-[#6b4c35] leading-snug mt-0.5">${def.desc}</p>
                <p class="text-[11px] font-bold text-[#b83b2b] mt-1">${def.getEffectText(lv)}</p>
              </div>
            </div>
            <button data-type="upgrade" data-id="${def.id}" ${canAfford ? '' : 'disabled'}
              class="wa-btn shrink-0 px-2.5 sm:px-3 py-2 rounded-xl font-bold text-xs text-white ${isMax ? 'bg-[#7c6f64]' : 'bg-[#4a3525] hover:bg-[#5e4430]'} min-w-[78px] sm:min-w-[84px] text-center">
              ${isMax ? '極み達成' : `${formatNumber(cost)} 粒`}
            </button>
          `;
            container.appendChild(card);
        });
    } else if (state.activeTab === 'helpers') {
        HELPER_DEFS.forEach(def => {
            const count = state.helpers[def.id] || 0;
            const cost = getHelperCost(def);
            const canAfford = state.rice >= cost;
            const weightBonus = 1 + state.upgrades.weight * 0.08;
            const unitRps = def.baseRps * weightBonus * getPrestigeMultiplier();

            const card = document.createElement('div');
            card.className = 'bg-[#f4eee1] border border-[#d4c4a8] rounded-xl p-2.5 sm:p-3 flex items-center justify-between gap-2.5 transition';
            card.innerHTML = `
            <div class="flex items-start gap-2.5 min-w-0">
              <div class="text-xl sm:text-2xl bg-[#e6dac3] w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0 border border-[#cbb998]">
                ${def.icon}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-bold text-xs sm:text-sm text-[#3a2618]">${def.name}</span>
                  <span class="text-[10px] sm:text-[11px] bg-[#4a3525] text-[#fcfaf2] px-2 py-0.2 rounded-full font-bold">${count}</span>
                </div>
                <p class="text-[11px] text-[#6b4c35] leading-snug mt-0.5">${def.desc}</p>
                <p class="text-[11px] font-bold text-[#2f6f4e] mt-1">+${unitRps < 10 ? unitRps.toFixed(1) : formatNumber(unitRps)} 粒/秒 (計 ${(unitRps * count) < 10 ? (unitRps * count).toFixed(1) : formatNumber(unitRps * count)}/秒)</p>
              </div>
            </div>
            <button data-type="helper" data-id="${def.id}" ${canAfford ? '' : 'disabled'}
              class="wa-btn shrink-0 px-2.5 sm:px-3 py-2 rounded-xl font-bold text-xs text-white bg-[#2f6f4e] hover:bg-[#39825c] min-w-[78px] sm:min-w-[84px] text-center">
              ${formatNumber(cost)} 粒
            </button>
          `;
            container.appendChild(card);
        });
    } else if (state.activeTab === 'prestige') {
        const pendingSeeds = calculatePendingSeeds();
        const nextReq = getNextSeedRequirement(pendingSeeds);
        const remainRice = Math.max(0, nextReq - state.totalRice);
        const curMult = getPrestigeMultiplier();
        const nextMult = getPrestigeMultiplier(state.seeds + pendingSeeds);

        // 種籾継承メインカード
        const prestigeCard = document.createElement('div');
        prestigeCard.className = 'bg-gradient-to-br from-[#fcf6e3] to-[#f2e4c1] border-2 border-[#d4a338] rounded-xl p-3 space-y-2.5 shadow-xs';
        prestigeCard.innerHTML = `
          <div class="flex items-center justify-between gap-2 border-b border-[#d4c4a8] pb-2">
            <div>
              <div class="font-mincho font-extrabold text-sm sm:text-base text-[#3a2618] flex items-center gap-1.5">
                <span>🌱</span>
                <span>種籾（たねもみ）の継承</span>
              </div>
              <p class="text-[11px] text-[#6b4c35] mt-0.5">周回をリセットし、永続ボーナスを持つ黄金の種籾を獲得します</p>
            </div>
            <div class="text-right shrink-0 bg-[#4a3525] text-[#fcfaf2] px-2.5 py-1 rounded-lg">
              <div class="text-[10px] text-[#d8cbb8]">所持種籾</div>
              <div class="font-mincho font-bold text-sm sm:text-base text-[#ffd700]">${formatNumber(state.seeds)} 粒</div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 text-xs bg-[#fcfaf2]/80 rounded-lg p-2 border border-[#dfd2b8]">
            <div>
              <div class="text-[10px] text-[#7c583a]">現在の永続倍率</div>
              <div class="font-bold text-sm text-[#b83b2b]">×${curMult.toFixed(2)} 倍</div>
            </div>
            <div>
              <div class="text-[10px] text-[#7c583a]">継承後の永続倍率</div>
              <div class="font-bold text-sm text-[#2f6f4e]">×${nextMult.toFixed(2)} 倍</div>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-0.5">
            <div class="text-[11px] text-[#5c4028] min-w-0">
              ${pendingSeeds > 0
                ? `今すぐ転生で <strong class="text-[#b45309] text-xs">+${formatNumber(pendingSeeds)} 粒</strong> 獲得！<br><span class="text-[10px] text-[#7c583a]">次の種籾まであと ${formatNumber(remainRice)} 粒</span>`
                : `転生には今周回の累計収穫 <strong class="text-[#b83b2b]">1合 (6,500粒)</strong> が必要です<br><span class="text-[10px] text-[#7c583a]">あと ${formatNumber(remainRice)} 粒で継承可能</span>`
            }
            </div>
            <button id="btn-open-prestige" ${pendingSeeds > 0 ? '' : 'disabled'}
              class="wa-btn shrink-0 px-3 py-2 rounded-xl font-bold text-xs text-white bg-[#b45309] hover:bg-[#92400e] min-w-[92px] text-center shadow-xs">
              ${pendingSeeds > 0 ? `継承 (+${formatNumber(pendingSeeds)})` : '1合で解放'}
            </button>
          </div>
        `;
        container.appendChild(prestigeCard);

        // 種籾専用強化リスト見出し
        const subHeader = document.createElement('div');
        subHeader.className = 'text-[11px] font-bold text-[#7c583a] px-1 pt-1 flex justify-between items-center';
        subHeader.innerHTML = `
          <span>✨ 種籾の永続強化（転生しても維持されます）</span>
          <span>継承回数: ${state.prestigeCount}回</span>
        `;
        container.appendChild(subHeader);

        // 種籾専用アップグレード項目
        PRESTIGE_UPGRADE_DEFS.forEach(def => {
            const lv = state.prestigeUpgrades[def.id] || 0;
            const isMax = lv >= def.maxLevel;
            const cost = getPrestigeUpgradeCost(def);
            const canAfford = !isMax && state.seeds >= cost;

            const card = document.createElement('div');
            card.className = 'bg-[#f4eee1] border border-[#d4c4a8] rounded-xl p-2.5 sm:p-3 flex items-center justify-between gap-2.5 transition';
            card.innerHTML = `
            <div class="flex items-start gap-2.5 min-w-0">
              <div class="text-xl sm:text-2xl bg-[#f5e6c4] w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0 border border-[#d4a338]">
                ${def.icon}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-bold text-xs sm:text-sm text-[#3a2618]">${def.name}</span>
                  <span class="text-[10px] sm:text-[11px] bg-[#dfd2b8] text-[#4a3525] px-1.5 py-0.2 rounded font-bold">Lv.${lv}/${def.maxLevel}</span>
                </div>
                <p class="text-[11px] text-[#6b4c35] leading-snug mt-0.5">${def.desc}</p>
                <p class="text-[11px] font-bold text-[#b45309] mt-1">${def.getEffectText(lv)}</p>
              </div>
            </div>
            <button data-type="prestigeUpgrade" data-id="${def.id}" ${canAfford ? '' : 'disabled'}
              class="wa-btn shrink-0 px-2.5 sm:px-3 py-2 rounded-xl font-bold text-xs text-white ${isMax ? 'bg-[#7c6f64]' : 'bg-[#92400e] hover:bg-[#78350f]'} min-w-[78px] sm:min-w-[84px] text-center">
              ${isMax ? '極み達成' : `🌱 ${formatNumber(cost)}`}
            </button>
          `;
            container.appendChild(card);
        });
    } else if (state.activeTab === 'achievements') {
        const unlockedCount = state.unlockedAchievements.length;
        const unitInfo = formatRiceUnit(state.totalRice);
        const rps = getTotalRps();

        // 統計サマリーカード
        const statsBox = document.createElement('div');
        statsBox.className = 'bg-[#efe8d8] border border-[#d4c4a8] rounded-xl p-3 space-y-1.5 text-xs';
        statsBox.innerHTML = `
          <div class="font-mincho font-bold text-sm text-[#3a2618] border-b border-[#d4c4a8] pb-1 flex justify-between">
            <span>📜 収穫の記録</span>
            <span class="text-[#b83b2b]">実績 ${unlockedCount} / ${ACHIEVEMENT_DEFS.length}</span>
          </div>
          <div class="flex justify-between"><span class="text-[#7c583a]">今周回の累計米:</span><span class="font-bold">${formatNumber(state.totalRice)} 粒</span></div>
          <div class="flex justify-between"><span class="text-[#7c583a]">全周回の通算米:</span><span class="font-bold">${formatNumber(state.allTimeRice)} 粒</span></div>
          <div class="flex justify-between"><span class="text-[#7c583a]">種籾継承回数 / 倍率:</span><span class="font-bold text-[#b45309]">${state.prestigeCount}回 (×${getPrestigeMultiplier().toFixed(2)})</span></div>
          <div class="flex justify-between"><span class="text-[#7c583a]">お茶碗ランク:</span><span class="font-bold">${unitInfo.badge}</span></div>
          <div class="flex justify-between"><span class="text-[#7c583a]">自動収穫速度:</span><span class="font-bold text-[#2f6f4e]">${rps < 10 ? rps.toFixed(1) : formatNumber(rps)} 粒/秒</span></div>
          <div class="flex justify-between"><span class="text-[#7c583a]">手拾い拾得数:</span><span class="font-bold">${formatNumber(state.manualPickups)} 回 (黄金米 ${formatNumber(state.goldenPickups || 0)} 粒)</span></div>
          <div class="flex justify-between"><span class="text-[#7c583a]">黄金米出現率:</span><span class="font-bold text-[#b45309]">${(getGoldenChance() * 100).toFixed(1)}% (${getGoldenBonusMultiplier()}倍ボーナス)</span></div>
        `;
        container.appendChild(statsBox);

        // 実績一覧
        ACHIEVEMENT_DEFS.forEach(ach => {
            const isUnlocked = state.unlockedAchievements.includes(ach.id);
            const card = document.createElement('div');
            card.className = `border rounded-xl p-2.5 flex items-center gap-2.5 ${isUnlocked ? 'bg-[#fcf8ec] border-[#d4a338]' : 'bg-[#ebe4d5]/60 border-[#d4c4a8] opacity-65'}`;
            card.innerHTML = `
            <div class="text-xl w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isUnlocked ? 'bg-[#f7e7b4] border border-[#d4a338]' : 'bg-[#dcd3c1]'}">
              ${isUnlocked ? ach.icon : '🔒'}
            </div>
            <div class="min-w-0">
              <div class="font-bold text-xs sm:text-sm ${isUnlocked ? 'text-[#3a2618]' : 'text-[#7c6f64]'}">${ach.name}</div>
              <p class="text-[11px] text-[#6b4c35] leading-snug">${ach.desc}</p>
            </div>
          `;
            container.appendChild(card);
        });
    }
}

// 数値・ボタン状態の軽量更新（毎フレーム〜高頻度呼び出し用）
function updateUI() {
    document.getElementById('rice-count').textContent = formatNumber(state.rice);
    document.getElementById('total-rice-display').textContent = formatNumber(state.totalRice);
    document.getElementById('manual-count-display').textContent = formatNumber(state.manualPickups);

    const unitInfo = formatRiceUnit(state.rice);
    document.getElementById('unit-conversion').textContent = unitInfo.text;
    document.getElementById('unit-badge').textContent = unitInfo.badge;

    const rps = getTotalRps();
    document.getElementById('rps-display').textContent = `自動: ${rps < 10 ? rps.toFixed(1) : formatNumber(rps)} 粒/秒`;

    const tool = getToolInfo();
    document.getElementById('tool-name').textContent = `${tool.icon} ${tool.name}`;
    document.getElementById('pickup-time-display').textContent = `${getPickupDuration().toFixed(2)} 秒/粒`;
    document.getElementById('pickup-mult-display').textContent = `×${formatNumber(getPickupMultiplier())} 粒`;

    // 種籾倍率バッジ＆タブ通知ドットの更新
    const seedBadge = document.getElementById('seed-bonus-display');
    if (seedBadge) {
        if (state.seeds > 0 || state.prestigeCount > 0) {
            seedBadge.classList.remove('hidden');
            seedBadge.textContent = `🌱 種籾倍率: ×${getPrestigeMultiplier().toFixed(2)}`;
        } else {
            seedBadge.classList.add('hidden');
        }
    }

    const pendingSeeds = calculatePendingSeeds();
    const prestigeDot = document.getElementById('prestige-dot');
    if (prestigeDot) {
        if (pendingSeeds > 0) prestigeDot.classList.remove('hidden');
        else prestigeDot.classList.add('hidden');
    }

    // ショップ内のボタン有効/無効だけを高速更新
    const buttons = document.querySelectorAll('#shop-list button[data-id]');
    buttons.forEach(btn => {
        const type = btn.dataset.type;
        const id = btn.dataset.id;
        if (type === 'upgrade') {
            const def = UPGRADE_DEFS.find(d => d.id === id);
            const lv = state.upgrades[id] || 0;
            if (lv >= def.maxLevel) {
                btn.disabled = true;
            } else {
                btn.disabled = state.rice < getUpgradeCost(def);
            }
        } else if (type === 'helper') {
            const def = HELPER_DEFS.find(d => d.id === id);
            btn.disabled = state.rice < getHelperCost(def);
        } else if (type === 'prestigeUpgrade') {
            const def = PRESTIGE_UPGRADE_DEFS.find(d => d.id === id);
            const lv = state.prestigeUpgrades[id] || 0;
            if (lv >= def.maxLevel) {
                btn.disabled = true;
            } else {
                btn.disabled = state.seeds < getPrestigeUpgradeCost(def);
            }
        }
    });

    const prestigeBtn = document.getElementById('btn-open-prestige');
    if (prestigeBtn) {
        prestigeBtn.disabled = pendingSeeds <= 0;
        prestigeBtn.textContent = pendingSeeds > 0 ? `継承 (+${formatNumber(pendingSeeds)})` : '1合で解放';
    }
}

// ショップ購入イベント（イベント委譲）
document.getElementById('shop-list').addEventListener('click', (e) => {
    if (e.target.closest('#btn-open-prestige')) {
        const pending = calculatePendingSeeds();
        if (pending <= 0) return;
        document.getElementById('modal-gain-seeds').textContent = formatNumber(pending);
        document.getElementById('modal-next-mult').textContent = `×${getPrestigeMultiplier(state.seeds + pending).toFixed(2)}`;
        const modal = document.getElementById('prestige-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        return;
    }

    const btn = e.target.closest('button[data-id]');
    if (!btn || btn.disabled) return;

    const type = btn.dataset.type;
    const id = btn.dataset.id;

    if (type === 'upgrade') {
        const def = UPGRADE_DEFS.find(d => d.id === id);
        const lv = state.upgrades[id] || 0;
        const cost = getUpgradeCost(def);
        if (lv < def.maxLevel && state.rice >= cost) {
            state.rice -= cost;
            state.upgrades[id] = lv + 1;
            sound.playUpgrade();
            showToast(`✨「${def.name}」が Lv.${lv + 1} になりました！`);
            renderShop();
            updateUI();
        }
    } else if (type === 'helper') {
        const def = HELPER_DEFS.find(d => d.id === id);
        const cost = getHelperCost(def);
        if (state.rice >= cost) {
            state.rice -= cost;
            state.helpers[id] = (state.helpers[id] || 0) + 1;
            sound.playUpgrade();
            if (state.helpers[id] === 1) {
                showToast(`🌾 新しい仲間「${def.name}」が加わりました！`);
            }
            renderShop();
            updateUI();
        }
    } else if (type === 'prestigeUpgrade') {
        const def = PRESTIGE_UPGRADE_DEFS.find(d => d.id === id);
        const lv = state.prestigeUpgrades[id] || 0;
        const cost = getPrestigeUpgradeCost(def);
        if (lv < def.maxLevel && state.seeds >= cost) {
            state.seeds -= cost;
            state.prestigeUpgrades[id] = lv + 1;
            sound.playUpgrade();
            showToast(`🌱 種籾強化「${def.name}」が Lv.${lv + 1} になりました！`);
            renderShop();
            updateUI();
        }
    }
});

// タブ切り替えイベント
function switchTab(tabName) {
    state.activeTab = tabName;
    const tabs = {
        upgrades: document.getElementById('tab-upgrades'),
        helpers: document.getElementById('tab-helpers'),
        prestige: document.getElementById('tab-prestige'),
        achievements: document.getElementById('tab-achievements')
    };
    Object.entries(tabs).forEach(([key, el]) => {
        if (!el) return;
        if (key === tabName) {
            el.classList.add('tab-active');
            el.classList.remove('text-[#4a3525]', 'hover:bg-[#dfd2b8]');
        } else {
            el.classList.remove('tab-active');
            el.classList.add('text-[#4a3525]', 'hover:bg-[#dfd2b8]');
        }
    });
    const list = document.getElementById('shop-list');
    if (list) list.scrollTop = 0;
    renderShop();
    updateUI();
}

document.getElementById('tab-upgrades').addEventListener('click', () => switchTab('upgrades'));
document.getElementById('tab-helpers').addEventListener('click', () => switchTab('helpers'));
document.getElementById('tab-prestige').addEventListener('click', () => switchTab('prestige'));
document.getElementById('tab-achievements').addEventListener('click', () => switchTab('achievements'));

// トースト通知表示
function showToast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast-anim bg-[#4a3525]/95 text-[#fcfaf2] border border-[#d4a338] px-4 py-1.5 rounded-full text-xs font-bold shadow-lg text-center';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
        el.remove();
    }, 2900);
}

// --- セーブ・ロード・リセット ---
function syncSoundUI() {
    // 効果音UI同期
    const isSilent = sound.isSilent();
    const pct = Math.round(sound.volume * 100);
    const iconEl = document.getElementById('sound-icon');
    const labelEl = document.getElementById('sound-label');
    const sliderEl = document.getElementById('volume-slider');
    const valEl = document.getElementById('volume-value');

    if (iconEl) {
        if (isSilent) iconEl.textContent = '🔇';
        else if (pct < 40) iconEl.textContent = '🔉';
        else iconEl.textContent = '🔊';
    }
    if (labelEl) {
        labelEl.textContent = isSilent ? '消音' : '効果音';
    }
    if (sliderEl) {
        sliderEl.value = isSilent ? 0 : pct;
    }
    if (valEl) {
        valEl.textContent = `${isSilent ? 0 : pct}%`;
    }

    // BGM UI同期
    const bgmSilent = bgm.isSilent();
    const bgmPct = Math.round(bgm.volume * 100);
    const bgmIconEl = document.getElementById('bgm-icon');
    const bgmLabelEl = document.getElementById('bgm-label');
    const bgmSliderEl = document.getElementById('bgm-slider');
    const bgmValEl = document.getElementById('bgm-value');

    if (bgmIconEl) {
        bgmIconEl.textContent = bgmSilent ? '🔕' : '🎵';
    }
    if (bgmLabelEl) {
        bgmLabelEl.textContent = bgmSilent ? 'BGM消' : 'BGM';
    }
    if (bgmSliderEl) {
        bgmSliderEl.value = bgmSilent ? 0 : bgmPct;
    }
    if (bgmValEl) {
        bgmValEl.textContent = `${bgmSilent ? 0 : bgmPct}%`;
    }
}

function saveGame(manual = false) {
    try {
        state.lastTick = Date.now();
        state.soundSettings = {
            muted: sound.muted,
            volume: sound.volume
        };
        state.bgmSettings = {
            muted: bgm.muted,
            volume: bgm.volume
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        if (manual) {
            showToast('💾 現在の収穫状況を記録しました');
        }
    } catch (err) {
        console.error('Save failed:', err);
    }
}

function loadGame() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);

        state.rice = parsed.rice || 0;
        state.totalRice = parsed.totalRice || 0;
        state.allTimeRice = parsed.allTimeRice || state.totalRice;
        state.manualPickups = parsed.manualPickups || 0;
        state.goldenPickups = parsed.goldenPickups || 0;
        state.seeds = parsed.seeds || 0;
        state.prestigeCount = parsed.prestigeCount || 0;
        if (parsed.upgrades) {
            Object.assign(state.upgrades, parsed.upgrades);
        }
        if (parsed.prestigeUpgrades) {
            Object.assign(state.prestigeUpgrades, parsed.prestigeUpgrades);
        }
        if (parsed.helpers) {
            Object.assign(state.helpers, parsed.helpers);
        }
        if (Array.isArray(parsed.unlockedAchievements)) {
            state.unlockedAchievements = parsed.unlockedAchievements;
        }
        if (parsed.soundSettings) {
            if (typeof parsed.soundSettings.volume === 'number') {
                sound.volume = Math.max(0, Math.min(1, parsed.soundSettings.volume));
            }
            if (typeof parsed.soundSettings.muted === 'boolean') {
                sound.muted = parsed.soundSettings.muted;
            }
            state.soundSettings = { muted: sound.muted, volume: sound.volume };
        }
        if (parsed.bgmSettings) {
            if (typeof parsed.bgmSettings.volume === 'number') {
                bgm.volume = Math.max(0, Math.min(1, parsed.bgmSettings.volume));
            }
            if (typeof parsed.bgmSettings.muted === 'boolean') {
                bgm.muted = parsed.bgmSettings.muted;
            }
            state.bgmSettings = { muted: bgm.muted, volume: bgm.volume };
        }

        // オフライン放置報酬の計算（最大12時間分）
        if (parsed.lastTick) {
            const elapsedSec = Math.min(43200, Math.max(0, (Date.now() - parsed.lastTick) / 1000));
            const rps = getTotalRps();
            if (elapsedSec > 10 && rps > 0) {
                const offlineGain = Math.floor(elapsedSec * rps);
                if (offlineGain > 0) {
                    state.rice += offlineGain;
                    state.totalRice += offlineGain;
                    state.allTimeRice += offlineGain;
                    setTimeout(() => {
                        showToast(`🌾 留守の間に仲間たちが ${formatNumber(offlineGain)} 粒集めておきました！`);
                    }, 600);
                }
            }
        }
    } catch (err) {
        console.error('Load failed:', err);
    }
}

// ヘッダーボタン制御
document.getElementById('btn-bgm').addEventListener('click', () => {
    bgm.toggleMute();
    syncSoundUI();
    saveGame(false);
});

const bgmSlider = document.getElementById('bgm-slider');
bgmSlider.addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    bgm.setVolume(val);
    syncSoundUI();
});
bgmSlider.addEventListener('change', () => {
    saveGame(false);
});

document.getElementById('btn-sound').addEventListener('click', () => {
    sound.toggleMute();
    syncSoundUI();
    if (!sound.isSilent()) {
        sound.playTick();
    }
    saveGame(false);
});

const volumeSlider = document.getElementById('volume-slider');
volumeSlider.addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    sound.setVolume(val);
    syncSoundUI();
});
volumeSlider.addEventListener('change', () => {
    if (!sound.isSilent()) {
        sound.playTick();
    }
    saveGame(false);
});

document.getElementById('btn-save').addEventListener('click', () => saveGame(true));

const resetModal = document.getElementById('reset-modal');
document.getElementById('btn-reset').addEventListener('click', () => {
    resetModal.classList.remove('hidden');
    resetModal.classList.add('flex');
});
document.getElementById('cancel-reset').addEventListener('click', () => {
    resetModal.classList.add('hidden');
    resetModal.classList.remove('flex');
});
document.getElementById('confirm-reset').addEventListener('click', () => {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
});

const prestigeModal = document.getElementById('prestige-modal');
document.getElementById('cancel-prestige').addEventListener('click', () => {
    prestigeModal.classList.add('hidden');
    prestigeModal.classList.remove('flex');
});
document.getElementById('confirm-prestige').addEventListener('click', () => {
    prestigeModal.classList.add('hidden');
    prestigeModal.classList.remove('flex');
    performPrestige();
});

// --- 初期化とメインループ起動 ---
let lastFrameTime = performance.now();
let uiSyncTimer = 0;
let autoSaveTimer = 0;

function gameLoop(now) {
    const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    update(dt);
    render();

    uiSyncTimer += dt;
    if (uiSyncTimer >= 0.1) {
        uiSyncTimer = 0;
        checkAchievements();
        updateUI();
    }

    autoSaveTimer += dt;
    if (autoSaveTimer >= 15) {
        autoSaveTimer = 0;
        saveGame(false);
    }

    requestAnimationFrame(gameLoop);
}

window.onload = function () {
    setDynamicFavicon();
    loadGame();
    resizeCanvas();

    // 初期配置の米粒を数粒用意（最初は画面中央付近に1粒＋数粒）
    spawnGrain(true);
    for (let i = 0; i < 4; i++) {
        spawnGrain(false);
    }

    if (state.totalRice >= 1) {
        const hint = document.getElementById('tutorial-hint');
        if (hint) hint.style.display = 'none';
    }

    renderShop();
    updateUI();
    syncSoundUI();

    lastFrameTime = performance.now();
    requestAnimationFrame(gameLoop);
};