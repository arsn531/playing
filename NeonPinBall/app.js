/**
 * ============================================================================
 * NEON PINBALL - 完全単一ファイル実装
 * - 三角形ピンボール物理演算＆パーティクル描画
 * - 強化ツリー：100種類の独自ノード（放射状・系統別ツリー構造）
 * - 転生ツリー：50種類の独自永続アップグレードノード
 * - 実績システム：200種類のリアルタイム達成トラッキング
 * ============================================================================
 */

// 数値フォーマット（K, M, B, T, Qa, Qi, Sx, Sp, Oc, No, Dc...）
const SUFFIXES = [
    "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc",
    "Ud", "Dd", "Td", "Qad", "Qid", "Sxd", "Spd", "Ocd", "Nod", "Vg",
    "Uvg", "Dvg", "Tvg", "Qavg", "Qivg", "Sxvg", "Spvg", "Ocvg", "Novg", "Tg"
];

function formatNum(num) {
    if (!isFinite(num)) return "∞";
    if (num < 0) return "-" + formatNum(-num);
    if (num < 1000) {
        if (Number.isInteger(num)) return num.toString();
        return num < 10 ? num.toFixed(2) : num.toFixed(1);
    }
    const tier = Math.floor(Math.log10(num) / 3);
    if (tier < SUFFIXES.length) {
        const scale = Math.pow(10, tier * 3);
        const scaled = num / scale;
        return scaled.toFixed(2) + SUFFIXES[tier];
    }
    return num.toExponential(2).replace("+", "");
}

// ============================================================================
// Web Audio API サウンドエンジン（外部ファイル不要・プロシージャル合成）
// ============================================================================
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.bgmVolume = 0.5;
        this.seVolume = 0.7;
        this.lastPegTime = 0;
        this.bgmTimer = null;
        this.bgmStep = 0;
        this.activeVoices = 0; // 同時発音オシレーター数制限（ブラウザ負荷・音割れ防止）
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        this.startBgm();
    }

    setBgmVolume(val) {
        this.bgmVolume = Math.max(0, Math.min(1, val));
    }

    setSeVolume(val) {
        this.seVolume = Math.max(0, Math.min(1, val));
    }

    // ノイズバッファ生成（ハイハット・スネア用）
    getNoiseBuffer() {
        if (this.noiseBuffer || !this.ctx) return this.noiseBuffer;
        const bufferSize = Math.floor(this.ctx.sampleRate * 0.25);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
        return buffer;
    }

    startBgm() {
        if (this.bgmTimer) return;
        // ネオン・シンセウェイブ風シーケンス（Am - F - C - G）
        const melody = [
            440.00, 523.25, 659.25, 523.25, 440.00, 523.25, 659.25, 783.99,
            349.23, 440.00, 523.25, 440.00, 349.23, 440.00, 523.25, 659.25,
            523.25, 659.25, 783.99, 659.25, 523.25, 659.25, 783.99, 1046.50,
            392.00, 493.88, 587.33, 493.88, 392.00, 493.88, 587.33, 783.99
        ];
        const bass = [110.00, 87.31, 130.81, 98.00];
        const chords = [
            [220.00, 261.63, 329.63], // Am
            [174.61, 220.00, 261.63], // F
            [261.63, 329.63, 392.00], // C
            [196.00, 246.94, 293.66]  // G
        ];

        this.bgmTimer = setInterval(() => {
            if (this.muted || this.bgmVolume <= 0 || !this.ctx || this.ctx.state !== 'running') return;
            // ブラウザが重い・タブ非表示時はBGMの追加ノード生成をスキップ
            if (document.hidden || this.activeVoices > 28) return;
            const now = this.ctx.currentTime;
            const step = this.bgmStep % melody.length;
            const barIdx = Math.floor(step / 8) % chords.length;
            const isFever = typeof feverTimer !== 'undefined' && feverTimer > 0;

            // 1. デチューン・ステレオアルペジオリード（2音重ねて厚みを出す）
            const leadFreq = melody[step] * (isFever ? 2 : 1);
            const leadFilter = this.ctx.createBiquadFilter();
            leadFilter.type = 'lowpass';
            leadFilter.frequency.setValueAtTime(isFever ? 3400 : 2100, now);
            leadFilter.frequency.exponentialRampToValueAtTime(900, now + 0.22);

            const leadGain = this.ctx.createGain();
            const vol = 0.028 * this.bgmVolume;
            leadGain.gain.setValueAtTime(vol, now);
            leadGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.23);
            leadFilter.connect(leadGain);
            leadGain.connect(this.ctx.destination);

            [-6, 6].forEach((detuneCents, i) => {
                const osc = this.ctx.createOscillator();
                osc.type = i === 0 ? 'triangle' : 'sawtooth';
                osc.frequency.setValueAtTime(leadFreq, now);
                osc.detune.setValueAtTime(detuneCents, now);
                osc.connect(leadFilter);
                osc.start(now);
                osc.stop(now + 0.24);
                this.activeVoices++;
                osc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
            });

            // 2. コードパッド（8ステップ＝1小節ごとに3和音をふっくら鳴らす）
            if (step % 8 === 0) {
                const padFilter = this.ctx.createBiquadFilter();
                padFilter.type = 'lowpass';
                padFilter.frequency.setValueAtTime(950, now);

                const padGain = this.ctx.createGain();
                const padVol = 0.022 * this.bgmVolume;
                padGain.gain.setValueAtTime(0.001, now);
                padGain.gain.linearRampToValueAtTime(padVol, now + 0.25);
                padGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.75);
                padFilter.connect(padGain);
                padGain.connect(this.ctx.destination);

                chords[barIdx].forEach((freq) => {
                    const pOsc = this.ctx.createOscillator();
                    pOsc.type = 'sawtooth';
                    pOsc.frequency.setValueAtTime(freq, now);
                    pOsc.connect(padFilter);
                    pOsc.start(now);
                    pOsc.stop(now + 1.8);
                    this.activeVoices++;
                    pOsc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
                });
            }

            // 3. サブベース＋オクターブベース（4ステップごと）
            if (step % 4 === 0) {
                const baseFreq = bass[barIdx];
                // 重低音サブベース
                const bOsc = this.ctx.createOscillator();
                const bGain = this.ctx.createGain();
                bOsc.type = 'sine';

                bOsc.frequency.setValueAtTime(baseFreq, now);
                const bVol = 0.075 * this.bgmVolume;
                bGain.gain.setValueAtTime(bVol, now);
                bGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);

                bOsc.connect(bGain);
                bGain.connect(this.ctx.destination);
                bOsc.start(now);
                bOsc.stop(now + 0.88);
                this.activeVoices++;
                bOsc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };

                // 1オクターブ上のアタックベース
                const bOct = this.ctx.createOscillator();
                const bOctGain = this.ctx.createGain();
                bOct.type = 'triangle';
                bOct.frequency.setValueAtTime(baseFreq * 2, now);
                bOctGain.gain.setValueAtTime(0.032 * this.bgmVolume, now);
                bOctGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
                bOct.connect(bOctGain);
                bOctGain.connect(this.ctx.destination);
                bOct.start(now);
                bOct.stop(now + 0.48);
                this.activeVoices++;
                bOct.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
            }

            // 4. パーカッション（キック・スネア・ハイハット）
            // 4-1. 4つ打ちキック (step 0, 2, 4, 6...)
            if (step % 2 === 0) {
                const kickOsc = this.ctx.createOscillator();
                const kickGain = this.ctx.createGain();
                kickOsc.type = 'sine';
                kickOsc.frequency.setValueAtTime(150, now);
                kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

                const kickVol = (isFever ? 0.11 : 0.09) * this.bgmVolume;
                kickGain.gain.setValueAtTime(kickVol, now);
                kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

                kickOsc.connect(kickGain);
                kickGain.connect(this.ctx.destination);
                kickOsc.start(now);
                kickOsc.stop(now + 0.15);
                this.activeVoices++;
                kickOsc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
            }

            // 4-2. スネア (2拍目・4拍目: step 2, 6...)
            if (step % 4 === 2) {
                // スネアノイズ成分
                const snareNoise = this.ctx.createBufferSource();
                snareNoise.buffer = this.getNoiseBuffer();
                const snareFilter = this.ctx.createBiquadFilter();
                snareFilter.type = 'bandpass';
                snareFilter.frequency.setValueAtTime(1800, now);
                snareFilter.Q.setValueAtTime(0.9, now);

                const snareGain = this.ctx.createGain();
                snareGain.gain.setValueAtTime(0.048 * this.bgmVolume, now);
                snareGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);

                snareNoise.connect(snareFilter);
                snareFilter.connect(snareGain);
                snareGain.connect(this.ctx.destination);
                snareNoise.start(now);
                snareNoise.stop(now + 0.16);

                // スネア胴鳴り（トーン成分）
                const snareBody = this.ctx.createOscillator();
                const bodyGain = this.ctx.createGain();
                snareBody.type = 'triangle';
                snareBody.frequency.setValueAtTime(210, now);
                snareBody.frequency.exponentialRampToValueAtTime(95, now + 0.08);
                bodyGain.gain.setValueAtTime(0.04 * this.bgmVolume, now);
                bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
                snareBody.connect(bodyGain);
                bodyGain.connect(this.ctx.destination);
                snareBody.start(now);
                snareBody.stop(now + 0.1);
            }

            // 4-3. ハイハット（裏拍クローズ＋小節末オープン）
            if (step % 2 === 1 || isFever) {
                const isOpenHat = (step % 8 === 7);
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer();
                const hp = this.ctx.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.setValueAtTime(7500, now);
                const hGain = this.ctx.createGain();
                const hatVol = (isOpenHat ? 0.024 : (step % 2 === 1 ? 0.016 : 0.008)) * this.bgmVolume;
                const hatDur = isOpenHat ? 0.14 : 0.05;
                hGain.gain.setValueAtTime(hatVol, now);
                hGain.gain.exponentialRampToValueAtTime(0.0005, now + hatDur);
                noise.connect(hp);
                hp.connect(hGain);
                hGain.connect(this.ctx.destination);
                noise.start(now);
                noise.stop(now + hatDur + 0.01);
            }

            this.bgmStep++;
        }, 230);
    }

    playPeg(pitchBoost = 0) {
        if (this.muted || this.seVolume <= 0 || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
        if (this.activeVoices > 24) return; // ボイス上限超過時はスキップしてフリーズ防止
        const now = this.ctx.currentTime;
        // ボール大量時は発音間隔を広げてAudioNode生成過多を防止
        const minInterval = balls.length > 80 ? 0.065 : 0.035;
        if (now - this.lastPegTime < minInterval) return;
        this.lastPegTime = now;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const baseFreq = 520 + (pitchBoost % 12) * 45 + Math.random() * 40;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.4, now + 0.06);

        gain.gain.setValueAtTime(0.06 * this.seVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.075);
        this.activeVoices++;
        osc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
    }

    playBucket(mult = 1) {
        if (this.muted || this.seVolume <= 0 || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
        if (this.activeVoices > 28) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const freq = Math.min(1200, 330 + Math.log2(mult + 1) * 110);
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.14);

        gain.gain.setValueAtTime(0.11 * this.seVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
        this.activeVoices++;
        osc.onended = () => { this.activeVoices = Math.max(0, this.activeVoices - 1); };
    }

    playUpgrade() {
        if (this.muted || this.seVolume <= 0 || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        [440, 554.37, 659.25].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now + idx * 0.04);
            gain.gain.setValueAtTime(0.08 * this.seVolume, now + idx * 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.12);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.04);
            osc.stop(now + idx * 0.04 + 0.13);
        });
    }

    playAchievement() {
        if (this.muted || this.seVolume <= 0 || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, now + idx * 0.06);
            gain.gain.setValueAtTime(0.09 * this.seVolume, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.25);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.26);
        });
    }

    playRebirth() {
        if (this.muted || this.seVolume <= 0 || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.55);
        gain.gain.setValueAtTime(0.12 * this.seVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.62);
    }
}

const sound = new SoundEngine();

// トースト通知ヘルパー
function showToast(title, subtitle, colorClass = "border-cyan-500/50 text-cyan-300") {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `pointer-events-none bg-slate-900/90 backdrop-blur-md border ${colorClass} rounded-xl px-2.5 py-2 shadow-xl transform transition-all duration-300 translate-y-2 opacity-0`;
    el.innerHTML = `
    <div class="font-black text-[11px] sm:text-xs leading-tight">${title}</div>
    <div class="text-[10px] sm:text-[11px] text-slate-300 mt-0.5 leading-snug">${subtitle}</div>
  `;
    container.appendChild(el);
    requestAnimationFrame(() => {
        el.classList.remove('translate-y-2', 'opacity-0');
    });
    setTimeout(() => {
        el.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => el.remove(), 300);
    }, 2800);
}

// カスタムモーダルヘルパー
function showConfirmModal(title, message, onConfirm) {
    const modal = document.getElementById('custom-modal');
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = message;
    modal.classList.remove('hidden');

    const btnCancel = document.getElementById('modal-cancel');
    const btnConfirm = document.getElementById('modal-confirm');

    const cleanup = () => {
        modal.classList.add('hidden');
        btnCancel.onclick = null;
        btnConfirm.onclick = null;
    };
    btnCancel.onclick = cleanup;
    btnConfirm.onclick = () => {
        cleanup();
        onConfirm();
    };
}

// ============================================================================
// 1. 強化ツリーデータ生成（100種類の独自アップグレードノード）
// ============================================================================
/**
 * 8つの系統（ブランチ）に分かれた100個のノードを生成し、放射状ツリー座標を割り当てる。
 * 各ノードは id, name, branch, maxLv, baseCost, costMult, reqId, x, y, effectType, effectVal, desc を持つ。
 */
const UPGRADE_BRANCHES = [
    { id: 'value', name: '基本・価値強化', color: '#22d3ee', angle: -Math.PI / 2 },       // 上
    { id: 'speed', name: '発射・速度強化', color: '#34d399', angle: -Math.PI / 4 },       // 右上
    { id: 'multi', name: 'マルチ・分裂', color: '#60a5fa', angle: 0 },                  // 右
    { id: 'peg', name: 'ピン・反発共鳴', color: '#f472b6', angle: Math.PI / 4 },        // 右下
    { id: 'bucket', name: 'バケット倍率', color: '#fbbf24', angle: Math.PI / 2 },        // 下
    { id: 'special', name: '特殊・クリティカル', color: '#a78bfa', angle: (3 * Math.PI) / 4 }, // 左下
    { id: 'fever', name: 'フィーバー増幅', color: '#fb7185', angle: Math.PI },            // 左
    { id: 'synergy', name: '量子・相乗効果', color: '#38bdf8', angle: -(3 * Math.PI) / 4 }  // 左上
];

function build100Upgrades() {
    const nodes = [];
    let idCounter = 0;

    // ルートノード (ID: 0)
    nodes.push({
        id: idCounter++,
        name: 'コア起動：プリズムボール',
        branch: 'value',
        branchName: '基本・価値強化',
        color: '#22d3ee',
        maxLv: 25,
        baseCost: 10,
        costMult: 1.45,
        reqId: null,
        x: 0,
        y: 0,
        type: 'baseScore',
        valPerLv: 2,
        desc: 'ボールの基本獲得スコアを強化します。すべての倍率計算の土台となります。',
        formatEffect: (lv) => `基本スコア +${formatNum(lv * 2)}`
    });

    // 8系統 × 12〜13ノード = 合計100ノードを構築
    const branchSpecs = [
        // 1. 基本・価値強化 (13ノード: ID 1..13)
        {
            bIdx: 0, count: 13,
            gen: (i, prevId) => ({
                name: [
                    '高密度コア', '純金コーティング', 'プラズマ充填', '重粒子加速',
                    'ダイヤモンド核', '反物質コーティング', '中性子星密度', 'クォーク圧縮',
                    '次元結晶化', 'コスモエッセンス', '超新星残骸', '銀河の鼓動', 'オメガ・コア'
                ][i],
                maxLv: i < 8 ? 20 : 15,
                baseCost: Math.floor(25 * Math.pow(3.8, i)),
                costMult: 1.5 + i * 0.03,
                type: i % 2 === 0 ? 'baseScore' : 'scoreMult',
                valPerLv: i % 2 === 0 ? Math.floor(5 * Math.pow(3.2, i)) : 0.15 + i * 0.05,
                desc: i % 2 === 0
                    ? 'ボール1球あたりの基本スコアを大幅に引き上げます。'
                    : 'すべての獲得スコアに乗算ボーナスを与えます。',
                formatEffect: (lv) => i % 2 === 0
                    ? `基本スコア +${formatNum(lv * Math.floor(5 * Math.pow(3.2, i)))}`
                    : `全スコア倍率 +${Math.round(lv * (0.15 + i * 0.05) * 100)}%`
            })
        },
        // 2. 発射・速度強化 (13ノード: ID 14..26)
        {
            bIdx: 1, count: 13,
            gen: (i, prevId) => ({
                name: [
                    'オートドロッパー起動', '磁力レール加速', 'サーボモーター改良', '高速装填機構',
                    '重力制御フィールド', 'リニアカタパルト', 'デュアルフィーダー', '超伝導コイル',
                    'タイムワープ射出', 'タキオン推進', '亜空間ゲート投下', '無限連射プロトコル', 'クロノス・ドロッパー'
                ][i],
                maxLv: i === 0 ? 1 : (i % 3 === 0 ? 15 : 20),
                baseCost: Math.floor(15 * Math.pow(3.6, i)),
                costMult: 1.55 + i * 0.02,
                type: i === 0 ? 'unlockAuto' : (i % 3 === 1 ? 'autoSpeed' : (i % 3 === 2 ? 'gravity' : 'maxBalls')),
                valPerLv: i === 0 ? 1 : (i % 3 === 1 ? 0.08 : (i % 3 === 2 ? 0.04 : 3)),
                desc: i === 0 ? '自動的にボールを上から投下する装置を解放します。'
                    : (i % 3 === 1 ? '自動投下の間隔を短縮し、1秒あたりの発射数を増やします。'
                        : (i % 3 === 2 ? '重力加速度を強化し、ボールがより速く落下するようになります。'
                            : '画面内に同時存在できる最大ボール数を増加させます。')),
                formatEffect: (lv) => i === 0 ? (lv > 0 ? '自動投下: 有効' : '未解放')
                    : (i % 3 === 1 ? `自動発射速度 +${Math.round(lv * 8)}%`
                        : (i % 3 === 2 ? `落下重力 +${Math.round(lv * 4)}%`
                            : `最大同時ボール数 +${lv * 3}`))
            })
        },
        // 3. マルチ・分裂 (13ノード: ID 27..39)
        {
            bIdx: 2, count: 13,
            gen: (i, prevId) => ({
                name: [
                    'ツインショット', 'スプリットピン確率', 'トリプルノズル', '細胞分裂アルゴリズム',
                    'クローンプリズム', 'クラスターボム球', 'ホログラム残像', 'フラクタル増殖',
                    'パラレルワールド球', 'バイナリカスケード', 'スウォーム発生器', 'インフィニティ・ミトシス', 'ジェネシス・マルチ'
                ][i],
                maxLv: 15,
                baseCost: Math.floor(60 * Math.pow(4.0, i)),
                costMult: 1.65 + i * 0.03,
                type: i % 2 === 0 ? 'splitChance' : 'multiDrop',
                valPerLv: i % 2 === 0 ? 0.015 : 0.12,
                desc: i % 2 === 0
                    ? 'ピンに衝突した際、ボールが2つに分裂する確率が上昇します。'
                    : '投下時に追加のボールが同時に発射される期待値が上昇します。',
                formatEffect: (lv) => i % 2 === 0
                    ? `ピン分裂確率 +${(lv * 1.5).toFixed(1)}%`
                    : `同時発射ボーナス +${(lv * 0.12).toFixed(2)}球`
            })
        },
        // 4. ピン・反発共鳴 (12ノード: ID 40..51)
        {
            bIdx: 3, count: 12,
            gen: (i, prevId) => ({
                name: [
                    'ピエゾ圧電ピン', 'エラスティック反発', '共鳴ハーモニー', 'コンボカウンター増幅',
                    'スパークピン', '音波振動ピン', '超弾性チタンピン', 'チェーンリアクション',
                    'プラズマアークピン', 'グラビティウェルピン', 'クォンタムバンパー', 'レゾナンス・マスター'
                ][i],
                maxLv: 20,
                baseCost: Math.floor(30 * Math.pow(3.7, i)),
                costMult: 1.5 + i * 0.025,
                type: i % 2 === 0 ? 'pegScore' : 'comboMult',
                valPerLv: i % 2 === 0 ? Math.floor(2 * Math.pow(2.8, i)) : 0.03,
                desc: i % 2 === 0
                    ? 'ボールがピンに当たるたびに即座に獲得できるピン接触スコアが増加します。'
                    : '連続ヒット時のコンボ倍率ボーナスが強化されます。',
                formatEffect: (lv) => i % 2 === 0
                    ? `ピン接触スコア +${formatNum(lv * Math.floor(2 * Math.pow(2.8, i)))}`
                    : `コンボ倍率効率 +${Math.round(lv * 3)}%`
            })
        },
        // 5. バケット倍率 (12ノード: ID 52..63)
        {
            bIdx: 4, count: 12,
            gen: (i, prevId) => ({
                name: [
                    'ワイドポケット', '中央ジャックポット強化', '両端エクストリーム化', 'ネオンコレクター',
                    'ゴールデンファネル', 'マルチプライヤー増幅器', 'ワームホール回収口', 'オーバーフロー変換',
                    'ハイパーバケット', 'アルティメットスロット', 'ディバイン・トレジャー', 'エルドラド・ゲート'
                ][i],
                maxLv: 20,
                baseCost: Math.floor(40 * Math.pow(3.9, i)),
                costMult: 1.55 + i * 0.03,
                type: i % 2 === 0 ? 'bucketMult' : 'edgeBucketMult',
                valPerLv: i % 2 === 0 ? 0.2 : 0.45,
                desc: i % 2 === 0
                    ? '下部すべての回収バケットの基本倍率を底上げします。'
                    : '到達が難しい両端の高倍率バケットの報酬を劇的に強化します。',
                formatEffect: (lv) => i % 2 === 0
                    ? `全バケット倍率 +${Math.round(lv * 20)}%`
                    : `両端バケット特化倍率 +${Math.round(lv * 45)}%`
            })
        },
        // 6. 特殊・クリティカル (12ノード: ID 64..75)
        {
            bIdx: 5, count: 12,
            gen: (i, prevId) => ({
                name: [
                    'クリティカルコア', 'ゴールデンボール解放', 'ジャイアントボール', '致命的インパクト',
                    'ミダスの黄金律', 'メガトンヘビー球', 'スーパークリティカル', 'サンダーボルト球',
                    'ダイヤの輝き', 'メテオストライク球', 'アブソリュートクリティカル', 'ゴッドハンド・ボール'
                ][i],
                maxLv: 15,
                baseCost: Math.floor(80 * Math.pow(4.1, i)),
                costMult: 1.6 + i * 0.03,
                type: i % 3 === 0 ? 'critChance' : (i % 3 === 1 ? 'critMult' : 'goldChance'),
                valPerLv: i % 3 === 0 ? 0.02 : (i % 3 === 1 ? 0.5 : 0.015),
                desc: i % 3 === 0
                    ? 'スコアが跳ね上がるクリティカルボールの発生確率が上昇します。'
                    : (i % 3 === 1 ? 'クリティカル発生時のスコア倍率をさらに引き上げます。'
                        : '通過するピンの価値を一時的に高めるゴールデンボールが出現します。'),
                formatEffect: (lv) => i % 3 === 0
                    ? `クリティカル率 +${(lv * 2).toFixed(1)}%`
                    : (i % 3 === 1 ? `クリティカル倍率 +${(lv * 0.5).toFixed(1)}x`
                        : `ゴールデン球確率 +${(lv * 1.5).toFixed(1)}%`)
            })
        },
        // 7. フィーバー増幅 (12ノード: ID 76..87)
        {
            bIdx: 6, count: 12,
            gen: (i, prevId) => ({
                name: [
                    'ヒートシンク蓄積', 'フィーバー延長回路', 'オーバードライブ', 'ハイテンションBGM効果',
                    'バーニングオーラ', 'フィーバー中自動連射', 'スーパーノヴァ突入', 'アドレナリンラッシュ',
                    'コズミックフィーバー', 'エターナルブレイズ', '限界突破モード', 'フェニックス・フィーバー'
                ][i],
                maxLv: 15,
                baseCost: Math.floor(55 * Math.pow(3.8, i)),
                costMult: 1.55 + i * 0.025,
                type: i % 3 === 0 ? 'feverGain' : (i % 3 === 1 ? 'feverMult' : 'feverDur'),
                valPerLv: i % 3 === 0 ? 0.12 : (i % 3 === 1 ? 0.35 : 0.5),
                desc: i % 3 === 0
                    ? 'ピン接触やバケット回収時のフィーバーゲージ上昇量がアップします。'
                    : (i % 3 === 1 ? 'フィーバータイム中のスコア倍率ボーナスが増加します。'
                        : 'フィーバータイムの持続時間が延長されます。'),
                formatEffect: (lv) => i % 3 === 0
                    ? `ゲージ上昇量 +${Math.round(lv * 12)}%`
                    : (i % 3 === 1 ? `フィーバー倍率 +${(lv * 0.35).toFixed(2)}x`
                        : `フィーバー時間 +${(lv * 0.5).toFixed(1)}秒`)
            })
        },
        // 8. 量子・相乗効果 (12ノード: ID 88..99)
        {
            bIdx: 7, count: 12,
            gen: (i, prevId) => ({
                name: [
                    'データリンク', 'バースト投下短縮', 'アクティブ球シナジー', '強化数シナジー',
                    '実績共鳴リンク', '放置収益最適化', '量子もつれ増幅', '転生エネルギー感知',
                    'マルチバース演算', '特異点コンデンサ', 'アカシックレコード', 'オムニポテンス'
                ][i],
                maxLv: 15,
                baseCost: Math.floor(100 * Math.pow(4.3, i)),
                costMult: 1.65 + i * 0.03,
                type: i % 3 === 0 ? 'synergyUpgrade' : (i % 3 === 1 ? 'burstCooldown' : 'scoreMult'),
                valPerLv: i % 3 === 0 ? 0.005 : (i % 3 === 1 ? 0.05 : 0.35),
                desc: i % 3 === 0
                    ? '強化ツリーの合計レベルに応じて全スコアが乗算で増加します。'
                    : (i % 3 === 1 ? '「一斉投下」スキルのクールダウン時間を短縮し、投下数を増やします。'
                        : '量子演算により全体スコア倍率を底上げします。'),
                formatEffect: (lv) => i % 3 === 0
                    ? `強化Lv1毎にスコア +${(lv * 0.5).toFixed(1)}%`
                    : (i % 3 === 1 ? `一斉投下効率 +${Math.round(lv * 5)}%`
                        : `量子スコア倍率 +${Math.round(lv * 35)}%`)
            })
        }
    ];

    // ツリー座標の計算（中心から放射状に広がり、途中で枝分かれも作る）
    branchSpecs.forEach((spec) => {
        const branch = UPGRADE_BRANCHES[spec.bIdx];
        let mainPrev = 0; // ルートから接続
        let subPrev = 0;

        for (let i = 0; i < spec.count; i++) {
            const isSubBranch = (i >= 4 && i % 3 === 1);
            const reqId = isSubBranch ? subPrev : mainPrev;
            const stepDist = 115 + (isSubBranch ? Math.floor(i / 2) * 95 : i * 95);
            const angleOffset = isSubBranch ? 0.19 : (i % 2 === 0 ? -0.05 : 0.05);
            const theta = branch.angle + angleOffset;

            const generated = spec.gen(i, reqId);
            const node = {
                id: idCounter++,
                branch: branch.id,
                branchName: branch.name,
                color: branch.color,
                reqId: reqId,
                x: Math.cos(theta) * stepDist,
                y: Math.sin(theta) * stepDist,
                ...generated
            };
            nodes.push(node);

            if (!isSubBranch) {
                subPrev = mainPrev;
                mainPrev = node.id;
            }
        }
    });

    return nodes; // ちょうど 1 + 13 + 13 + 13 + 12 + 12 + 12 + 12 + 12 = 100ノード
}

const UPGRADES = build100Upgrades();

// ============================================================================
// 2. 転生ツリーデータ生成（50種類の独自永続アップグレードノード）
// ============================================================================
const REBIRTH_BRANCHES = [
    { id: 'eternal', name: '永続倍率・神格化', color: '#c084fc', angle: -Math.PI / 2 },
    { id: 'auto', name: '完全自動化・超越', color: '#38bdf8', angle: -Math.PI / 10 },
    { id: 'start', name: '初期ブースト・転生効率', color: '#f472b6', angle: (3 * Math.PI) / 10 },
    { id: 'physics', name: '物理法則改変・特殊球', color: '#fbbf24', angle: (7 * Math.PI) / 10 },
    { id: 'cosmic', name: '宇宙真理・次元突破', color: '#34d399', angle: -(9 * Math.PI) / 10 }
];

function build50RebirthUpgrades() {
    const nodes = [];
    let idCounter = 0;

    // ルートノード (ID: 0)
    nodes.push({
        id: idCounter++,
        name: '転生の刻印：アストラルコア',
        branch: 'eternal',
        branchName: '永続倍率・神格化',
        color: '#c084fc',
        maxLv: 20,
        baseCost: 1,
        costMult: 1.8,
        reqId: null,
        x: 0,
        y: 0,
        type: 'rebGlobalMult',
        valPerLv: 0.5,
        desc: '転生後も失われない永続的な全スコア倍率を獲得します。',
        formatEffect: (lv) => `永続スコア倍率 +${Math.round(lv * 50)}%`
    });

    // 5系統 × (10, 10, 10, 10, 9) = 49ノード + ルート1ノード = 合計50ノード
    const specs = [
        // 1. 永続倍率・神格化 (10ノード)
        {
            bIdx: 0, count: 10,
            gen: (i) => ({
                name: [
                    '星屑の祝福', '転生回数シナジー', '黄金比の調和', '次元の狭間の力',
                    'アストラル増幅', '神々の恩寵', '超次元共鳴', 'エターナルフォース',
                    'クリエイターズ・ブレス', '絶対神の領域'
                ][i],
                maxLv: 15,
                baseCost: Math.floor(2 * Math.pow(2.6, i)),
                costMult: 1.9 + i * 0.05,
                type: i % 2 === 0 ? 'rebGlobalMult' : 'rebCountSynergy',
                valPerLv: i % 2 === 0 ? 1.0 + i * 0.4 : 0.25,
                desc: i % 2 === 0
                    ? 'すべての獲得スコアに強力な永続乗算ボーナスを付与します。'
                    : '累計の転生回数に応じて全スコアがさらに倍増します。',
                formatEffect: (lv) => i % 2 === 0
                    ? `永続スコア倍率 +${Math.round(lv * (1.0 + i * 0.4) * 100)}%`
                    : `転生1回毎にスコア +${Math.round(lv * 25)}%`
            })
        },
        // 2. 完全自動化・超越 (10ノード)
        {
            bIdx: 1, count: 10,
            gen: (i) => ({
                name: [
                    'オートバイヤー解放', '転生時オートドロッパー保持', '高速自動強化AI', 'オートフィーバー発動',
                    'バルク自動購入', 'ゼロ遅延発射制御', 'オートバースト投下', 'スマートコスト最適化',
                    'シンギュラリティAI', '完全自律宇宙'
                ][i],
                maxLv: i === 0 || i === 1 || i === 3 || i === 6 ? 1 : 10,
                baseCost: Math.floor(3 * Math.pow(2.5, i)),
                costMult: 2.0,
                type: i === 0 ? 'unlockAutoBuy'
                    : (i === 1 ? 'keepAutoDrop'
                        : (i === 3 ? 'autoFever'
                            : (i === 6 ? 'autoBurst' : 'rebAutoSpeed'))),
                valPerLv: i === 0 || i === 1 || i === 3 || i === 6 ? 1 : 0.15,
                desc: i === 0 ? '強化ツリーの購入可能なノードを自動的に強化する機能を解放します。'
                    : (i === 1 ? '転生直後から「オートドロッパー」が解放された状態でスタートします。'
                        : (i === 3 ? 'フィーバーゲージが満タンになると自動的にフィーバーを発動します。'
                            : (i === 6 ? '「一斉投下」のクールダウン完了時に自動発動します。'
                                : '自動投下の基本速度を永続的に底上げします。'))),
                formatEffect: (lv) => i === 0 ? (lv > 0 ? '自動強化AI: 解放済' : '未解放')
                    : (i === 1 ? (lv > 0 ? '初期自動投下: 有効' : '未解放')
                        : (i === 3 ? (lv > 0 ? '自動フィーバー: 有効' : '未解放')
                            : (i === 6 ? (lv > 0 ? '自動一斉投下: 有効' : '未解放')
                                : `永続発射速度 +${Math.round(lv * 15)}%`)))
            })
        },
        // 3. 初期ブースト・転生効率 (10ノード)
        {
            bIdx: 2, count: 10,
            gen: (i) => ({
                name: [
                    '転生ポイント増幅I', '初期資金ブースト', '強化コスト割引', '転生ポイント増幅II',
                    'スタートダッシュコア', 'RP抽出効率化', '割引アルゴリズム', '転生ポイント増幅III',
                    'ソウルハーベスター', '転生超越者'
                ][i],
                maxLv: 15,
                baseCost: Math.floor(2 * Math.pow(2.7, i)),
                costMult: 1.95,
                type: i % 3 === 0 ? 'rpGainMult' : (i % 3 === 1 ? 'startScore' : 'costReduction'),
                valPerLv: i % 3 === 0 ? 0.25 : (i % 3 === 1 ? 1000 * Math.pow(10, Math.floor(i / 3)) : 0.04),
                desc: i % 3 === 0
                    ? '転生時に獲得できる転生ポイント(RP)の量を増加させます。'
                    : (i % 3 === 1 ? '転生直後の初期スコアを増加させ、序盤を一瞬で突破します。'
                        : '通常強化ツリーのすべてのコストを永続的に割引します。'),
                formatEffect: (lv) => i % 3 === 0
                    ? `獲得RP +${Math.round(lv * 25)}%`
                    : (i % 3 === 1 ? `初期スコア +${formatNum(lv * 1000 * Math.pow(10, Math.floor(i / 3)))}`
                        : `強化コスト -${Math.min(75, lv * 4)}%`)
            })
        },
        // 4. 物理法則改変・特殊球 (10ノード)
        {
            bIdx: 3, count: 10,
            gen: (i) => ({
                name: [
                    '初期マルチドロップ', 'レインボーボール解放', 'ピン共鳴連鎖', 'バケット拡張フィールド',
                    'スーパー分裂確率', 'クリティカル限界突破', '反重力バウンス', 'ハイパーレインボー',
                    'ブラックホール中央穴', '物理法則の支配者'
                ][i],
                maxLv: 10,
                baseCost: Math.floor(4 * Math.pow(2.8, i)),
                costMult: 2.1,
                type: i % 3 === 0 ? 'rebMultiDrop' : (i % 3 === 1 ? 'rainbowChance' : 'rebBucketMult'),
                valPerLv: i % 3 === 0 ? 0.5 : (i % 3 === 1 ? 0.02 : 0.5),
                desc: i % 3 === 0
                    ? '1回の投下で発射されるボール数が永続的に増加します。'
                    : (i % 3 === 1 ? '獲得スコアが10倍になる伝説の「レインボーボール」が出現します。'
                        : 'すべてのバケットの基本倍率を永続的に底上げします。'),
                formatEffect: (lv) => i % 3 === 0
                    ? `永続発射数 +${(lv * 0.5).toFixed(1)}球`
                    : (i % 3 === 1 ? `レインボー球確率 +${(lv * 2).toFixed(1)}%`
                        : `永続バケット倍率 +${Math.round(lv * 50)}%`)
            })
        },
        // 5. 宇宙真理・次元突破 (9ノード)
        {
            bIdx: 4, count: 9,
            gen: (i) => ({
                name: [
                    '実績ボーナス増幅', 'RP所持量シナジー', 'フィーバー永続強化', '最大ボール上限解放',
                    'ピン接触指数強化', '時空連続体ブースト', 'マルチバース共鳴', 'オメガポイント',
                    '宇宙の真理・完結'
                ][i],
                maxLv: 10,
                baseCost: Math.floor(5 * Math.pow(3.0, i)),
                costMult: 2.2,
                type: i % 3 === 0 ? 'achBonusMult' : (i % 3 === 1 ? 'unspentRpSynergy' : 'rebMaxBalls'),
                valPerLv: i % 3 === 0 ? 0.5 : (i % 3 === 1 ? 0.05 : 10),
                desc: i % 3 === 0
                    ? '実績達成によるスコアボーナス効果をさらに増幅します。'
                    : (i % 3 === 1 ? '未使用の転生ポイント(RP)1つにつき全スコアが上昇します。'
                        : '画面内の最大同時ボール上限を永続的に引き上げます。'),
                formatEffect: (lv) => i % 3 === 0
                    ? `実績ボーナス効率 +${Math.round(lv * 50)}%`
                    : (i % 3 === 1 ? `未使用RP1毎にスコア +${lv * 5}%`
                        : `永続最大ボール数 +${lv * 10}`)
            })
        }
    ];

    specs.forEach((spec) => {
        const branch = REBIRTH_BRANCHES[spec.bIdx];
        let prev = 0;
        for (let i = 0; i < spec.count; i++) {
            const dist = 120 + i * 100;
            const theta = branch.angle + (i % 2 === 0 ? -0.06 : 0.06);
            const genData = spec.gen(i);
            const node = {
                id: idCounter++,
                branch: branch.id,
                branchName: branch.name,
                color: branch.color,
                reqId: prev,
                x: Math.cos(theta) * dist,
                y: Math.sin(theta) * dist,
                ...genData
            };
            nodes.push(node);
            prev = node.id;
        }
    });

    return nodes; // ちょうど 1 + 10 + 10 + 10 + 10 + 9 = 50ノード
}

const REBIRTH_UPGRADES = build50RebirthUpgrades();

// ============================================================================
// 3. 実績データ生成（200種類の独自実績）
// ============================================================================
function build200Achievements() {
    const list = [];
    let id = 0;

    const addBatch = (count, genFn) => {
        for (let i = 0; i < count; i++) {
            list.push({ id: id++, ...genFn(i) });
        }
    };

    // 1. 累計ボール投下数 (30個)
    addBatch(30, (i) => {
        const target = Math.floor(Math.pow(1.52, i) * (i === 0 ? 1 : 5));
        return {
            title: `ボールの洗礼 Lv.${i + 1}`,
            desc: `累計 ${formatNum(target)} 個のボールを投下する`,
            getProgress: (s) => s.stats.totalBallsDropped,
            target
        };
    });

    // 2. 累計獲得スコア (35個)
    addBatch(35, (i) => {
        const target = Math.floor(100 * Math.pow(7.4, i));
        return {
            title: `スコアの探求者 Lv.${i + 1}`,
            desc: `累計スコア ${formatNum(target)} を達成する`,
            getProgress: (s) => s.stats.lifetimeScore,
            target
        };
    });

    // 3. ピン衝突回数 (25個)
    addBatch(25, (i) => {
        const target = Math.floor(10 * Math.pow(1.62, i));
        return {
            title: `ピンボールマスター Lv.${i + 1}`,
            desc: `ピンに累計 ${formatNum(target)} 回衝突させる`,
            getProgress: (s) => s.stats.totalPegHits,
            target
        };
    });

    // 4. バケット回収回数 (20個)
    addBatch(20, (i) => {
        const target = Math.floor(5 * Math.pow(1.9, i));
        return {
            title: `トレジャーハンター Lv.${i + 1}`,
            desc: `バケットでボールを累計 ${formatNum(target)} 回回収する`,
            getProgress: (s) => s.stats.totalBucketsHit,
            target
        };
    });

    // 5. 両端ジャックポットバケット命中 (15個)
    addBatch(15, (i) => {
        const target = Math.floor(1 * Math.pow(1.8, i));
        return {
            title: `端っこスナイパー Lv.${i + 1}`,
            desc: `両端の高倍率バケットに ${formatNum(target)} 回入れる`,
            getProgress: (s) => s.stats.edgeBucketHits,
            target
        };
    });

    // 6. 強化ツリー習得ノード数 & 合計レベル (20個)
    addBatch(10, (i) => {
        const target = (i + 1) * 10;
        return {
            title: `スキルツリー開拓者 Lv.${i + 1}`,
            desc: `強化ツリーのノードを ${target} 種類以上解放する`,
            getProgress: (s) => Object.values(s.upgrades).filter(v => v > 0).length,
            target
        };
    });
    addBatch(10, (i) => {
        const target = Math.floor(10 * Math.pow(1.75, i));
        return {
            title: `無限の強化 Lv.${i + 1}`,
            desc: `強化ツリーの合計レベルを ${formatNum(target)} にする`,
            getProgress: (s) => Object.values(s.upgrades).reduce((a, b) => a + b, 0),
            target
        };
    });

    // 7. 転生回数 & 転生ツリー習得 (20個)
    addBatch(10, (i) => {
        const targets = [1, 2, 3, 5, 8, 12, 18, 25, 35, 50];
        const target = targets[i];
        return {
            title: `輪廻転生 Lv.${i + 1}`,
            desc: `転生を累計 ${target} 回実行する`,
            getProgress: (s) => s.stats.rebirthCount,
            target
        };
    });
    addBatch(10, (i) => {
        const target = (i + 1) * 5;
        return {
            title: `神域への到達 Lv.${i + 1}`,
            desc: `転生ツリーのノードを ${target} 種類以上習得する`,
            getProgress: (s) => Object.values(s.rebirthUpgrades).filter(v => v > 0).length,
            target
        };
    });

    // 8. フィーバー発動回数 & クリティカル & 分裂 & コンボ (35個)
    addBatch(10, (i) => {
        const target = i === 0 ? 1 : Math.floor(Math.pow(1.78, i) * 2);
        return {
            title: `フィーバーナイト Lv.${i + 1}`,
            desc: `フィーバータイムを累計 ${target} 回発動する`,
            getProgress: (s) => s.stats.feverCount,
            target
        };
    });
    addBatch(10, (i) => {
        const target = Math.floor(5 * Math.pow(2.1, i));
        return {
            title: `クリティカルヒット Lv.${i + 1}`,
            desc: `クリティカルボールを累計 ${formatNum(target)} 回発生させる`,
            getProgress: (s) => s.stats.critHits,
            target
        };
    });
    addBatch(8, (i) => {
        const target = Math.floor(5 * Math.pow(2.2, i));
        return {
            title: `分裂の奇跡 Lv.${i + 1}`,
            desc: `ボールの分裂を累計 ${formatNum(target)} 回発生させる`,
            getProgress: (s) => s.stats.splitCount,
            target
        };
    });
    addBatch(7, (i) => {
        const target = (i + 1) * 5;
        return {
            title: `コンボアーティスト Lv.${i + 1}`,
            desc: `1球の最大コンボ数 ${target} を達成する`,
            getProgress: (s) => s.stats.maxCombo,
            target
        };
    });

    return list; // 30+35+25+20+15+20+20+35 = 200個ちょうど
}

const ACHIEVEMENTS = build200Achievements();

// ============================================================================
// 4. ゲーム状態管理 & セーブ/ロード
// ============================================================================
const SAVE_KEY = "neon_triangle_pinball_v1";

function createDefaultState() {
    return {
        score: 0,
        totalRunScore: 0,
        rp: 0,
        upgrades: {},          // { [id]: level }
        rebirthUpgrades: {},   // { [id]: level }
        achievements: {},      // { [id]: true }
        autoBuyEnabled: true,
        bgmVolume: 0.5,
        seVolume: 0.7,
        stats: {
            lifetimeScore: 0,
            totalBallsDropped: 0,
            manualDrops: 0,
            totalPegHits: 0,
            totalBucketsHit: 0,
            edgeBucketHits: 0,
            rebirthCount: 0,
            totalRpEarned: 0,
            feverCount: 0,
            critHits: 0,
            splitCount: 0,
            maxCombo: 0,
            playTimeSec: 0
        }
    };
}

let state = createDefaultState();

function loadGame() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            state = {
                ...createDefaultState(),
                ...parsed,
                stats: { ...createDefaultState().stats, ...(parsed.stats || {}) }
            };
            sound.setBgmVolume(state.bgmVolume);
            sound.setSeVolume(state.seVolume);
        }
    } catch (e) {
        console.error("Failed to load save:", e);
    }
}

function saveGame(notify = false) {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        if (notify) showToast("💾 セーブ完了", "進行状況をブラウザに保存しました。");
    } catch (e) {
        console.error("Failed to save:", e);
    }
}

loadGame();

// ============================================================================
// 5. アップグレード効果の集計（キャッシュ＆リアルタイム計算）
// ============================================================================
function getUpgLv(id) {
    return state.upgrades[id] || 0;
}
function getRebLv(id) {
    return state.rebirthUpgrades[id] || 0;
}

function getUpgradeCost(node, lv = getUpgLv(node.id)) {
    const discountLv = getRebLv(23) + getRebLv(27); // 割引ノード
    const discountMult = Math.max(0.25, 1 - discountLv * 0.04);
    // 強化ツリーの必要スコア
    return Math.ceil(node.baseCost * Math.pow(node.costMult, lv) * discountMult * 100);
}

function getRebirthCost(node, lv = getRebLv(node.id)) {
    // 転生スキルの必要RP
    return Math.ceil(node.baseCost * Math.pow(node.costMult, lv) * 100);
}

function computeModifiers() {
    let baseScore = 1;
    let scoreMult = 1;
    let unlockAuto = false;
    let autoSpeedBonus = 0;
    let gravityBonus = 0;
    let maxBallsBonus = 0;
    let splitChance = 0;
    let multiDropBonus = 0;
    let pegScore = 0;
    let comboMultBonus = 0;
    let bucketMultBonus = 0;
    let edgeBucketMultBonus = 0;
    let critChance = 0;
    let critMult = 3.0;
    let goldChance = 0;
    let feverGainBonus = 0;
    let feverMultBonus = 0;
    let feverDurBonus = 0;
    let synergyUpgBonus = 0;
    let burstCdBonus = 0;

    let totalUpgLevels = 0;

    for (const u of UPGRADES) {
        const lv = getUpgLv(u.id);
        if (lv <= 0) continue;
        totalUpgLevels += lv;
        const v = u.valPerLv * lv;
        switch (u.type) {
            case 'baseScore': baseScore += v; break;
            case 'scoreMult': scoreMult *= (1 + v); break;
            case 'unlockAuto': unlockAuto = true; break;
            case 'autoSpeed': autoSpeedBonus += v; break;
            case 'gravity': gravityBonus += v; break;
            case 'maxBalls': maxBallsBonus += v; break;
            case 'splitChance': splitChance += v; break;
            case 'multiDrop': multiDropBonus += v; break;
            case 'pegScore': pegScore += v; break;
            case 'comboMult': comboMultBonus += v; break;
            case 'bucketMult': bucketMultBonus += v; break;
            case 'edgeBucketMult': edgeBucketMultBonus += v; break;
            case 'critChance': critChance += v; break;
            case 'critMult': critMult += v; break;
            case 'goldChance': goldChance += v; break;
            case 'feverGain': feverGainBonus += v; break;
            case 'feverMult': feverMultBonus += v; break;
            case 'feverDur': feverDurBonus += v; break;
            case 'synergyUpgrade': synergyUpgBonus += v; break;
            case 'burstCooldown': burstCdBonus += v; break;
        }
    }

    // 転生ツリーの集計
    let rebGlobalMult = 1;
    let rebCountSynergy = 0;
    let unlockAutoBuy = false;
    let keepAutoDrop = false;
    let autoFever = false;
    let autoBurst = false;
    let rebAutoSpeed = 0;
    let rpGainMult = 1;
    let startScore = 0;
    let rebMultiDrop = 0;
    let rainbowChance = 0;
    let rebBucketMult = 0;
    let achBonusMult = 1;
    let unspentRpSynergy = 0;
    let rebMaxBalls = 0;

    for (const r of REBIRTH_UPGRADES) {
        const lv = getRebLv(r.id);
        if (lv <= 0) continue;
        const v = r.valPerLv * lv;
        switch (r.type) {
            case 'rebGlobalMult': rebGlobalMult *= (1 + v); break;
            case 'rebCountSynergy': rebCountSynergy += v; break;
            case 'unlockAutoBuy': unlockAutoBuy = true; break;
            case 'keepAutoDrop': keepAutoDrop = true; break;
            case 'autoFever': autoFever = true; break;
            case 'autoBurst': autoBurst = true; break;
            case 'rebAutoSpeed': rebAutoSpeed += v; break;
            case 'rpGainMult': rpGainMult += v; break;
            case 'startScore': startScore += v; break;
            case 'rebMultiDrop': rebMultiDrop += v; break;
            case 'rainbowChance': rainbowChance += v; break;
            case 'rebBucketMult': rebBucketMult += v; break;
            case 'achBonusMult': achBonusMult += v; break;
            case 'unspentRpSynergy': unspentRpSynergy += v; break;
            case 'rebMaxBalls': rebMaxBalls += v; break;
        }
    }

    if (keepAutoDrop) unlockAuto = true;

    // 実績ボーナス（1達成ごとに+2% × 転生増幅）
    const unlockedAchCount = Object.keys(state.achievements).length;
    const achMult = 1 + unlockedAchCount * 0.02 * achBonusMult;

    // 相乗効果計算
    const upgSynMult = 1 + totalUpgLevels * synergyUpgBonus;
    const rebCntMult = 1 + state.stats.rebirthCount * rebCountSynergy;
    const unspentRpMult = 1 + state.rp * unspentRpSynergy;

    const globalScoreMult = scoreMult * rebGlobalMult * achMult * upgSynMult * rebCntMult * unspentRpMult;

    const dropInterval = Math.max(0.06, 2.0 / (1 + autoSpeedBonus + rebAutoSpeed));
    const maxActiveBalls = Math.min(250, 20 + maxBallsBonus + rebMaxBalls);
    const feverMult = 3.0 + feverMultBonus;
    const feverDuration = 10.0 + feverDurBonus;
    const burstCooldown = Math.max(4, 20 / (1 + burstCdBonus));

    return {
        baseScore,
        globalScoreMult,
        unlockAuto,
        dropInterval,
        gravity: 680 * (1 + gravityBonus),
        maxActiveBalls,
        splitChance: Math.min(0.65, splitChance),
        multiDropTotal: 1 + multiDropBonus + rebMultiDrop,
        pegScore,
        comboMultBonus,
        bucketMult: 1 + bucketMultBonus + rebBucketMult,
        edgeBucketMult: 1 + edgeBucketMultBonus,
        critChance: Math.min(0.85, critChance),
        critMult,
        goldChance: Math.min(0.6, goldChance),
        rainbowChance: Math.min(0.4, rainbowChance),
        feverGainMult: 1 + feverGainBonus,
        feverMult,
        feverDuration,
        burstCooldown,
        unlockAutoBuy,
        autoFever,
        autoBurst,
        rpGainMult,
        startScore,
        achMult,
        totalUpgLevels
    };
}

let mods = computeModifiers();

// ============================================================================
// 6. 転生システムロジック
// ============================================================================
const BASE_REQ_SCORE = 100000000000000;
// 転生条件の必要スコア
const REBIRTH_REQ_SCORE = BASE_REQ_SCORE;

function calcRebirthGain() {
    if (state.totalRunScore < REBIRTH_REQ_SCORE) return 0;
    const base = Math.floor(Math.pow(state.totalRunScore / REBIRTH_REQ_SCORE, 0.55));
    return Math.max(1, Math.floor(base * mods.rpGainMult));
}

function executeRebirth() {
    const gain = calcRebirthGain();
    if (gain <= 0) return;

    sound.playRebirth();
    state.rp += gain;
    state.stats.rebirthCount += 1;
    state.stats.totalRpEarned += gain;

    // 通常進行のリセット
    state.upgrades = {};
    mods = computeModifiers();
    state.score = mods.startScore;
    state.totalRunScore = mods.startScore;

    // 盤面クリア
    balls.length = 0;
    feverGauge = 0;
    feverTimer = 0;

    showToast("🌌 次元転生完了！", `+${formatNum(gain)} RP を獲得しました！`, "border-purple-500 text-purple-300");
    saveGame();
    refreshAllUI();
}

// ============================================================================
// 7. ピンボール物理エンジン＆Canvas描画（上から下へ落ちる三角形レイアウト）
// ============================================================================
const pinballCanvas = document.getElementById('pinball-canvas');
const pCtx = pinballCanvas.getContext('2d');

let pw = 400;
let ph = 600;
let boardRect = { x: 0, y: 0, w: 400, h: 600 }; // 縦横比固定の盤面領域
const BOARD_ASPECT = 1.0; // ピンボール盤面(△)の縦横比を 1:1 に統一
const PEG_ROWS = 11; // 三角形の段数
let currentPegSpacing = 28;
let currentPegRadius = 4.5;
let minPegY = 0;
let maxPegY = 600;
let pegStartY = 0;
let pegRowsGrid = []; // 行ごとのピン配列（空間分割・O(1)行特定用）
let staticBoardCanvas = null; // ガイドライン・ノズル・バケット枠のオフスクリーンキャッシュ
let staticBoardFever = false;
let pegs = [];
let buckets = [];
const balls = [];
const particles = [];
const floatingTexts = [];

let autoDropTimer = 0;
let burstCooldownTimer = 0;
let feverGauge = 0; // 0 ~ 100
let feverTimer = 0; // > 0 ならフィーバー中

// スコア計測（1秒あたりの平均スコア算出用）
let recentScoreLog = []; // { time, amount }

function addScore(amount, x = pw / 2, y = ph / 2, color = '#22d3ee', isCrit = false, showPopup = true) {
    if (amount <= 0) return;
    state.score += amount;
    state.totalRunScore += amount;
    state.stats.lifetimeScore += amount;
    recentScoreLog.push({ t: performance.now(), v: amount });

    // フィーバーゲージ上昇
    if (feverTimer <= 0) {
        feverGauge = Math.min(100, feverGauge + 0.35 * mods.feverGainMult);
        if (feverGauge >= 100 && mods.autoFever) {
            activateFever();
        }
    }

    // フローティングテキスト（高負荷時・フィーバー中は上限を絞って描画コスト削減）
    const maxFloating = balls.length > 90 ? 14 : 28;
    if (showPopup && floatingTexts.length < maxFloating) {
        floatingTexts.push({
            x: x + (Math.random() - 0.5) * 16,
            y: y - 6,
            vy: -45 - Math.random() * 25,
            text: "+" + formatNum(amount),
            color: isCrit ? '#fbbf24' : color,
            alpha: 1,
            scale: isCrit ? 1.25 : 1.0
        });
    }
}

function activateFever() {
    if (feverGauge < 100 || feverTimer > 0) return;
    feverGauge = 0;
    feverTimer = mods.feverDuration;
    state.stats.feverCount += 1;
    sound.playAchievement();
    showToast("🔥 FEVER TIME突入！", `${mods.feverDuration.toFixed(1)}秒間 スコア ${mods.feverMult.toFixed(1)}倍！`, "border-amber-500 text-amber-300");
}

// 三角形ピン＆下部バケットのレイアウト構築
function rebuildBoardLayout() {
    const container = document.getElementById('pinball-container');
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5); // 高DPI端末のGPU負荷軽減
    pw = Math.max(280, rect.width);
    ph = Math.max(320, rect.height);

    pinballCanvas.width = pw * dpr;
    pinballCanvas.height = ph * dpr;
    pinballCanvas.style.width = pw + 'px';
    pinballCanvas.style.height = ph + 'px';
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 縦横比(BOARD_ASPECT)を保ったままコンテナ内に収まる最大領域を中央に配置
    let bw = pw;
    let bh = bw / BOARD_ASPECT;
    if (bh > ph) {
        bh = ph;
        bw = bh * BOARD_ASPECT;
    }
    const bx = (pw - bw) / 2;
    const by = (ph - bh) / 2;
    boardRect = { x: bx, y: by, w: bw, h: bh };

    pegs = [];
    pegRowsGrid = [];
    const maxCols = PEG_ROWS; // 頂点1ピン → 最下段11ピン
    const topMargin = by + bh * 0.12;
    const bottomMargin = bh * 0.19;
    const usableHeight = bh - bh * 0.12 - bottomMargin;

    // 三角形の高さ((PEG_ROWS - 1) * spacing)と底辺幅((maxCols - 1) * spacing)が 1:1 になるよう間隔を統一
    const triSpan = Math.max(PEG_ROWS - 1, maxCols - 1);
    const spacing = Math.min(usableHeight / triSpan, (bw * 0.88) / triSpan);
    const triHeight = (PEG_ROWS - 1) * spacing;
    const startY = topMargin + (usableHeight - triHeight) / 2;
    pegStartY = startY;
    const pegRadius = Math.max(1.8, Math.min(4.0, spacing * 0.1));
    currentPegSpacing = spacing;
    currentPegRadius = pegRadius;

    for (let r = 0; r < PEG_ROWS; r++) {
        const cols = r + 1; // 頂点1本 → 最下段11本の正三角形ピラミッド
        const rowWidth = (cols - 1) * spacing;
        const startX = bx + (bw - rowWidth) / 2;
        const y = startY + r * spacing;
        const rowArr = [];

        for (let c = 0; c < cols; c++) {
            const pegObj = {
                x: startX + c * spacing,
                y,
                r: pegRadius,
                hitAnim: 0,
                goldBoost: 0
            };
            pegs.push(pegObj);
            rowArr.push(pegObj);
        }
        pegRowsGrid.push(rowArr);
    }

    if (pegs.length > 0) {
        minPegY = pegs[0].y - pegRadius - 20;
        maxPegY = pegs[pegs.length - 1].y + pegRadius + 20;
    }

    // 画面リサイズ時に既存ボールもピン間隔に収まるサイズへ更新
    for (const b of balls) {
        b.r = calcSafeBallRadius();
    }

    // 下部バケット（11個：左右対称配置・両端ほど高倍率）
    const bucketCount = 11;
    const totalBucketW = Math.min(bw * 0.94, maxCols * spacing);
    const bStartX = bx + (bw - totalBucketW) / 2;
    const bWidth = totalBucketW / bucketCount;
    const bHeight = Math.max(26, bh * 0.075);
    const bY = by + bh - bHeight - Math.max(22, bh * 0.055);

    // 対称的な基本倍率配列
    const baseMults = [25, 10, 5, 2.5, 1.5, 1.0, 1.5, 2.5, 5, 10, 25];
    buckets = [];
    for (let i = 0; i < bucketCount; i++) {
        const isEdge = (i === 0 || i === bucketCount - 1);
        const isSubEdge = (i === 1 || i === bucketCount - 2);
        let color = '#10b981'; // 中央 (1.0x): エメラルド
        if (isEdge) color = '#f43f5e'; // 両端 (25x): ローズ
        else if (isSubEdge) color = '#fbbf24'; // 端から2番目 (10x): アンバー
        else if (i === 2 || i === bucketCount - 3) color = '#a855f7'; // 端から3番目 (5x): パープル
        else if (i === 3 || i === bucketCount - 4) color = '#3b82f6'; // 端から4番目 (2.5x): ブルー
        else if (i === 4 || i === bucketCount - 5) color = '#22d3ee'; // 端から5番目 (1.5x): シアン

        buckets.push({
            index: i,
            x: bStartX + i * bWidth,
            y: bY,
            w: bWidth,
            h: bHeight,
            baseMult: baseMults[i],
            isEdge,
            color,
            flash: 0
        });
    }

    rebuildStaticBoardLayer();
}

// 静的な盤面背景（ガイドライン・ノズル）をオフスクリーンCanvasにキャッシュ
function rebuildStaticBoardLayer() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    staticBoardCanvas = document.createElement('canvas');
    staticBoardCanvas.width = Math.max(1, Math.floor(pw * dpr));
    staticBoardCanvas.height = Math.max(1, Math.floor(ph * dpr));
    const sCtx = staticBoardCanvas.getContext('2d');
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    staticBoardFever = feverTimer > 0;

    if (buckets.length > 0) {
        const leftX = buckets[0].x;
        const rightX = buckets[buckets.length - 1].x + buckets[buckets.length - 1].w;
        const topY = boardRect.y + 14;
        const bottomY = buckets[0].y + buckets[0].h;

        sCtx.strokeStyle = staticBoardFever ? 'rgba(251, 191, 36, 0.3)' : 'rgba(34, 211, 238, 0.25)';
        sCtx.lineWidth = 2;
        sCtx.beginPath();
        sCtx.moveTo(leftX, topY);
        sCtx.lineTo(leftX, bottomY);
        sCtx.moveTo(rightX, topY);
        sCtx.lineTo(rightX, bottomY);
        sCtx.stroke();
    }

    sCtx.fillStyle = '#0f172a';
    sCtx.strokeStyle = '#22d3ee';
    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    const nozzleW = Math.max(40, boardRect.w * 0.13);
    sCtx.roundRect(boardRect.x + boardRect.w / 2 - nozzleW / 2, boardRect.y + 6, nozzleW, 18, 8);
    sCtx.fill();
    sCtx.stroke();
}

// ピンの隙間(spacing - 2 * pegRadius)に絶対に挟まらない安全なボール半径を算出
function calcSafeBallRadius() {
    const gap = Math.max(6, currentPegSpacing - currentPegRadius * 2);
    const maxSafeR = gap * 0.30; // ピンの隙間に対して十分小さく制限
    return Math.min(maxSafeR, Math.max(2.3, boardRect.w * 0.011));
}

// ボール生成
function spawnSingleBall(xOverride = null, yOverride = null, vxOverride = null, vyOverride = null, isSplitChild = false) {
    if (balls.length >= mods.maxActiveBalls) return;

    const isCrit = Math.random() < mods.critChance;
    const isRainbow = Math.random() < mods.rainbowChance;
    const isGold = !isRainbow && (Math.random() < mods.goldChance);

    let type = 'normal';
    let color = '#22d3ee';
    let mult = 1;
    if (isRainbow) {
        type = 'rainbow';
        color = '#f472b6';
        mult = 10;
    } else if (isGold) {
        type = 'gold';
        color = '#fbbf24';
        mult = 2.5;
    } else if (isCrit) {
        type = 'crit';
        color = '#fb7185';
    }

    if (isCrit) state.stats.critHits += 1;

    const centerX = boardRect.x + boardRect.w / 2;
    const spawnX = xOverride !== null ? xOverride : (centerX + (Math.random() - 0.5) * (boardRect.w * 0.08));
    const spawnY = yOverride !== null ? yOverride : (boardRect.y + boardRect.h * 0.055);
    const ballRadius = calcSafeBallRadius();

    balls.push({
        x: spawnX,
        y: spawnY,
        vx: vxOverride !== null ? vxOverride : (Math.random() - 0.5) * 45,
        vy: vyOverride !== null ? vyOverride : 20 + Math.random() * 20,
        r: ballRadius,
        type,
        color,
        mult,
        isCrit,
        combo: 0,
        canSplit: !isSplitChild,
        stuckTimer: 0
    });

    state.stats.totalBallsDropped += 1;
}

function dropBallsAction(isManual = false) {
    if (isManual) state.stats.manualDrops += 1;
    const total = mods.multiDropTotal;
    const guaranteed = Math.floor(total);
    const extraChance = total - guaranteed;
    const count = guaranteed + (Math.random() < extraChance ? 1 : 0);

    for (let i = 0; i < count; i++) {
        spawnSingleBall();
    }
}

function triggerBurstDrop() {
    if (burstCooldownTimer > 0) return;
    burstCooldownTimer = mods.burstCooldown;
    const burstCount = Math.min(18, Math.max(6, Math.floor(mods.maxActiveBalls * 0.4)));
    for (let i = 0; i < burstCount; i++) {
        setTimeout(() => spawnSingleBall(), i * 35);
    }
    sound.playUpgrade();
}

// 物理ステップ更新
function updatePhysics(dt) {
    // タイマー類更新
    state.stats.playTimeSec += dt;

    if (feverTimer > 0) {
        feverTimer = Math.max(0, feverTimer - dt);
    }

    if (burstCooldownTimer > 0) {
        burstCooldownTimer = Math.max(0, burstCooldownTimer - dt);
        if (burstCooldownTimer === 0 && mods.autoBurst) {
            triggerBurstDrop();
        }
    }

    // 自動投下
    if (mods.unlockAuto) {
        const feverSpeedBoost = feverTimer > 0 ? 1.8 : 1.0;
        autoDropTimer += dt * feverSpeedBoost;
        if (autoDropTimer >= mods.dropInterval) {
            autoDropTimer %= mods.dropInterval;
            dropBallsAction(false);
        }
    }

    const feverScoreMult = feverTimer > 0 ? mods.feverMult : 1.0;
    const subSteps = 2;
    const subDt = dt / subSteps;
    const highLoad = balls.length >= 85;
    const invSpacing = 1 / currentPegSpacing;
    const bucketTopY = buckets.length > 0 ? buckets[0].y : ph;
    const bucketLeftX = buckets.length > 0 ? buckets[0].x : 0;
    const bucketW = buckets.length > 0 ? buckets[0].w : 1;
    const bucketCount = buckets.length;

    // 画面幅に応じた跳ね返り（反発係数・横方向キック）のスケール調整
    // 基準幅 420px を 1.0 とし、800px以上の大画面でもピン間隔に見合う勢いで弾むよう上限を拡張
    const widthScale = Math.max(0.65, Math.min(2.2, boardRect.w / 420));
    const dynRestitution = Math.max(0.62, Math.min(0.92, 0.76 + (widthScale - 1.0) * 0.14));
    const dynWallRestitution = Math.max(0.58, Math.min(0.88, 0.72 + (widthScale - 1.0) * 0.14));

    for (let s = 0; s < subSteps; s++) {
        for (let i = balls.length - 1; i >= 0; i--) {
            const b = balls[i];

            b.vy += mods.gravity * subDt;
            b.vx *= 0.996;
            b.x += b.vx * subDt;
            b.y += b.vy * subDt;

            // 左右壁バウンド（バケット外側を延長した縦ガードに合わせる）
            const leftWall = (buckets.length > 0 ? buckets[0].x : boardRect.x + 6) + b.r;
            const rightWall = (buckets.length > 0 ? buckets[buckets.length - 1].x + buckets[buckets.length - 1].w : boardRect.x + boardRect.w - 6) - b.r;
            if (b.x < leftWall) {
                b.x = leftWall;
                b.vx = Math.abs(b.vx) * dynWallRestitution + 15 * widthScale;
            } else if (b.x > rightWall) {
                b.x = rightWall;
                b.vx = -Math.abs(b.vx) * dynWallRestitution - 15 * widthScale;
            }

            let stepHitCount = 0;
            const prevX = b.x;
            const prevY = b.y;

            // ピンとの円形衝突判定（Y座標から該当行のみを直接抽出してO(1)に近い判定に高速化）
            if (b.y >= minPegY && b.y <= maxPegY) {
                const minDist = b.r + currentPegRadius;
                const minDistSq = minDist * minDist;
                const approxRow = Math.floor((b.y - pegStartY) * invSpacing);
                const rStart = Math.max(0, approxRow);
                const rEnd = Math.min(PEG_ROWS - 1, approxRow + 1);

                for (let r = rStart; r <= rEnd; r++) {
                    const rowPegs = pegRowsGrid[r];
                    for (let c = 0; c < rowPegs.length; c++) {
                        const p = rowPegs[c];
                        const dy = b.y - p.y;
                        if (dy > minDist || dy < -minDist) continue;
                        const dx = b.x - p.x;
                        if (dx > minDist || dx < -minDist) continue;
                        const distSq = dx * dx + dy * dy;

                        if (distSq < minDistSq && distSq > 0.0001) {
                            stepHitCount++;
                            const dist = Math.sqrt(distSq);
                            const nx = dx / dist;
                            const ny = dy / dist;

                            // めり込み解消
                            b.x = p.x + nx * (minDist + 0.5);
                            b.y = p.y + ny * (minDist + 0.5);

                            // 反射ベクトル＋わずかなランダム揺らぎ（真上に無限バウンド防止）
                            const dot = b.vx * nx + b.vy * ny;
                            const kickScale = Math.pow(widthScale, 1.15); // 広い盤面ではピン間隔に比例して横推進力を強める
                            const sideKick = nx * (62 * kickScale);
                            const upPop = (ny < 0 ? -24 * (widthScale - 0.8) : 0); // 広い画面ほどピン衝突時に少し上へ跳ね上がる演出
                            b.vx = (b.vx - 2 * dot * nx) * dynRestitution + sideKick + (Math.random() - 0.5) * (45 * kickScale);
                            b.vy = (b.vy - 2 * dot * ny) * dynRestitution + upPop;

                            // 頂点真上での完全静止バウンドのみ防止
                            if (Math.abs(b.vx) < 18 * widthScale) {
                                b.vx += (nx >= 0 ? 1 : -1) * ((22 + Math.random() * 18) * widthScale);
                            }

                            // ピンヒット効果
                            p.hitAnim = 1.0;
                            if (b.type === 'gold' || b.type === 'rainbow') {
                                p.goldBoost = 5.0;
                            }
                            b.combo += 1;
                            state.stats.totalPegHits += 1;
                            if (b.combo > state.stats.maxCombo) {
                                state.stats.maxCombo = b.combo;
                            }

                            sound.playPeg(b.combo);

                            // ピン接触スコア加算
                            if (mods.pegScore > 0 || p.goldBoost > 0) {
                                const pegBase = mods.pegScore + (p.goldBoost > 0 ? mods.baseScore * 0.5 : 0);
                                const critFactor = b.isCrit ? mods.critMult : 1;
                                const gain = pegBase * b.mult * critFactor * mods.globalScoreMult * feverScoreMult * 0.5;
                                if (gain > 0) addScore(gain, p.x, p.y, '#f472b6', b.isCrit);
                            }

                            // 分裂判定
                            if (b.canSplit && Math.random() < mods.splitChance) {
                                b.canSplit = false;
                                state.stats.splitCount += 1;
                                spawnSingleBall(b.x, b.y, -b.vx * 0.9, b.vy * 0.9, true);
                            }
                        }
                    }
                }
            }

            // ピン間での挟まり・停滞検知と強制脱出
            const movedSq = (b.x - prevX) * (b.x - prevX) + (b.y - prevY) * (b.y - prevY);
            if (stepHitCount >= 2 || movedSq < 0.04) {
                b.stuckTimer = (b.stuckTimer || 0) + subDt;
                if (b.stuckTimer > 0.12) {
                    const escapeDir = b.x < boardRect.x + boardRect.w / 2 ? 1 : -1;
                    b.x += escapeDir * (b.r * 0.8);
                    b.y += b.r * 0.6;
                    b.vx = escapeDir * (60 + Math.random() * 40);
                    b.vy = Math.max(b.vy, 110);
                    b.stuckTimer = 0;
                }
            } else {
                b.stuckTimer = 0;
            }

            // バケット到達判定
            if (bucketCount > 0 && b.y + b.r >= bucketTopY) {
                // X座標からバケットインデックスをO(1)計算
                const idx = Math.max(0, Math.min(bucketCount - 1, Math.floor((b.x - bucketLeftX) / bucketW)));
                const hitBucket = buckets[idx];

                hitBucket.flash = 1.0;
                state.stats.totalBucketsHit += 1;
                if (hitBucket.isEdge) state.stats.edgeBucketHits += 1;

                const edgeBonus = hitBucket.isEdge ? mods.edgeBucketMult : 1.0;
                const totalBucketMult = hitBucket.baseMult * mods.bucketMult * edgeBonus;
                const comboFactor = 1 + b.combo * (0.05 * (1 + mods.comboMultBonus));
                const critFactor = b.isCrit ? mods.critMult : 1.0;

                // ピンボールで得られるスコアを50%ダウン (0.5倍)
                const finalScore = mods.baseScore * totalBucketMult * comboFactor * b.mult * critFactor * mods.globalScoreMult * feverScoreMult * 0.5;

                // バケット回収時は盤面上のスコアポップアップを表示しない(showPopup = false)
                addScore(finalScore, b.x, hitBucket.y, hitBucket.color, b.isCrit || hitBucket.isEdge, false);
                sound.playBucket(totalBucketMult);

                balls.splice(i, 1);
            } else if (b.y > boardRect.y + boardRect.h + 40) {
                balls.splice(i, 1);
            }
        }
    }

    // ピンのアニメーション減衰
    for (const p of pegs) {
        if (p.hitAnim > 0) p.hitAnim = Math.max(0, p.hitAnim - dt * 3.5);
        if (p.goldBoost > 0) p.goldBoost = Math.max(0, p.goldBoost - dt);
    }
    for (const bk of buckets) {
        if (bk.flash > 0) bk.flash = Math.max(0, bk.flash - dt * 3.0);
    }

    // パーティクル更新
    for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt * 2.2;
        if (pt.life <= 0) particles.splice(i, 1);
    }

    // フローティングテキスト更新
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.alpha -= dt * 1.15;
        if (ft.alpha <= 0) floatingTexts.splice(i, 1);
    }
}

// ピンボールCanvas描画
function renderPinball() {
    pCtx.clearRect(0, 0, pw, ph);
    const now = performance.now();
    const isFever = feverTimer > 0;
    const highLoad = balls.length >= 85;

    // キャッシュ済みの静的盤面（ガイドライン・ノズル）を一括転送
    if (!staticBoardCanvas || staticBoardFever !== isFever) {
        rebuildStaticBoardLayer();
    }
    pCtx.drawImage(staticBoardCanvas, 0, 0, pw, ph);

    // 下部バケット描画（上開き「凵」型・底辺角丸・ヒット時は薄い発光背景）
    for (const bk of buckets) {
        const left = bk.x + 1;
        const right = bk.x + bk.w - 1;
        const top = bk.y;
        const bottom = bk.y + bk.h;
        const r = Math.min(6, (right - left) * 0.25, bk.h * 0.3);

        // 上端は直角、下端の左右のみ角丸のパスを作成
        pCtx.beginPath();
        pCtx.moveTo(left, top);
        pCtx.lineTo(left, bottom - r);
        pCtx.quadraticCurveTo(left, bottom, left + r, bottom);
        pCtx.lineTo(right - r, bottom);
        pCtx.quadraticCurveTo(right, bottom, right, bottom - r);
        pCtx.lineTo(right, top);

        // ベース背景塗りつぶし
        pCtx.fillStyle = bk.isEdge ? 'rgba(244, 63, 94, 0.22)' : 'rgba(15, 23, 42, 0.85)';
        pCtx.fill();

        // ボール回収時の薄いフラッシュ背景
        if (bk.flash > 0) {
            pCtx.save();
            pCtx.globalAlpha = Math.min(0.32, bk.flash * 0.32);
            pCtx.fillStyle = bk.color;
            pCtx.fill();
            pCtx.restore();
        }
 
        // 上辺を開けた「凵」型枠線（左上 → 左下角丸 → 右下角丸 → 右上）
        pCtx.strokeStyle = bk.color;
        pCtx.lineWidth = 1;
        pCtx.beginPath();
        pCtx.moveTo(left, top);
        pCtx.lineTo(left, bottom - r);
        pCtx.quadraticCurveTo(left, bottom, left + r, bottom);
        pCtx.lineTo(right - r, bottom);
        pCtx.quadraticCurveTo(right, bottom, right, bottom - r);
        pCtx.lineTo(right, top);
        pCtx.stroke();
    }

    // 三角形配列のピン描画（通常ピンを1パスにまとめてドローコール削減）
    pCtx.fillStyle = '#38bdf8';
    pCtx.beginPath();
    for (const p of pegs) {
        if (p.hitAnim <= 0.05 && p.goldBoost <= 0) {
            pCtx.moveTo(p.x + p.r, p.y);
            pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        }
    }
    pCtx.fill();
 
    // ヒット発光中・ゴールド状態のピンのみ個別描画
    for (const p of pegs) {
        if (p.hitAnim <= 0.05 && p.goldBoost <= 0) continue;
        if (!highLoad) {
            const glowR = p.r + p.hitAnim * 4.5;
            pCtx.beginPath();
            pCtx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
            pCtx.fillStyle = p.goldBoost > 0 ? 'rgba(251, 191, 36, 0.32)' : 'rgba(34, 211, 238, 0.32)';
            pCtx.fill();
        }
        pCtx.beginPath();
        pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        pCtx.fillStyle = p.hitAnim > 0.2
            ? '#ffffff'
            : (p.goldBoost > 0 ? '#fbbf24' : '#38bdf8');
        pCtx.fill();
    }

    // パーティクル描画
    for (const pt of particles) {
        pCtx.globalAlpha = Math.max(0, pt.life);
        pCtx.fillStyle = pt.color;
        pCtx.beginPath();
        pCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        pCtx.fill();
    }

    // ボール本体描画（通常球を1パスにバッチ処理して大幅高速化）
    pCtx.fillStyle = '#22d3ee';
    pCtx.beginPath();
    for (const b of balls) {
        if (b.type === 'normal' && !b.isCrit) {
            pCtx.moveTo(b.x + b.r, b.y);
            pCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        }
    }
    pCtx.fill();
 
    // 特殊球・クリティカル球の描画
    const rainbowHue = (now * 0.3) % 360;
    for (const b of balls) {
        if (b.type === 'normal' && !b.isCrit) continue;
        const fillCol = b.type === 'rainbow'
            ? `hsl(${rainbowHue}, 90%, 65%)`
            : b.color;
        
        pCtx.fillStyle = fillCol;
        pCtx.beginPath();
        pCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        pCtx.fill();
    }

    // スコアポップアップ描画
    for (const ft of floatingTexts) {
        pCtx.globalAlpha = Math.max(0, ft.alpha);
        pCtx.fillStyle = ft.color;
        pCtx.font = `900 ${Math.round(12 * ft.scale)}px Inter, sans-serif`;
        pCtx.fillText(ft.text, ft.x, ft.y);
    }
    pCtx.globalAlpha = 1;
}

// ============================================================================
// 8. インタラクティブ・スキルツリー描画クラス（強化100 & 転生50 共通）
// ============================================================================
class InteractiveSkillTree {
    constructor(canvasId, wrapperId, nodes, isRebirth = false) {
        this.canvas = document.getElementById(canvasId);
        this.wrapper = document.getElementById(wrapperId);
        this.ctx = this.canvas.getContext('2d');
        this.nodes = nodes;
        this.isRebirth = isRebirth;

        this.camX = 0;
        this.camY = 0;
        this.zoom = 0.85;
        this.selectedId = 0;

        this.isDragging = false;
        this.dragMoved = false;
        this.lastX = 0;
        this.lastY = 0;
        this.dirty = true; // 変更時のみ再描画するダーティフラグ

        this.bindEvents();
    }

    markDirty() {
        this.dirty = true;
    }

    resize() {
        if (!this.wrapper) return;
        const rect = this.wrapper.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        this.w = rect.width;
        this.h = rect.height;
        this.canvas.width = this.w * dpr;
        this.canvas.height = this.h * dpr;
        this.canvas.style.width = this.w + 'px';
        this.canvas.style.height = this.h + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.dirty = true;
    }

    centerView() {
        // PC幅(sm以上)では右側の詳細パネル分だけ少し左にオフセット
        const isDesktopOverlay = window.innerWidth >= 640;
        this.camX = isDesktopOverlay ? -140 : 0;
        this.camY = 0;
        this.zoom = isDesktopOverlay ? 0.85 : 0.55;
        this.dirty = true;
    }

    screenToWorld(sx, sy) {
        const wx = (sx - this.w / 2 - this.camX) / this.zoom;
        const wy = (sy - this.h / 2 - this.camY) / this.zoom;
        return { x: wx, y: wy };
    }

    bindEvents() {
        const getPos = (e) => {
            const rect = this.canvas.getBoundingClientRect();
            if (e.touches && e.touches.length > 0) {
                return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
            }
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        };

        const onDown = (e) => {
            const pos = getPos(e);
            this.isDragging = true;
            this.dragMoved = false;
            this.lastX = pos.x;
            this.lastY = pos.y;
        };

        const onMove = (e) => {
            if (!this.isDragging) return;
            const pos = getPos(e);
            const dx = pos.x - this.lastX;
            const dy = pos.y - this.lastY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.dragMoved = true;
            this.camX += dx;
            this.camY += dy;
            this.lastX = pos.x;
            this.lastY = pos.y;
            this.dirty = true;
        };

        const onUp = (e) => {
            if (!this.isDragging) return;
            this.isDragging = false;
            if (!this.dragMoved) {
                // クリック判定
                const pos = e.changedTouches
                    ? {
                        x: e.changedTouches[0].clientX - this.canvas.getBoundingClientRect().left,
                        y: e.changedTouches[0].clientY - this.canvas.getBoundingClientRect().top
                    }
                    : getPos(e);
                const world = this.screenToWorld(pos.x, pos.y);
                this.handleNodeClick(world.x, world.y);
            }
        };

        this.canvas.addEventListener('mousedown', onDown);
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);

        this.canvas.addEventListener('touchstart', onDown, { passive: true });
        this.canvas.addEventListener('touchmove', onMove, { passive: true });
        this.canvas.addEventListener('touchend', onUp);

        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.12 : 0.89;
            this.zoom = Math.max(0.25, Math.min(2.2, this.zoom * factor));
            this.dirty = true;
        }, { passive: false });
    }

    isNodeUnlocked(node) {
        if (node.reqId === null) return true;
        const reqLv = this.isRebirth ? getRebLv(node.reqId) : getUpgLv(node.reqId);
        return reqLv > 0;
    }

    handleNodeClick(wx, wy) {
        const hitR = 26;
        for (const node of this.nodes) {
            const dx = wx - node.x;
            const dy = wy - node.y;
            if (dx * dx + dy * dy <= hitR * hitR) {
                this.selectedId = node.id;
                this.dirty = true;
                updateTreeDetailCard(this.isRebirth);
                return;
            }
        }
    }

    render() {
        if (!this.w || !this.h || !this.dirty) return;
        this.dirty = true;
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.w, this.h);

        ctx.save();
        ctx.translate(this.w / 2 + this.camX, this.h / 2 + this.camY);
        ctx.scale(this.zoom, this.zoom);

        // 画面外（ビューポート外）のノードをスキップするための可視範囲計算
        const margin = 60 / this.zoom;
        const viewLeft = (-this.w / 2 - this.camX) / this.zoom - margin;
        const viewRight = (this.w / 2 - this.camX) / this.zoom + margin;
        const viewTop = (-this.h / 2 - this.camY) / this.zoom - margin;
        const viewBottom = (this.h / 2 - this.camY) / this.zoom + margin;

        // 1. 接続線の描画
        for (const node of this.nodes) {
            if (node.reqId === null) continue;
            const parent = this.nodes[node.reqId];
            if (!parent) continue;

            const lv = this.isRebirth ? getRebLv(node.id) : getUpgLv(node.id);
            const unlocked = this.isNodeUnlocked(node);

            ctx.beginPath();
            ctx.moveTo(parent.x, parent.y);
            ctx.lineTo(node.x, node.y);
            ctx.lineWidth = lv > 0 ? 3.5 : 1.8;
            ctx.strokeStyle = lv > 0
                ? node.color
                : (unlocked ? 'rgba(148, 163, 184, 0.45)' : 'rgba(51, 65, 85, 0.28)');
            ctx.stroke();
        }

        // 2. ノードの描画
        const currency = this.isRebirth ? state.rp : state.score;

        for (const node of this.nodes) {
            // ビューポート外のノードは描画をスキップ
            if (node.x < viewLeft || node.x > viewRight || node.y < viewTop || node.y > viewBottom) continue;

            const lv = this.isRebirth ? getRebLv(node.id) : getUpgLv(node.id);
            const unlocked = this.isNodeUnlocked(node);
            const isMax = lv >= node.maxLv;
            const cost = this.isRebirth ? getRebirthCost(node, lv) : getUpgradeCost(node, lv);
            const canAfford = unlocked && !isMax && currency >= cost;
            const isSelected = node.id === this.selectedId;

            const radius = node.id === 0 ? 24 : 18;

            ctx.save();

            // 購入可能オーラ
            if (canAfford) {
                ctx.beginPath();
                ctx.arc(node.x, node.y, radius + 5, 0, Math.PI * 2);
                ctx.fillStyle = this.isRebirth ? 'rgba(192, 132, 252, 0.25)' : 'rgba(34, 211, 238, 0.25)';
                ctx.fill();
            }

            // 選択リング
            if (isSelected) {
                ctx.beginPath();
                ctx.arc(node.x, node.y, radius + 7, 0, Math.PI * 2);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }

            // ノード円本体
            ctx.beginPath();
            ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
            if (isMax) {
                ctx.fillStyle = node.color;
            } else if (lv > 0) {
                ctx.fillStyle = '#0f172a';
            } else if (unlocked) {
                ctx.fillStyle = '#1e293b';
            } else {
                ctx.fillStyle = '#090d16';
            }
            ctx.fill();

            ctx.lineWidth = lv > 0 ? 3 : 1.5;
            ctx.strokeStyle = unlocked ? node.color : '#334155';
            ctx.stroke();

            // レベル表示テキスト
            ctx.fillStyle = isMax ? '#090d16' : (unlocked ? '#f8fafc' : '#475569');
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (!unlocked) {
                ctx.fillText('🔒', node.x, node.y);
            } else {
                ctx.fillText(`${lv}/${node.maxLv}`, node.x, node.y);
            }

            // ズームが近い場合はノード名ラベルも描画
            if (this.zoom >= 0.72 && unlocked) {
                ctx.fillStyle = '#cbd5e1';
                ctx.font = 'bold 10px "Noto Sans JP", sans-serif';
                ctx.fillText(node.name, node.x, node.y + radius + 11);
            }

            ctx.restore();
        }

        ctx.restore();
    }
}

const upgTree = new InteractiveSkillTree('upg-tree-canvas', 'upg-tree-wrapper', UPGRADES, false);
const rebTree = new InteractiveSkillTree('reb-tree-canvas', 'reb-tree-wrapper', REBIRTH_UPGRADES, true);

// ============================================================================
// 9. ノード購入処理＆UI更新ロジック
// ============================================================================
function buyUpgradeNode(nodeId, buyMax = false) {
    const node = UPGRADES[nodeId];
    if (!node || !upgTree.isNodeUnlocked(node)) return false;

    let bought = false;
    while (true) {
        const lv = getUpgLv(nodeId);
        if (lv >= node.maxLv) break;
        const cost = getUpgradeCost(node, lv);
        if (state.score < cost) break;

        state.score -= cost;
        state.upgrades[nodeId] = lv + 1;
        bought = true;
        if (!buyMax) break;
    }

    if (bought) {
        mods = computeModifiers();
        sound.playUpgrade();
        upgTree.markDirty();
        updateTreeDetailCard(false);
        refreshAllUI();
    }
    return bought;
}

function buyCheapestUpgrade() {
    let bestNode = null;
    let bestCost = Infinity;

    for (const node of UPGRADES) {
        if (!upgTree.isNodeUnlocked(node)) continue;
        const lv = getUpgLv(node.id);
        if (lv >= node.maxLv) continue;
        const cost = getUpgradeCost(node, lv);
        if (state.score >= cost && cost < bestCost) {
            bestCost = cost;
            bestNode = node;
        }
    }

    if (bestNode) {
        upgTree.selectedId = bestNode.id;
        buyUpgradeNode(bestNode.id, false);
    }
}

function buyRebirthNode(nodeId) {
    const node = REBIRTH_UPGRADES[nodeId];
    if (!node || !rebTree.isNodeUnlocked(node)) return false;

    const lv = getRebLv(nodeId);
    if (lv >= node.maxLv) return false;
    const cost = getRebirthCost(node, lv);
    if (state.rp < cost) return false;

    state.rp -= cost;
    state.rebirthUpgrades[nodeId] = lv + 1;
    mods = computeModifiers();
    sound.playUpgrade();
    rebTree.markDirty();
    updateTreeDetailCard(true);
    refreshAllUI();
    return true;
}

function buyCheapestRebirth() {
    let bestNode = null;
    let bestCost = Infinity;

    for (const node of REBIRTH_UPGRADES) {
        if (!rebTree.isNodeUnlocked(node)) continue;
        const lv = getRebLv(node.id);
        if (lv >= node.maxLv) continue;
        const cost = getRebirthCost(node, lv);
        if (state.rp >= cost && cost < bestCost) {
            bestCost = cost;
            bestNode = node;
        }
    }

    if (bestNode) {
        rebTree.selectedId = bestNode.id;
        buyRebirthNode(bestNode.id);
    }
}

function updateTreeDetailCard(isRebirth) {
    if (!isRebirth) {
        const node = UPGRADES[upgTree.selectedId] || UPGRADES[0];
        const lv = getUpgLv(node.id);
        const unlocked = upgTree.isNodeUnlocked(node);
        const isMax = lv >= node.maxLv;
        const cost = getUpgradeCost(node, lv);

        document.getElementById('upg-card-branch').textContent = node.branchName;
        document.getElementById('upg-card-branch').style.color = node.color;
        document.getElementById('upg-card-name').textContent = unlocked ? node.name : `🔒 ${node.name}`;
        document.getElementById('upg-card-level').textContent = `Lv. ${lv} / ${node.maxLv}`;
        document.getElementById('upg-card-desc').textContent = unlocked
            ? node.desc
            : `前提ノード「${UPGRADES[node.reqId]?.name || ''}」をLv.1以上にすると解放されます。`;
        document.getElementById('upg-card-effect').textContent = `現在効果: ${node.formatEffect(lv)}`;

        const btnOne = document.getElementById('btn-upg-buy-one');
        const btnMax = document.getElementById('btn-upg-buy-max');
        const costSpan = document.getElementById('upg-card-cost');

        if (isMax) {
            costSpan.textContent = "MAX";
            btnOne.disabled = true;
            btnMax.disabled = true;
        } else {
            costSpan.textContent = formatNum(cost);
            const canBuy = unlocked && state.score >= cost;
            btnOne.disabled = !canBuy;
            btnMax.disabled = !canBuy;
        }
    } else {
        const node = REBIRTH_UPGRADES[rebTree.selectedId] || REBIRTH_UPGRADES[0];
        const lv = getRebLv(node.id);
        const unlocked = rebTree.isNodeUnlocked(node);
        const isMax = lv >= node.maxLv;
        const cost = getRebirthCost(node, lv);

        document.getElementById('reb-card-branch').textContent = node.branchName;
        document.getElementById('reb-card-branch').style.color = node.color;
        document.getElementById('reb-card-name').textContent = unlocked ? node.name : `🔒 ${node.name}`;
        document.getElementById('reb-card-level').textContent = `Lv. ${lv} / ${node.maxLv}`;
        document.getElementById('reb-card-desc').textContent = unlocked
            ? node.desc
            : `前提ノード「${REBIRTH_UPGRADES[node.reqId]?.name || ''}」を習得すると解放されます。`;
        document.getElementById('reb-card-effect').textContent = `現在効果: ${node.formatEffect(lv)}`;

        const btnOne = document.getElementById('btn-reb-buy-one');
        const costSpan = document.getElementById('reb-card-cost');
        if (isMax) {
            costSpan.textContent = "MAX";
            btnOne.disabled = true;
        } else {
            costSpan.textContent = formatNum(cost);
            btnOne.disabled = !(unlocked && state.rp >= cost);
        }
    }
}

// ============================================================================
// 10. 実績チェック＆実績リストUI生成（200種類）
// ============================================================================
let currentAchFilter = 'all';

function checkAchievements() {
    let newlyUnlocked = 0;
    for (const ach of ACHIEVEMENTS) {
        if (state.achievements[ach.id]) continue;
        const prog = ach.getProgress(state);
        if (prog >= ach.target) {
            state.achievements[ach.id] = true;
            newlyUnlocked++;
            if (newlyUnlocked <= 3) {
                showToast(`🏆 実績解除: ${ach.title}`, ach.desc, "border-amber-500 text-amber-300");
            }
        }
    }
    if (newlyUnlocked > 0) {
        mods = computeModifiers();
        sound.playAchievement();
        renderAchievementsList();
    }
}

function renderAchievementsList() {
    const container = document.getElementById('ach-list-container');
    const unlockedCount = Object.keys(state.achievements).length;
    document.getElementById('ach-unlocked-count').textContent = unlockedCount;
    document.getElementById('tab-ach-count').textContent = unlockedCount;
    document.getElementById('ach-total-mult').textContent = `+${Math.round((mods.achMult - 1) * 100)}%`;

    const frag = document.createDocumentFragment();
    for (const ach of ACHIEVEMENTS) {
        const isUnlocked = !!state.achievements[ach.id];
        if (currentAchFilter === 'unlocked' && !isUnlocked) continue;
        if (currentAchFilter === 'locked' && isUnlocked) continue;

        const prog = Math.min(ach.target, ach.getProgress(state));
        const pct = Math.min(100, Math.floor((prog / ach.target) * 100));

        const card = document.createElement('div');
        card.className = isUnlocked
            ? 'bg-amber-950/30 border border-amber-500/40 rounded-xl p-2.5 flex flex-col justify-between'
            : 'bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 flex flex-col justify-between opacity-75';

        card.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-1">
          <span class="font-bold text-xs ${isUnlocked ? 'text-amber-300' : 'text-slate-300'}">
            ${isUnlocked ? '🏆' : '🔒'} ${ach.title}
          </span>
          <span class="text-[10px] font-bold ${isUnlocked ? 'text-emerald-400' : 'text-slate-500'}">
            ${isUnlocked ? '達成済' : `${pct}%`}
          </span>
        </div>
        <p class="text-[11px] text-slate-400 mt-1">${ach.desc}</p>
      </div>
      <div class="mt-2">
        <div class="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
          <div class="h-full ${isUnlocked ? 'bg-amber-400' : 'bg-cyan-500'}" style="width: ${pct}%"></div>
        </div>
        <div class="text-[10px] text-slate-500 text-right mt-0.5">${formatNum(prog)} / ${formatNum(ach.target)}</div>
      </div>
    `;
        frag.appendChild(card);
    }
    container.innerHTML = '';
    container.appendChild(frag);
}

// ============================================================================
// 11. 統計＆全体UIリフレッシュ
// ============================================================================
function renderStats() {
    const s = state.stats;
    const items = [
        { label: '累計獲得スコア', val: formatNum(s.lifetimeScore) },
        { label: '現在周回のスコア', val: formatNum(state.totalRunScore) },
        { label: '累計投下ボール数', val: formatNum(s.totalBallsDropped) },
        { label: '手動クリック投下数', val: formatNum(s.manualDrops) },
        { label: '累計ピン衝突数', val: formatNum(s.totalPegHits) },
        { label: 'バケット回収数', val: formatNum(s.totalBucketsHit) },
        { label: '両端バケット命中数', val: formatNum(s.edgeBucketHits) },
        { label: '転生回数', val: `${s.rebirthCount} 回` },
        { label: '累計獲得RP', val: formatNum(s.totalRpEarned) },
        { label: 'フィーバー発動回数', val: `${s.feverCount} 回` },
        { label: 'クリティカル発生数', val: formatNum(s.critHits) },
        { label: 'ボール分裂回数', val: formatNum(s.splitCount) },
        { label: '最大コンボ数', val: `${s.maxCombo} コンボ` },
        { label: '総合スコア倍率', val: `x${formatNum(mods.globalScoreMult)}` },
        { label: 'プレイ時間', val: `${Math.floor(s.playTimeSec / 60)}分 ${Math.floor(s.playTimeSec % 60)}秒` }
    ];

    const grid = document.getElementById('stats-grid');
    grid.innerHTML = items.map(it => `
    <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
      <div class="text-[10px] text-slate-400">${it.label}</div>
      <div class="font-black text-sm text-slate-100 mt-0.5">${it.val}</div>
    </div>
  `).join('');
}

let lastBucketBarSignature = '';

function renderBucketMultBar() {
    const bar = document.getElementById('bucket-mult-bar');
    if (!bar || buckets.length === 0) return;
    const feverScoreMult = feverTimer > 0 ? mods.feverMult : 1.0;

    // 色ごと（同じバケット色・倍率ごと）にまとめて、倍率の低い順にソート
    const uniqueByColor = new Map();
    for (const bk of buckets) {
        const edgeBonus = bk.isEdge ? mods.edgeBucketMult : 1.0;
        const dispMult = bk.baseMult * mods.bucketMult * edgeBonus;
        // 通常球・コンボ0時の現在の獲得スコア目安を算出
        const gainScore = mods.baseScore * dispMult * mods.globalScoreMult * feverScoreMult * 0.5;
        const key = `${bk.color}_${bk.baseMult}`;
        if (!uniqueByColor.has(key)) {
            uniqueByColor.set(key, { color: bk.color, dispMult, gainScore });
        }
    }

    const sorted = Array.from(uniqueByColor.values()).sort((a, b) => a.dispMult - b.dispMult);
    const sig = sorted.map(it => `${it.color}:${formatNum(it.dispMult)}:${formatNum(it.gainScore)}`).join('|');
    if (sig === lastBucketBarSignature) return; // 変化がなければDOM更新をスキップ
    lastBucketBarSignature = sig;

    bar.innerHTML = sorted.map((item) => {
        let textClass = 'text-cyan-300';
        if (item.color === '#f43f5e') textClass = 'text-rose-300';
        else if (item.color === '#fbbf24') textClass = 'text-amber-300';
        else if (item.color === '#a855f7') textClass = 'text-purple-300';
        else if (item.color === '#3b82f6') textClass = 'text-blue-300';
        else if (item.color === '#10b981') textClass = 'text-emerald-300';

        return `<div class="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold leading-tight">
            <span class="inline-block w-2 h-2 rounded-sm shrink-0" style="background-color: ${item.color}; box-shadow: 0 0 6px ${item.color};"></span>
            <span class="${textClass}">x${formatNum(item.dispMult)}</span>
            <span class="text-slate-300 font-semibold">(+${formatNum(item.gainScore)})</span>
        </div>`;
    }).join('');
}

function refreshAllUI() {
    // スコア・RP
    document.getElementById('ui-score').textContent = formatNum(state.score);
    document.getElementById('ui-rp').textContent = formatNum(state.rp);
    document.getElementById('ui-ach-bonus').textContent = `+${Math.round((mods.achMult - 1) * 100)}%`;

    // 1秒あたりスコア計算
    const now = performance.now();
    recentScoreLog = recentScoreLog.filter(item => now - item.t <= 3000);
    let sum3s = 0;
    for (let i = 0; i < recentScoreLog.length; i++) sum3s += recentScoreLog[i].v;
    // ログ配列が肥大化しすぎないよう上限を制限
    if (recentScoreLog.length > 400) {
        recentScoreLog = recentScoreLog.slice(-400);
    }
    document.getElementById('ui-sps').textContent = formatNum(sum3s / 3);

    // ピンボール左パネル情報
    document.getElementById('ui-active-balls').textContent = `${balls.length} / ${mods.maxActiveBalls}`;
    document.getElementById('ui-drop-rate').textContent = mods.unlockAuto ? `${mods.dropInterval.toFixed(2)}秒` : '未解放';
    document.getElementById('ui-combo').textContent = state.stats.maxCombo;
    document.getElementById('ui-drop-count-badge').textContent = `x${mods.multiDropTotal.toFixed(1)}`;

    // フィーバーUI
    const feverBar = document.getElementById('fever-bar');
    const feverBadge = document.getElementById('fever-badge');
    const feverBtn = document.getElementById('btn-fever-trigger');

    if (feverTimer > 0) {
        const barScale = 1 - (feverTimer / mods.feverDuration);
        feverBar.style.transform = `scaleX(${Math.max(0, Math.min(1, barScale))})`;
        feverBadge.classList.remove('invisible', 'opacity-0');
        document.getElementById('fever-mult-text').textContent = mods.feverMult.toFixed(1);
        document.getElementById('fever-timer-text').textContent = feverTimer.toFixed(1);
        feverBtn.classList.add('hidden');
    } else {
        const barScale = 1 - (feverGauge / 100);
        feverBar.style.transform = `scaleX(${Math.max(0, Math.min(1, barScale))})`;
        feverBadge.classList.add('invisible', 'opacity-0');
        if (feverGauge >= 100) feverBtn.classList.remove('hidden');
        else feverBtn.classList.add('hidden');
    }

    // 一斉投下クールダウン
    const burstCdEl = document.getElementById('ui-burst-cd');
    burstCdEl.textContent = burstCooldownTimer > 0 ? `${burstCooldownTimer.toFixed(1)}s` : 'READY';

    // 転生UI
    const rebGain = calcRebirthGain();
    document.getElementById('reb-count-text').textContent = state.stats.rebirthCount;
    document.getElementById('reb-req-text').textContent = formatNum(REBIRTH_REQ_SCORE);
    document.getElementById('reb-gain-text').textContent = formatNum(rebGain);
    document.getElementById('btn-do-rebirth').disabled = rebGain <= 0;

    // 転生可能時のタブ「●」点滅表示
    const rebReadyDot = document.getElementById('tab-reb-ready-dot');
    if (rebReadyDot) rebReadyDot.classList.toggle('hidden', rebGain <= 0);

    // タブカウント更新
    const upgUnlocked = Object.values(state.upgrades).filter(v => v > 0).length;
    const rebUnlocked = Object.values(state.rebirthUpgrades).filter(v => v > 0).length;
    document.getElementById('tab-upg-count').textContent = upgUnlocked;
    document.getElementById('tab-reb-count').textContent = rebUnlocked;

    // 自動強化ボタン表示切替
    const autoBuyBtn = document.getElementById('btn-upg-autobuy-toggle');
    if (mods.unlockAutoBuy) {
        autoBuyBtn.classList.remove('hidden');
        autoBuyBtn.textContent = `🤖 自動強化: ${state.autoBuyEnabled ? 'ON' : 'OFF'}`;
    } else {
        autoBuyBtn.classList.add('hidden');
    }

    renderBucketMultBar();
    updateTreeDetailCard(false);
    updateTreeDetailCard(true);
}

// ============================================================================
// 12. イベントリスナー登録
// ============================================================================
function setupEventListeners() {
    // 手動ボール投下（キャンバスクリック・スペースキー）
    pinballCanvas.addEventListener('pointerdown', () => {
        sound.init();
        dropBallsAction(true);
    });

    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && document.activeElement.tagName !== 'TEXTAREA') {
            e.preventDefault();
            sound.init();
            dropBallsAction(true);
        }
    });

    // ブラウザの自動再生制限対策：最初のユーザー操作でAudioContextを解放
    const unlockAudio = () => {
        sound.init();
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    // 一斉投下 & フィーバー発動
    document.getElementById('btn-burst-drop').addEventListener('click', triggerBurstDrop);
    document.getElementById('btn-fever-trigger').addEventListener('click', activateFever);

    // サウンド切替
    const btnSound = document.getElementById('btn-sound');
    btnSound.addEventListener('click', () => {
        sound.init();
        sound.muted = !sound.muted;
        btnSound.textContent = sound.muted ? '🔇' : '🔊';
    });

    // BGM・効果音 音量スライダー
    const sliderBgm = document.getElementById('slider-bgm-vol');
    const textBgm = document.getElementById('ui-bgm-vol-text');
    const sliderSe = document.getElementById('slider-se-vol');
    const textSe = document.getElementById('ui-se-vol-text');

    sliderBgm.value = Math.round(state.bgmVolume * 100);
    textBgm.textContent = `${sliderBgm.value}%`;
    sliderSe.value = Math.round(state.seVolume * 100);
    textSe.textContent = `${sliderSe.value}%`;

    sliderBgm.addEventListener('input', (e) => {
        sound.init();
        const v = Number(e.target.value) / 100;
        state.bgmVolume = v;
        sound.setBgmVolume(v);
        textBgm.textContent = `${e.target.value}%`;
    });

    sliderSe.addEventListener('input', (e) => {
        sound.init();
        const v = Number(e.target.value) / 100;
        state.seVolume = v;
        sound.setSeVolume(v);
        textSe.textContent = `${e.target.value}%`;
        sound.playPeg(5); // 音量確認用のテスト音
    });

    // タブ切替
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            document.querySelectorAll('.tab-btn').forEach(b => {
                b.classList.remove('active', 'bg-slate-800', 'text-cyan-300', 'border-cyan-500/40');
                b.classList.add('bg-slate-900/60', 'text-slate-400', 'border-transparent');
            });
            btn.classList.add('active', 'bg-slate-800', 'text-cyan-300', 'border-cyan-500/40');
            btn.classList.remove('bg-slate-900/60', 'text-slate-400', 'border-transparent');

            document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
            document.getElementById(`tab-content-${targetTab}`).classList.remove('hidden');

            if (targetTab === 'upgrades') {
                upgTree.resize();
                upgTree.centerView();
            }
            if (targetTab === 'rebirth') {
                rebTree.resize();
                rebTree.centerView();
            }
            if (targetTab === 'achievements') renderAchievementsList();
            if (targetTab === 'settings') renderStats();
        });
    });

    // 強化ツリー操作ボタン
    document.getElementById('btn-upg-center').addEventListener('click', () => upgTree.centerView());
    document.getElementById('btn-upg-zoom-in').addEventListener('click', () => {
        upgTree.zoom = Math.min(2.2, upgTree.zoom * 1.25);
        upgTree.markDirty();
    });
    document.getElementById('btn-upg-zoom-out').addEventListener('click', () => {
        upgTree.zoom = Math.max(0.25, upgTree.zoom * 0.8);
        upgTree.markDirty();
    });
    document.getElementById('btn-upg-toggle-card').addEventListener('click', (e) => {
        const body = document.getElementById('upg-card-body');
        const isHidden = body.classList.toggle('hidden');
        e.currentTarget.textContent = isHidden ? '詳細 ▼' : '詳細 ▲';
        setTimeout(() => upgTree.resize(), 10);
    });
    
    // 「購入可能な最安を強化」ボタン（クリック＋押しっぱなしで連続購入）
    const btnBuyCheapest = document.getElementById('btn-upg-buy-cheapest');
    let cheapestHoldTimeout = null;
    let cheapestHoldInterval = null;

    const stopCheapestHold = () => {
        if (cheapestHoldTimeout) {
            clearTimeout(cheapestHoldTimeout);
            cheapestHoldTimeout = null;
        }
        if (cheapestHoldInterval) {
            clearInterval(cheapestHoldInterval);
            cheapestHoldInterval = null;
        }
    };

    const startCheapestHold = (e) => {
        if (e.type === 'mousedown' && e.button !== 0) return;
        stopCheapestHold();
        buyCheapestUpgrade(); // 押した瞬間に1回実行
        cheapestHoldTimeout = setTimeout(() => {
            cheapestHoldInterval = setInterval(() => {
                buyCheapestUpgrade();
            }, 65); // 長押し中は約65ms間隔で連続購入
        }, 300); // 300ms以上の長押しで連射開始
    };

    btnBuyCheapest.addEventListener('mousedown', startCheapestHold);
    btnBuyCheapest.addEventListener('touchstart', (e) => {
        e.preventDefault(); // 長押し時の選択メニュー・重複click発火を防止
        startCheapestHold(e);
    }, { passive: false });
    window.addEventListener('mouseup', stopCheapestHold);
    window.addEventListener('touchend', stopCheapestHold);
    window.addEventListener('touchcancel', stopCheapestHold);
    btnBuyCheapest.addEventListener('mouseleave', stopCheapestHold);
    btnBuyCheapest.addEventListener('blur', stopCheapestHold);

    document.getElementById('btn-upg-buy-one').addEventListener('click', () => buyUpgradeNode(upgTree.selectedId, false));
    document.getElementById('btn-upg-buy-max').addEventListener('click', () => buyUpgradeNode(upgTree.selectedId, true));
    document.getElementById('btn-upg-autobuy-toggle').addEventListener('click', () => {
        state.autoBuyEnabled = !state.autoBuyEnabled;
        refreshAllUI();
    });

    // 転生＆転生ツリー操作ボタン
    document.getElementById('btn-reb-center').addEventListener('click', () => rebTree.centerView());

    // 「最安習得」ボタン（クリック＋押しっぱなしで連続習得）
    const btnBuyCheapestReb = document.getElementById('btn-reb-buy-cheapest');
    let cheapestRebTimeout = null;
    let cheapestRebInterval = null;

    const stopCheapestRebHold = () => {
        if (cheapestRebTimeout) {
            clearTimeout(cheapestRebTimeout);
            cheapestRebTimeout = null;
        }
        if (cheapestRebInterval) {
            clearInterval(cheapestRebInterval);
            cheapestRebInterval = null;
        }
    };

    const startCheapestRebHold = (e) => {
        if (e.type === 'mousedown' && e.button !== 0) return;
        stopCheapestRebHold();
        buyCheapestRebirth();
        cheapestRebTimeout = setTimeout(() => {
            cheapestRebInterval = setInterval(() => {
                buyCheapestRebirth();
            }, 65);
        }, 300);
    };

    btnBuyCheapestReb.addEventListener('mousedown', startCheapestRebHold);
    btnBuyCheapestReb.addEventListener('touchstart', (e) => {
        e.preventDefault();
        startCheapestRebHold(e);
    }, { passive: false });
    window.addEventListener('mouseup', stopCheapestRebHold);
    window.addEventListener('touchend', stopCheapestRebHold);
    window.addEventListener('touchcancel', stopCheapestRebHold);
    btnBuyCheapestReb.addEventListener('mouseleave', stopCheapestRebHold);
    btnBuyCheapestReb.addEventListener('blur', stopCheapestRebHold);

    document.getElementById('btn-reb-zoom-in').addEventListener('click', () => {
        rebTree.zoom = Math.min(2.2, rebTree.zoom * 1.25);
        rebTree.markDirty();
    });
    document.getElementById('btn-reb-zoom-out').addEventListener('click', () => {
        rebTree.zoom = Math.max(0.25, rebTree.zoom * 0.8);
        rebTree.markDirty();
    });
    document.getElementById('btn-reb-toggle-card').addEventListener('click', (e) => {
        const body = document.getElementById('reb-card-body');
        const isHidden = body.classList.toggle('hidden');
        e.currentTarget.textContent = isHidden ? '詳細 ▼' : '詳細 ▲';
        setTimeout(() => rebTree.resize(), 10);
    });
    document.getElementById('btn-reb-buy-one').addEventListener('click', () => buyRebirthNode(rebTree.selectedId));

    const handleRebirthClick = () => {
        const gain = calcRebirthGain();
        if (gain <= 0) {
            showToast("⚠️ 転生条件未達", `累計スコア ${formatNum(REBIRTH_REQ_SCORE)} 以上で転生できます。`, "border-amber-500 text-amber-300");
            return;
        }
        showConfirmModal(
            "🌌 次元転生を実行しますか？",
            `現在のスコアと100種類の通常強化がリセットされ、代わりに永続リソース「+${formatNum(gain)} RP」を獲得します。`,
            executeRebirth
        );
    };
    document.getElementById('btn-do-rebirth').addEventListener('click', handleRebirthClick);

    // 実績フィルター
    document.querySelectorAll('.ach-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            currentAchFilter = btn.dataset.achFilter;
            document.querySelectorAll('.ach-filter-btn').forEach(b => {
                b.classList.remove('active', 'bg-amber-500/20', 'text-amber-300', 'border-amber-500/40');
                b.classList.add('bg-slate-800', 'text-slate-400');
            });
            btn.classList.add('active', 'bg-amber-500/20', 'text-amber-300', 'border-amber-500/40');
            btn.classList.remove('bg-slate-800', 'text-slate-400');
            renderAchievementsList();
        });
    });

    // セーブ・ロード・リセット
    document.getElementById('btn-save-now').addEventListener('click', () => saveGame(true));

    document.getElementById('btn-export-save').addEventListener('click', () => {
        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
        const ta = document.createElement('textarea');
        ta.value = encoded;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast("📋 コピー完了", "セーブ文字列をクリップボードにコピーしました。");
    });

    document.getElementById('btn-import-save').addEventListener('click', () => {
        document.getElementById('import-box').classList.toggle('hidden');
    });

    document.getElementById('btn-confirm-import').addEventListener('click', () => {
        const importBox = document.getElementById('import-box');
        const txtArea = document.getElementById('import-textarea');
        try {
            const str = txtArea.value.trim();
            const decoded = decodeURIComponent(escape(atob(str)));
            const parsed = JSON.parse(decoded);
            if (parsed && typeof parsed.score === 'number') {
                state = { ...createDefaultState(), ...parsed };
                mods = computeModifiers();
                saveGame();
                refreshAllUI();
                renderAchievementsList();
                txtArea.value = '';
                importBox.classList.add('hidden');
                showToast("✅ インポート成功", "セーブデータを読み込みました。");
            }
        } catch (e) {
            txtArea.value = '';
            importBox.classList.add('hidden');
            showToast("❌ エラー", "無効なセーブ文字列です。", "border-rose-500 text-rose-300");
        }
    });

    document.getElementById('btn-hard-reset').addEventListener('click', () => {
        showConfirmModal(
            "⚠️ データ完全初期化の確認",
            "すべてのスコア、100種の強化、50種の転生スキル、200種の実績を完全に消去して最初からやり直しますか？",
            () => {
                localStorage.removeItem(SAVE_KEY);
                state = createDefaultState();
                mods = computeModifiers();

                // フィーバー・計測ログ・盤面エンティティを完全リセット
                feverGauge = 0;
                feverTimer = 0;
                dropAccumulator = 0;
                autoBuyAccumulator = 0;
                recentScoreLog = [];
                balls.length = 0;
                particles.length = 0;
                floatingTexts.length = 0;

                // ピンとバケットの状態・盤面レイアウトを再構築
                lastBucketBarSignature = '';
                rebuildBoardLayout();
                upgTree.selectedId = 0;
                rebTree.selectedId = 0;
                upgTree.centerView();
                rebTree.centerView();
                renderAchievementsList();
                refreshAllUI();
                showToast("🗑️ 初期化完了", "すべてのデータをリセットしました。");
            }
        );
    });

    window.addEventListener('resize', () => {
        rebuildBoardLayout();
        upgTree.resize();
        rebTree.resize();
    });
}

// ============================================================================
// 13. メインゲームループ（60fps）
// ============================================================================
let lastFrameTime = performance.now();
let uiSyncAccumulator = 0;
let autoBuyAccumulator = 0;
let saveAccumulator = 0;

function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    // タブがバックグラウンドのときは描画をスキップしてGPUコンテキスト喪失を防ぐ
    if (document.hidden) {
        requestAnimationFrame(gameLoop);
        return;
    }

    // 物理更新＆描画
    updatePhysics(dt);
    renderPinball();

    // スキルツリー描画（表示中のタブのみ）
    if (!document.getElementById('tab-content-upgrades').classList.contains('hidden')) {
        upgTree.render();
    }
    if (!document.getElementById('tab-content-rebirth').classList.contains('hidden')) {
        rebTree.render();
    }

    // 自動強化AI（転生スキル解放時）
    if (mods.unlockAutoBuy && state.autoBuyEnabled) {
        autoBuyAccumulator += dt;
        if (autoBuyAccumulator >= 0.06) {
            autoBuyAccumulator %= 0.06;
            buyCheapestUpgrade();
        }
    }

    // UI＆実績定期更新（約4回/秒）
    uiSyncAccumulator += dt;
    if (uiSyncAccumulator >= 0.25) {
        uiSyncAccumulator = 0;
        checkAchievements();
        refreshAllUI();
        // 表示中のツリーのみ購入可能オーラ更新のため再描画
        if (!document.getElementById('tab-content-upgrades').classList.contains('hidden')) upgTree.markDirty();
        if (!document.getElementById('tab-content-rebirth').classList.contains('hidden')) rebTree.markDirty();
    }

    // 10秒ごとのオートセーブ
    saveAccumulator += dt;
    if (saveAccumulator >= 10) {
        saveAccumulator = 0;
        saveGame(false);
    }

    requestAnimationFrame(gameLoop);
}

// ============================================================================
// 14. ファビコン動的生成（Canvas → DataURL）
// ============================================================================
function generateFavicon() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    // 背景（角丸ダークネイビー）
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(2, 2, 60, 60, 14);
    ctx.fill();

    // ネオン枠線
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.stroke();

    // ピンボールのネオン三角形
    ctx.save();
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(32, 13);
    ctx.lineTo(50, 46);
    ctx.lineTo(14, 46);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 中央のネオンボール
    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(32, 34, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
    }
    link.href = canvas.toDataURL('image/png');
}

// ウィンドウ読み込み完了後に起動
window.onload = function () {
    infoMsg();
    generateFavicon();
    rebuildBoardLayout();
    upgTree.resize();
    upgTree.centerView();
    rebTree.resize();
    rebTree.centerView();
    setupEventListeners();
    renderAchievementsList();
    refreshAllUI();

    lastFrameTime = performance.now();
    requestAnimationFrame(gameLoop);
};