/**
 * Klondike Solitaire Canvas Engine - Full Smooth Motion Edition
 */
(function () {
    // --- 定数 & 列挙 ---
    const SUITS = {
        SPADES: { symbol: '♠', color: '#1a1a1a', name: 'spades' },
        HEARTS: { symbol: '♥', color: '#dc2626', name: 'hearts' },
        CLUBS: { symbol: '♣', color: '#1a1a1a', name: 'clubs' },
        DIAMONDS: { symbol: '♦', color: '#dc2626', name: 'diamonds' }
    };

    const RANKS = [
        { value: 1, label: 'A' },
        { value: 2, label: '2' },
        { value: 3, label: '3' },
        { value: 4, label: '4' },
        { value: 5, label: '5' },
        { value: 6, label: '6' },
        { value: 7, label: '7' },
        { value: 8, label: '8' },
        { value: 9, label: '9' },
        { value: 10, label: '10' },
        { value: 11, label: 'J' },
        { value: 12, label: 'Q' },
        { value: 13, label: 'K' }
    ];

    // スコアリング定数
    const SCORE_WASTE_TO_TABLEAU = 5;
    const SCORE_WASTE_TO_FOUNDATION = 10;
    const SCORE_TABLEAU_TO_FOUNDATION = 10;
    const SCORE_FOUNDATION_TO_TABLEAU = -15;
    const SCORE_FLIP_CARD = 5;
    const SCORE_RECYCLE_PENALTY_DRAW1 = -100;
    const SCORE_RECYCLE_PENALTY_DRAW3 = -20;

    // --- DOM要素 ---
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const container = document.getElementById('canvasContainer');

    const scoreEl = document.getElementById('scoreDisplay');
    const movesEl = document.getElementById('movesDisplay');
    const timerEl = document.getElementById('timerDisplay');
    const toastEl = document.getElementById('toastMessage');

    const drawModeBadge = document.getElementById('drawModeBadge');
    const soundToggleBtn = document.getElementById('soundToggleBtn');
    const soundToggleIcon = document.getElementById('soundToggleIcon');
    const helpBtn = document.getElementById('helpBtn');
    const undoBtn = document.getElementById('undoBtn');
    const restartBtn = document.getElementById('restartBtn');
    const autoCompleteBtn = document.getElementById('autoCompleteBtn');
    const newGameBtn = document.getElementById('newGameBtn');
    const helpModal = document.getElementById('helpModal');
    const helpCloseBtn = document.getElementById('helpCloseBtn');
    const helpCloseFooterBtn = document.getElementById('helpCloseFooterBtn');

    const drawSelectModal = document.getElementById('drawSelectModal');
    const drawSelectTitle = document.getElementById('drawSelectTitle');
    const drawSelectSubtitle = document.getElementById('drawSelectSubtitle');
    const selectDraw1Btn = document.getElementById('selectDraw1Btn');
    const selectDraw3Btn = document.getElementById('selectDraw3Btn');
    const drawSelectCancelBtn = document.getElementById('drawSelectCancelBtn');

    const victoryModal = document.getElementById('victoryModal');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const modalPlayDraw1Btn = document.getElementById('modalPlayDraw1Btn');
    const modalPlayDraw3Btn = document.getElementById('modalPlayDraw3Btn');
    const finalScoreEl = document.getElementById('finalScore');
    const finalTimeEl = document.getElementById('finalTime');
    const finalMovesEl = document.getElementById('finalMoves');
    const victorySubtitleEl = document.getElementById('victorySubtitle');

    // 紙吹雪専用Canvas
    const confettiCanvas = document.getElementById('confettiCanvas');
    const confettiCtx = confettiCanvas ? confettiCanvas.getContext('2d') : null;

    const VICTORY_MESSAGES = [
        '見事にクロンダイクをクリアしました！',
        'すべてのカードが美しく揃いました！',
        '完璧なカードさばきです！お見事！',
        '素晴らしい集中力と判断力でした！',
        '華麗なプレイで完全制覇達成！',
        '王者の風格！見事な勝利です！',
        'すべての山札を制覇しました！'
    ];

    // --- ゲーム状態管理 ---
    let drawCount = 1;
    let score = 0;
    let moves = 0;
    let timerSeconds = 0;
    let timerInterval = null;
    let isTimerRunning = false;
    let recycleCount = 0;
    let isGameWon = false;
    let isAutoCompleting = false;
    let autoCompleteTimerId = null;
    let celebrationParticles = [];
    let confettiAnimId = null;

    // アニメーションおよび排他制御
    let activeAnimations = [];
    let isInteractionLocked = false;

    // 履歴管理（Undo用）
    let historyStack = [];
    let initialDeckSeed = [];

    // 盤面データ構造
    let stock = [];
    let waste = [];
    let foundations = [[], [], [], []];
    let tableau = [[], [], [], [], [], [], []];

    // レイアウト
    let layout = {
        maxBoardWidth: 950,
        cardWidth: 80,
        cardHeight: 116,
        cardRadius: 8,
        gapX: 16,
        paddingX: 20,
        paddingTop: 24,
        tableauOffsetY: 160,
        tableauCardOverlapY: 28,
        tableauFaceDownOverlapY: 14,
        wasteOffset3Draw: 24
    };

    // ドラッグ操作ステート
    let drag = {
        active: false,
        pending: false, // ドラッグ開始の待機（しきい値判定用）
        source: null,
        cards: [],
        originPos: { x: 0, y: 0 },
        currentX: 0,
        currentY: 0,
        offsetX: 0,
        offsetY: 0
    };

    // スナップバック（元の位置へ戻る）アニメーション中のカード非表示制御用
    let returningState = {
        active: false,
        source: null,
        count: 0
    };

    // Undoアニメーション中に移動先（復元後）の描画を一時非表示にするカード識別セット
    let undoHiddenCards = new Set();
    // Undoアニメーション中の捨て札(Waste)スライド補間用マップ（cardKey -> { fromX, toX, startTime, duration }）
    let undoWasteSlides = new Map();
    // 3ドロー時の捨て札（Waste）スライドアニメーション用状態
    let wasteSlideAnim = null;
    // 3ドロー新規ドロー中フラグ（もとから捨て札にある2枚目・3枚目を非表示にして重なりちらつきを防ぐ）
    let isDrawingToWaste = false;

    // 場札（Tableau）7列それぞれの現在の表示用重なり幅（スムーズ伸縮アニメーション用）
    let currentTableauOverlaps = [28, 28, 28, 28, 28, 28, 28];
    // 飛行アニメーション完了前に先行して目標重なり幅へ伸縮させるための仮想枚数補正
    let pendingTableauCountDelta = [0, 0, 0, 0, 0, 0, 0];

    // ダブルタップ / ダブルクリック検出用
    let lastTapTime = 0;
    let lastTapTarget = null;
    let lastTapPos = { x: 0, y: 0 };
    const DOUBLE_CLICK_THRESHOLD = 360;
    const DRAG_THRESHOLD = 7;
    let pointerDownPos = { x: 0, y: 0 };
    let lastTouchTime = 0;
    let lastStockClickTime = 0;

    // キーボード操作・カード選択ステート
    // row: 0 = 上段(0:山札, 1:捨て札, 2..5:組札0..3), 1 = 下段(0..6:場札0..6)
    let kbCursor = { active: false, row: 0, col: 0, cardIndex: -1 };
    let kbSelected = null; // { zone, colIndex, cardIndex, cards }
    let modalFocusIdx = 0; // 0: 1 Draw, 1: 3 Draw, 2: Cancel
    let victoryFocusIdx = 0; // 0: 1 Draw, 1: 3 Draw

    // font
    const fontType = 'Zen Kaku Gothic New';

    // svg
    const drawSvg = '<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M15.2,14.8l1.15-4.15L12.8,8.2l-1.15,4.15L15.2,14.8ZM4,18.83l-0.82-0.4Q2.4,18.1 2.13,17.31T2.2,15.75L4,11.85v6.98ZM8,21q-0.82,0-1.41-0.6T6,18.98V13l2.68,7.35q0.07,0.17 0.13,0.34T8.98,21H8Zm5.15-0.13q-0.78,0.27-1.55-0.07t-1.05-1.13L6.13,7.45Q5.85,6.68 6.2,5.91T7.33,4.88l7.53-2.75q0.77-0.28 1.54,0.07t1.04,1.13l4.45,12.23q0.28,0.78-0.07,1.54t-1.13,1.04l-7.53,2.75ZM12.45,19L20,16.25L15.53,4L8,6.75L12.45,19ZM14,11.5Z"/></svg>';
    const restartIconPath = new Path2D('M11,20.95q-3.02-0.38-5.01-2.64T4,13q0-1.65 0.65-3.16T6.5,7.2L7.93,8.63Q6.98,9.48 6.49,10.6T6,13q0,2.2 1.4,3.89T11,18.95v2Zm2,0v-2q2.18-0.4 3.59-2.07T18,13q0-2.5-1.75-4.25T12,7H11.93l1.1,1.1l-1.4,1.4L8.13,6l3.5-3.5l1.4,1.4L11.93,5H12q3.35,0 5.68,2.32T20,13q0,3.02-1.99,5.29Q16.03,20.55 13,20.95Z');
    const soundtype = {
        mute: '<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M15.4,16L14,14.6L16.6,12L14,9.4L15.4,8L18,10.6L20.6,8L22,9.4L19.4,12L22,14.6L20.6,16L18,13.4L15.4,16ZM3,15V9H7l5-5V20L7,15H3Zm7-6.15L7.85,11H5v2H7.85L10,15.15V8.85ZM7.5,12Z"/></svg>',
        unmute: '<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M14,20.73V18.68q2.25-0.65 3.63-2.5T19,11.98t-1.38-4.2Q16.25,5.93 14,5.27V3.22q3.1,0.7 5.05,3.14T21,11.98t-1.95,5.61T14,20.73ZM3,15V9H7l5-5V20L7,15H3Zm11,1V7.95Q15.18,8.5 15.84,9.6T16.5,12q0,1.27-0.66,2.36T14,16ZM10,8.85L7.85,11H5v2H7.85L10,15.15V8.85ZM7.5,12Z"/></svg>'
    }

    // --- 効果音エンジン (Web Audio API) ---
    let audioCtx = null;
    let isMuted = false;
    let noiseBuffer = null;

    function getAudioCtx() {
        if (isMuted) return null;
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return null;
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function getNoiseBuffer(ac) {
        if (noiseBuffer) return noiseBuffer;
        const sampleRate = ac.sampleRate;
        const length = Math.floor(sampleRate * 0.25);
        noiseBuffer = ac.createBuffer(1, length, sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return noiseBuffer;
    }

    function playNoiseBurst(ac, startTime, duration, filterFreq, gainPeak, q = 1.2) {
        const src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac);

        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(filterFreq, startTime);
        filter.Q.setValueAtTime(q, startTime);

        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ac.destination);
        src.start(startTime);
        src.stop(startTime + duration + 0.01);
    }

    function playTone(ac, startTime, freq, duration, type = 'sine', gainPeak = 0.08, endFreq = null) {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
        }
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.01);
    }

    function playSound(type, rankValue = 1) {
        const ac = getAudioCtx();
        if (!ac) return;
        const now = ac.currentTime;

        switch (type) {
            case 'draw':
                playNoiseBurst(ac, now, 0.07, 2200, 0.14, 1.0);
                break;
            case 'place':
                playNoiseBurst(ac, now, 0.055, 1100, 0.16, 1.4);
                playTone(ac, now, 180, 0.05, 'triangle', 0.05, 95);
                break;
            case 'flip':
                playNoiseBurst(ac, now, 0.06, 2600, 0.12, 1.8);
                playTone(ac, now, 520, 0.06, 'sine', 0.035, 740);
                break;
            case 'recycle':
                for (let i = 0; i < 4; i++) {
                    playNoiseBurst(ac, now + i * 0.045, 0.06, 1600 + i * 250, 0.09, 1.2);
                }
                break;
            case 'foundation': {
                const baseFreq = 523.25 * Math.pow(2, (Math.min(13, rankValue) - 1) / 18);
                playTone(ac, now, baseFreq, 0.18, 'triangle', 0.075);
                playTone(ac, now + 0.035, baseFreq * 1.25, 0.22, 'sine', 0.05);
                break;
            }
            case 'undo':
                playNoiseBurst(ac, now, 0.05, 900, 0.1, 1.2);
                playTone(ac, now, 320, 0.07, 'sine', 0.04, 210);
                break;
            case 'victory': {
                const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
                notes.forEach((n, idx) => {
                    playTone(ac, now + idx * 0.09, n, 0.35, 'triangle', 0.09);
                });
                break;
            }
        }
    }

    function toggleMute() {
        isMuted = !isMuted;
        if (soundToggleIcon) {
            soundToggleIcon.innerHTML = isMuted ? soundtype.mute : soundtype.unmute;
        }
        /* if (soundToggleBtn) {
            soundToggleBtn.classList.toggle('opacity-60', isMuted);
        } */
        if (!isMuted) {
            playSound('flip');
        }
    }

    // カードクラス
    class Card {
        constructor(suitKey, rankValue, faceUp = false) {
            this.suitKey = suitKey;
            this.suit = SUITS[suitKey];
            this.rank = RANKS.find(r => r.value === rankValue);
            this.faceUp = faceUp;
            this.x = 0;
            this.y = 0;
        }

        isRed() {
            return this.suitKey === 'HEARTS' || this.suitKey === 'DIAMONDS';
        }

        clone() {
            const c = new Card(this.suitKey, this.rank.value, this.faceUp);
            c.x = this.x;
            c.y = this.y;
            return c;
        }
    }

    // --- トースト通知 ---
    let toastTimer = null;
    function showToast(text) {
        if (!toastEl) return;
        toastEl.textContent = text;
        toastEl.style.opacity = '1';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.style.opacity = '0';
        }, 1800);
    }

    // --- タイマー処理 ---
    function startTimer() {
        if (isTimerRunning) return;
        isTimerRunning = true;
        timerInterval = setInterval(() => {
            timerSeconds++;
            renderTimer();
        }, 1000);
    }

    function stopTimer() {
        isTimerRunning = false;
        clearInterval(timerInterval);
    }

    function resetTimer() {
        stopTimer();
        timerSeconds = 0;
        renderTimer();
    }

    function renderTimer() {
        const m = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
        const s = (timerSeconds % 60).toString().padStart(2, '0');
        timerEl.textContent = `${m}:${s}`;
    }

    function updateScore(delta) {
        score = Math.max(0, score + delta);
        scoreEl.textContent = score;
    }

    function addMove() {
        moves++;
        movesEl.textContent = moves;
        if (!isTimerRunning && !isGameWon) {
            startTimer();
        }
    }

    // --- イージング関数 ---
    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    // --- 座標計算ヘルパー ---
    function getStockPos() {
        return { x: layout.paddingX, y: layout.paddingTop };
    }

    function getWastePos(index = -1) {
        const baseX = layout.paddingX + layout.cardWidth + layout.gapX;
        if (drawCount === 3) {
            const count = waste.length;
            const displayIdx = index >= 0 ? Math.min(2, index) : Math.min(2, Math.max(0, count - 1));
            return { x: baseX + displayIdx * layout.wasteOffset3Draw, y: layout.paddingTop };
        }
        return { x: baseX, y: layout.paddingTop };
    }

    function getFoundationPos(colIndex) {
        return {
            x: layout.paddingX + (colIndex + 3) * (layout.cardWidth + layout.gapX),
            y: layout.paddingTop
        };
    }

    // 指定した場札列の表向きカード重なり幅を計算（画面下端を超える場合は自動圧縮）
    function getColumnOverlapY(col) {
        const defaultOverlap = layout.tableauCardOverlapY;
        if (!col || col.length <= 1) return defaultOverlap;

        let faceDownCount = 0;
        let faceUpCount = 0;
        for (let i = 0; i < col.length; i++) {
            if (col[i].faceUp) faceUpCount++;
            else faceDownCount++;
        }

        // 表向きカードの「重なり（ずらし）」が発生する回数（末尾カードは全体が見えるため -1）
        const faceUpGaps = Math.max(0, faceUpCount - 1);
        if (faceUpGaps === 0) return defaultOverlap;

        const bottomMargin = Math.max(12, layout.paddingTop);
        const maxAvailableHeight = container.clientHeight - layout.tableauOffsetY - bottomMargin;
        const fixedHeight = faceDownCount * layout.tableauFaceDownOverlapY + layout.cardHeight;
        const remainingForFaceUp = maxAvailableHeight - fixedHeight;

        if (remainingForFaceUp < faceUpGaps * defaultOverlap) {
            const minOverlap = Math.max(10, Math.round(layout.cardHeight * 0.13));
            return Math.max(minOverlap, remainingForFaceUp / faceUpGaps);
        }
        return defaultOverlap;
    }

    // 進行中の移動を含めた実質的な列の重なり幅を取得
    function getEffectiveColumnOverlapY(colIndex) {
        const col = tableau[colIndex] || [];
        const delta = pendingTableauCountDelta[colIndex] || 0;
        if (delta <= 0) {
            return getColumnOverlapY(col);
        }
        // 着地予定の表向きカード枚数分を加味して先に縮小目標を計算
        const virtualCol = col.concat(Array(delta).fill({ faceUp: true }));
        return getColumnOverlapY(virtualCol);
    }

    // 列インデックスを指定して現在の（または目標の）重なり幅を取得
    function getTableauColOverlap(colIndex, useTarget = false) {
        const col = tableau[colIndex];
        if (!col) return layout.tableauCardOverlapY;
        const target = getEffectiveColumnOverlapY(colIndex);
        if (useTarget || currentTableauOverlaps[colIndex] === undefined) {
            return target;
        }
        return currentTableauOverlaps[colIndex];
    }

    function getTableauPos(colIndex, cardIndex = -1) {
        const col = tableau[colIndex] || [];
        const x = layout.paddingX + colIndex * (layout.cardWidth + layout.gapX);
        let y = layout.tableauOffsetY;
        const targetIdx = cardIndex >= 0 ? cardIndex : col.length;
        // 移動先の着地座標計算時は目標の重なり幅を使用
        const faceUpOverlapY = getTableauColOverlap(colIndex, true);
        for (let i = 0; i < targetIdx; i++) {
            y += (col[i] && col[i].faceUp) ? faceUpOverlapY : layout.tableauFaceDownOverlapY;
        }
        return { x, y };
    }

    function getTargetCoords(target) {
        if (target.zone === 'foundation') {
            return getFoundationPos(target.colIndex);
        } else if (target.zone === 'tableau') {
            return getTableauPos(target.colIndex, target.cardIndex);
        } else if (target.zone === 'waste') {
            return getWastePos(target.cardIndex);
        } else if (target.zone === 'stock') {
            return getStockPos();
        }
        return { x: 0, y: 0 };
    }

    // --- アニメーション統合エンジン ---
    function createCardAnimation(cards, fromPos, toPos, duration, options = {}) {
        const anim = {
            cards: Array.isArray(cards) ? cards : [cards],
            fromX: fromPos.x,
            fromY: fromPos.y,
            toX: toPos.x,
            toY: toPos.y,
            startTime: performance.now() + (options.delay || 0),
            duration: duration,
            verticalSpacing: options.verticalSpacing || layout.tableauCardOverlapY,
            faceUp: options.faceUp !== undefined ? options.faceUp : null,
            holdAtEnd: Boolean(options.holdAtEnd),
            onComplete: options.onComplete || null
        };
        const wasEmpty = activeAnimations.length === 0;
        activeAnimations.push(anim);
        if (wasEmpty) {
            requestAnimationFrame(renderLoop);
        }
        return anim;
    }

    // --- 3ドロー時の捨て札(Waste)スライドアニメーション開始 ---
    function triggerWasteSlide(shiftCount) {
        if (drawCount !== 3 || shiftCount <= 0 || waste.length === 0) return;
        wasteSlideAnim = {
            startTime: performance.now(),
            duration: 180,
            shiftCount: shiftCount
        };
        requestAnimationFrame(renderLoop);
    }

    // カード識別キー生成（Undoアニメーション時の重複描画防止用）
    function getCardKey(card) {
        return `${card.suitKey}_${card.rank.value}`;
    }

    // --- ゲーム状態スナップショット (Undo用) ---
    function saveState() {
        const state = {
            stock: stock.map(c => c.clone()),
            waste: waste.map(c => c.clone()),
            foundations: foundations.map(col => col.map(c => c.clone())),
            tableau: tableau.map(col => col.map(c => c.clone())),
            score: score,
            moves: moves,
            recycleCount: recycleCount
        };
        historyStack.push(state);
        if (historyStack.length > 50) historyStack.shift();
    }

    // --- Undo操作 (スムーズ逆再生アニメーション) ---
    function undo() {
        if (isInteractionLocked || activeAnimations.length > 0) return;
        if (historyStack.length === 0) {
            showToast('これ以上戻せません');
            return;
        }

        const prevState = historyStack.pop();
        isInteractionLocked = true;

        // 1. 現在の盤面から各カードの現在座標と所属ゾーン・列を記録
        const currentCardInfo = new Map();
        const recordCurrentPos = (card, pos, locationKey) => {
            currentCardInfo.set(getCardKey(card), {
                x: pos.x,
                y: pos.y,
                faceUp: card.faceUp,
                locationKey: locationKey
            });
        };

        const stockPos = getStockPos();
        stock.forEach(c => recordCurrentPos(c, stockPos, 'stock'));

        waste.forEach((c, idx) => {
            let pos;
            if (drawCount === 3) {
                const visibleCount = Math.min(3, waste.length);
                const startIndex = waste.length - visibleCount;
                const dispIdx = idx < startIndex ? 0 : idx - startIndex;
                pos = { x: layout.paddingX + layout.cardWidth + layout.gapX + dispIdx * layout.wasteOffset3Draw, y: layout.paddingTop };
            } else {
                pos = getWastePos();
            }
            recordCurrentPos(c, pos, 'waste');
        });

        foundations.forEach((col, fIdx) => {
            const fPos = getFoundationPos(fIdx);
            col.forEach(c => recordCurrentPos(c, fPos, `foundation_${fIdx}`));
        });

        tableau.forEach((col, cIdx) => {
            let cy = layout.tableauOffsetY;
            const tx = layout.paddingX + cIdx * (layout.cardWidth + layout.gapX);
            const faceUpOverlapY = currentTableauOverlaps[cIdx] ?? getColumnOverlapY(col);
            col.forEach(c => {
                recordCurrentPos(c, { x: tx, y: cy }, `tableau_${cIdx}`);
                cy += c.faceUp ? faceUpOverlapY : layout.tableauFaceDownOverlapY;
            });
        });

        // 2. 復元後の盤面における各カードの目標座標と所属ゾーン・列を計算
        const prevCardTargets = new Map();
        const prevStockTopOffset = prevState.stock.length > 0 ? Math.min(prevState.stock.length, 3) - 1 : 0;
        const prevStockTopPos = { x: stockPos.x - prevStockTopOffset, y: stockPos.y - prevStockTopOffset };
        prevState.stock.forEach(c => prevCardTargets.set(getCardKey(c), { pos: prevStockTopPos, card: c, locationKey: 'stock' }));

        prevState.waste.forEach((c, idx) => {
            let pos;
            if (drawCount === 3) {
                const visibleCount = Math.min(3, prevState.waste.length);
                const startIndex = prevState.waste.length - visibleCount;
                const dispIdx = idx < startIndex ? 0 : idx - startIndex;
                pos = { x: layout.paddingX + layout.cardWidth + layout.gapX + dispIdx * layout.wasteOffset3Draw, y: layout.paddingTop };
            } else {
                pos = getWastePos();
            }
            prevCardTargets.set(getCardKey(c), { pos, card: c, locationKey: 'waste' });
        });

        prevState.foundations.forEach((col, fIdx) => {
            const fPos = getFoundationPos(fIdx);
            col.forEach(c => prevCardTargets.set(getCardKey(c), { pos: fPos, card: c, locationKey: `foundation_${fIdx}` }));
        });

        prevState.tableau.forEach((col, cIdx) => {
            let cy = layout.tableauOffsetY;
            const tx = layout.paddingX + cIdx * (layout.cardWidth + layout.gapX);
            const faceUpOverlapY = getColumnOverlapY(col);
            col.forEach(c => {
                prevCardTargets.set(getCardKey(c), { pos: { x: tx, y: cy }, card: c, locationKey: `tableau_${cIdx}` });
                cy += c.faceUp ? faceUpOverlapY : layout.tableauFaceDownOverlapY;
            });
        });

        // 3. 所属場所（ゾーン・列）が変わったカードのみを飛行アニメーション対象として抽出
        // （同じ場札列内の伸縮や、同じ捨て札内の横スライドはそれぞれの盤面描画に任せる）
        const movedEntries = [];
        undoHiddenCards.clear();
        undoWasteSlides.clear();

        // 復元後の捨て札(waste)で画面上に視認できるインデックス範囲（3ドロー時は末尾3枚、1ドロー時は末尾1枚）
        const prevWasteVisibleCount = drawCount === 3 ? Math.min(3, prevState.waste.length) : Math.min(1, prevState.waste.length);
        const prevWasteVisibleStart = prevState.waste.length - prevWasteVisibleCount;
        const prevWasteIndexMap = new Map();
        prevState.waste.forEach((c, idx) => prevWasteIndexMap.set(getCardKey(c), idx));

        prevCardTargets.forEach((targetData, key) => {
            const cur = currentCardInfo.get(key);
            if (cur) {
                const isSameLocation = cur.locationKey === targetData.locationKey;
                const isSameTableauCol = isSameLocation && targetData.locationKey.startsWith('tableau_');
                if (isSameTableauCol) return;

                // 3ドロー時：捨て札（waste）へ戻る／留まるカードはZ順（奥→手前）を厳密に保つため盤面側のスライド補間で描画する
                if (drawCount === 3 && targetData.locationKey === 'waste' && (isSameLocation || cur.locationKey === 'stock')) {
                    const dxWaste = Math.abs(cur.x - targetData.pos.x);
                    if (dxWaste > 1) {
                        undoWasteSlides.set(key, {
                            fromX: cur.x,
                            toX: targetData.pos.x,
                            startTime: performance.now(),
                            duration: 210
                        });
                    }
                    return;
                }

                const dx = Math.abs(cur.x - targetData.pos.x);
                const dy = Math.abs(cur.y - targetData.pos.y);
                if (dx > 2 || dy > 2) {
                    movedEntries.push({
                        card: targetData.card,
                        fromPos: { x: cur.x, y: cur.y },
                        toPos: targetData.pos,
                        wasteOrder: targetData.locationKey === 'waste' ? (prevWasteIndexMap.get(key) ?? 0) : -1,
                        // 場札（tableau）内の連続したカード束のみ縦スタックとしてグループ化対象にする
                        canGroup: cur.locationKey.startsWith('tableau_') || targetData.locationKey.startsWith('tableau_')
                    });
                    undoHiddenCards.add(key);
                }
            }
        });

        // 同じ移動元・同じ移動先・連続するインデックスのカード群を1つの束（グループ）にまとめる
        const groupedAnimations = [];
        const sortedEntries = [...movedEntries].sort((a, b) => {
            // 捨て札へ戻るカードは必ずスタック順（奥→手前）で描画されるように並べる
            if (a.wasteOrder !== -1 && b.wasteOrder !== -1) {
                return a.wasteOrder - b.wasteOrder;
            }
            if (a.fromPos.x !== b.fromPos.x) return a.fromPos.x - b.fromPos.x;
            return a.fromPos.y - b.fromPos.y;
        });

        sortedEntries.forEach(entry => {
            const lastGroup = groupedAnimations[groupedAnimations.length - 1];
            const isSameGroup = lastGroup &&
                entry.canGroup && lastGroup.canGroup &&
                Math.abs(lastGroup.fromPos.x - entry.fromPos.x) < 2 &&
                Math.abs(lastGroup.toPos.x - entry.toPos.x) < 2 &&
                entry.fromPos.y > lastGroup.lastFromY &&
                entry.toPos.y > lastGroup.lastToY &&
                (entry.fromPos.y - lastGroup.lastFromY) <= layout.cardHeight * 0.5;

            if (isSameGroup) {
                lastGroup.cards.push(entry.card);
                lastGroup.lastFromY = entry.fromPos.y;
                lastGroup.lastToY = entry.toPos.y;
            } else {
                groupedAnimations.push({
                    cards: [entry.card],
                    fromPos: { ...entry.fromPos },
                    toPos: { ...entry.toPos },
                    lastFromY: entry.fromPos.y,
                    lastToY: entry.toPos.y,
                    canGroup: entry.canGroup
                });
            }
        });

        // 盤面データを1手前の状態に更新
        stock = prevState.stock;
        waste = prevState.waste;
        foundations = prevState.foundations;
        tableau = prevState.tableau;
        score = prevState.score;
        moves = prevState.moves;
        recycleCount = prevState.recycleCount;

        scoreEl.textContent = score;
        movesEl.textContent = moves;
        //showToast('1手戻しました');
        playSound('undo');
        kbSelected = null;
        if (kbCursor.row === 1) {
            normalizeKbTableauIndex();
        }

        checkAutoCompleteAvailability();

        if (groupedAnimations.length === 0) {
            if (undoWasteSlides.size > 0) {
                requestAnimationFrame(renderLoop);
            }
            isInteractionLocked = false;
            draw();
            return;
        }

        // 束ごとに1つのアニメーションとして描画（常に奥のカードから手前のカード順に描画）
        groupedAnimations.forEach((group, idx) => {
            const spacing = group.cards.length > 1
                ? (group.lastToY - group.toPos.y) / (group.cards.length - 1)
                : layout.tableauCardOverlapY;

            createCardAnimation(group.cards, group.fromPos, group.toPos, 210, {
                delay: 0,
                verticalSpacing: spacing,
                onComplete: () => {
                    group.cards.forEach(c => undoHiddenCards.delete(getCardKey(c)));
                    if (idx === groupedAnimations.length - 1) {
                        undoHiddenCards.clear();
                        isInteractionLocked = false;
                        draw();
                    }
                }
            });
        });
    }

    // --- レイアウト更新 ---
    function updateLayout() {
        const dpr = window.devicePixelRatio || 1;
        const rect = container.getBoundingClientRect();

        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.resetTransform();
        ctx.scale(dpr, dpr);

        const w = rect.width;
        const h = rect.height;

        const cols = 7;
        const boardW = Math.min(w, layout.maxBoardWidth);
        const boardOffsetX = (w - boardW) / 2;
        const innerPadding = Math.max(10, boardW * 0.025);
        const availableW = boardW - innerPadding * 2;
        let cardW = Math.floor((availableW - (cols - 1) * 8) / cols);
        cardW = Math.min(cardW, 110);
        cardW = Math.max(cardW, 40);

        const cardH = Math.round(cardW * 1.42);
        const gapX = (availableW - (cardW * cols)) / (cols - 1);

        layout.cardWidth = cardW;
        layout.cardHeight = cardH;
        layout.cardRadius = Math.max(4, Math.round(cardW * 0.08));
        layout.paddingX = boardOffsetX + innerPadding;
        layout.gapX = gapX;
        layout.paddingTop = Math.max(14, h * 0.02);
        layout.tableauOffsetY = layout.paddingTop + cardH + Math.max(14, h * 0.025);
        layout.tableauCardOverlapY = Math.max(16, Math.min(cardH * 0.28, 36));
        layout.tableauFaceDownOverlapY = Math.max(8, Math.min(cardH * 0.12, 16));
        layout.wasteOffset3Draw = Math.min(22, cardW * 0.25);

        for (let i = 0; i < 7; i++) {
            currentTableauOverlaps[i] = getColumnOverlapY(tableau[i]);
        }
    }

    // --- カードデッキ生成 ---
    function createDeck() {
        const deck = [];
        const suitKeys = Object.keys(SUITS);
        for (const s of suitKeys) {
            for (let r = 1; r <= 13; r++) {
                deck.push(new Card(s, r, false));
            }
        }
        return deck;
    }

    function shuffle(array) {
        const arr = [...array];
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    // --- ドローモード設定 & 選択モーダル制御 ---
    function setDrawMode(count) {
        drawCount = count;
        if (drawModeBadge) {
            drawModeBadge.innerHTML = `${drawSvg}${count} Draw`;
        }
    }

    function openDrawSelectModal(isNewGamePrompt = false) {
        if (!drawSelectModal) return;
        if (isNewGamePrompt) {
            drawSelectTitle.textContent = 'NEW GAME';
            drawSelectSubtitle.textContent = '新しいゲームのドロー枚数を選択してください';
            drawSelectCancelBtn.classList.remove('hidden');
        } else {
            drawSelectTitle.textContent = 'SELECT MODE';
            drawSelectSubtitle.textContent = '山札からめくる枚数を選択してください';
            drawSelectCancelBtn.classList.add('hidden');
        }
        drawSelectModal.classList.remove('hidden');
        modalFocusIdx = drawCount === 3 ? 1 : 0;
        updateModalFocus();
    }

    function closeDrawSelectModal() {
        if (drawSelectModal) drawSelectModal.classList.add('hidden');
    }

    function openHelpModal() {
        if (helpModal) helpModal.classList.remove('hidden');
    }

    function closeHelpModal() {
        if (helpModal) helpModal.classList.add('hidden');
    }

    function getVisibleModalButtons() {
        const btns = [selectDraw1Btn, selectDraw3Btn];
        if (drawSelectCancelBtn && !drawSelectCancelBtn.classList.contains('hidden')) {
            btns.push(drawSelectCancelBtn);
        }
        return btns.filter(Boolean);
    }

    function updateModalFocus() {
        const btns = getVisibleModalButtons();
        btns.forEach((btn, idx) => {
            btn.classList.toggle('ring-2', idx === modalFocusIdx);
            btn.classList.toggle('ring-yellow-300', idx === modalFocusIdx);
            btn.classList.toggle('ring-offset-2', idx === modalFocusIdx);
            btn.classList.toggle('ring-offset-stone-950', idx === modalFocusIdx);
        });
    }

    function getVisibleVictoryButtons() {
        const btns = [modalPlayDraw1Btn, modalPlayDraw3Btn];
        if (modalCloseBtn && !modalCloseBtn.classList.contains('hidden')) {
            btns.push(modalCloseBtn);
        }
        return btns.filter(Boolean);
    }

    function updateVictoryModalFocus() {
        const btns = getVisibleVictoryButtons();
        btns.forEach((btn, idx) => {
            btn.classList.toggle('ring-2', idx === victoryFocusIdx);
            btn.classList.toggle('ring-yellow-300', idx === victoryFocusIdx);
            btn.classList.toggle('ring-offset-2', idx === victoryFocusIdx);
            btn.classList.toggle('ring-offset-stone-950', idx === victoryFocusIdx);
        });
    }

    // --- 新規ゲーム初期化 ---
    function startNewGame(presetSeed = null) {
        activeAnimations = [];
        drag.active = false;
        isInteractionLocked = false;
        if (autoCompleteTimerId) {
            clearTimeout(autoCompleteTimerId);
            autoCompleteTimerId = null;
        }
        isAutoCompleting = false;
        historyStack = [];
        kbCursor = { active: false, row: 0, col: 0, cardIndex: -1 };
        kbSelected = null;
        score = 0;
        moves = 0;
        recycleCount = 0;
        isGameWon = false;
        celebrationParticles = [];
        stopConfetti();
        scoreEl.textContent = '0';
        movesEl.textContent = '0';
        autoCompleteBtn.classList.add('hidden');
        resetTimer();
        victoryModal.classList.add('hidden');

        foundations = [[], [], [], []];
        tableau = [[], [], [], [], [], [], []];
        pendingTableauCountDelta = [0, 0, 0, 0, 0, 0, 0];
        waste = [];

        let deck = presetSeed ? presetSeed.map(c => c.clone()) : shuffle(createDeck());
        if (!presetSeed) {
            initialDeckSeed = deck.map(c => c.clone());
        }

        // タブローへディール
        for (let i = 0; i < 7; i++) {
            for (let j = 0; j <= i; j++) {
                const card = deck.pop();
                card.faceUp = (j === i);
                tableau[i].push(card);
            }
        }

        stock = deck;
        stock.forEach(c => c.faceUp = false);

        updateLayout();
        draw();
    }

    // --- ルール判定 ---
    function canMoveToFoundation(card, fIndex) {
        const pile = foundations[fIndex];
        if (pile.length === 0) return card.rank.value === 1;
        const top = pile[pile.length - 1];
        return top.suitKey === card.suitKey && card.rank.value === top.rank.value + 1;
    }

    function canMoveToTableau(card, colIndex) {
        const pile = tableau[colIndex];
        if (pile.length === 0) return card.rank.value === 13;
        const top = pile[pile.length - 1];
        if (!top.faceUp) return false;
        return top.isRed() !== card.isRed() && card.rank.value === top.rank.value - 1;
    }

    // --- 山札クリック (ドロー・リサイクル時のアニメーション) ---
    function handleStockClick() {
        if (isInteractionLocked || activeAnimations.length > 0) return;
        const now = performance.now();
        if (now - lastStockClickTime < 260) return;
        lastStockClickTime = now;

        saveState();
        addMove();

        const stockPos = getStockPos();

        if (stock.length === 0) {
            // リサイクル: ウェイストから山札へ全カードを滑らかに戻す
            if (waste.length === 0) return;

            recycleCount++;
            // 自動回収中は減点しない
            if (!isAutoCompleting) {
                if (drawCount === 1) {
                    updateScore(SCORE_RECYCLE_PENALTY_DRAW1);
                    //showToast('山札補充 (-100点)');
                } else {
                    if (recycleCount >= 3) {
                        updateScore(SCORE_RECYCLE_PENALTY_DRAW3);
                        //showToast('山札補充 (-20点)');
                    } else {
                        //showToast('山札を補充しました');
                    }
                }
            }

            isInteractionLocked = true;
            const returningCards = [...waste].reverse();
            const fromPos = getWastePos();
            waste = [];
            playSound('recycle');

            // 全枚数を個別にアニメーションさせると重くなるため、見た目用の飛行カードは最大6枚に間引く
            const maxAnimatedCards = 6;
            const totalCount = returningCards.length;
            const step = totalCount > maxAnimatedCards ? (totalCount - 1) / (maxAnimatedCards - 1) : 1;
            const animatedIndices = new Set();
            if (totalCount <= maxAnimatedCards) {
                for (let i = 0; i < totalCount; i++) animatedIndices.add(i);
            } else {
                for (let i = 0; i < maxAnimatedCards; i++) {
                    animatedIndices.add(Math.round(i * step));
                }
            }

            // 全カードを正しい順序で先に山札データへ戻し、アニメーション中は非表示にする
            const animList = [];
            returningCards.forEach((c, idx) => {
                c.faceUp = false;
                stock.push(c);
                if (animatedIndices.has(idx)) {
                    animList.push(c);
                    undoHiddenCards.add(getCardKey(c));
                }
            });

            const recycleDuration = isAutoCompleting ? 90 : 220;
            const recycleDelay = isAutoCompleting ? 8 : 20;
            animList.forEach((c, animIdx) => {
                createCardAnimation(c, fromPos, stockPos, recycleDuration, {
                    delay: animIdx * recycleDelay,
                    faceUp: false,
                    onComplete: () => {
                        undoHiddenCards.delete(getCardKey(c));
                        if (animIdx === animList.length - 1) {
                            undoHiddenCards.clear();
                            isInteractionLocked = false;
                            draw();
                        }
                    }
                });
            });
        } else {
            // ドロー: 山札からウェイストへ滑らかに飛行アニメーション
            const count = Math.min(drawCount, stock.length);
            const drawnCards = [];
            for (let i = 0; i < count; i++) {
                drawnCards.push(stock.pop());
            }

            isInteractionLocked = true;

            // 3ドロー時は新規ドロー完了まで既存の2枚目・3枚目表示を非表示にする
            if (drawCount === 3) {
                isDrawingToWaste = true;
            }

            let finishedCount = 0;
            const animRefs = [];
            const drawDuration = isAutoCompleting ? 80 : 200;
            const drawDelay = isAutoCompleting ? 10 : 30;
            drawnCards.forEach((card, idx) => {
                const destPos = getWastePos(drawCount === 3 ? idx : 0);
                const anim = createCardAnimation(card, stockPos, destPos, drawDuration, {
                    delay: idx * drawDelay,
                    faceUp: true,
                    holdAtEnd: drawCount === 3,
                    onComplete: () => {
                        playSound('draw');
                        finishedCount++;
                        if (finishedCount === drawnCards.length) {
                            // 保持していた全アニメーションをまとめて解放し、同一フレーム内でwasteへ確定描画する
                            animRefs.forEach(ref => {
                                const i = activeAnimations.indexOf(ref);
                                if (i !== -1) activeAnimations.splice(i, 1);
                            });
                            drawnCards.forEach(c => {
                                c.faceUp = true;
                                waste.push(c);
                            });
                            isDrawingToWaste = false;
                            isInteractionLocked = false;
                            checkAutoCompleteAvailability();
                            draw();
                        }
                    }
                });
                animRefs.push(anim);
            });
        }
        draw();
    }

    // --- ダブルクリック / オートムーブ ---
    function tryAutoMoveCard(card, source) {
        if (isInteractionLocked || activeAnimations.length > 0 || !card || !card.faceUp) return false;

        // 1. 組札 (Foundation) 優先（場札の場合は列の一番上のカードのみ許可）
        const isTableauTop = source.zone !== 'tableau' ||
            source.cardIndex === tableau[source.colIndex].length - 1;
        if (isTableauTop) {
            for (let f = 0; f < 4; f++) {
                if (canMoveToFoundation(card, f)) {
                    executeAnimatedMove(source, { zone: 'foundation', colIndex: f }, [card]);
                    return true;
                }
            }
        }

        // 2. タブロー (Tableau)
        let movingCards = [card];
        if (source.zone === 'tableau') {
            movingCards = tableau[source.colIndex].slice(source.cardIndex);
        }

        for (let t = 0; t < 7; t++) {
            if (source.zone === 'tableau' && source.colIndex === t) continue;
            if (canMoveToTableau(card, t)) {
                executeAnimatedMove(source, { zone: 'tableau', colIndex: t }, movingCards);
                return true;
            }
        }

        return false;
    }

    // --- スムーズ移動実行関数 (全操作共通) ---
    function executeAnimatedMove(source, target, cards, startPos = null) {
        saveState();
        isInteractionLocked = true;
        kbSelected = null;

        // 3ドロー時に捨て札(Waste)から移動する場合、残り枚数に応じて何枚分スライドするかを計算
        let wasteShiftCount = 0;
        if (source.zone === 'waste' && drawCount === 3) {
            const beforeVisible = Math.min(3, waste.length);
            const afterVisible = Math.min(3, waste.length - 1);
            // 3枚表示中かつ4枚以上あった場合は左から1枚繰り上がるため1列分スライド
            if (waste.length > 3) {
                wasteShiftCount = 1;
            } else if (beforeVisible > afterVisible) {
                wasteShiftCount = 0;
            }
        }

        // 移動元のスタックからカードを抜き出し
        if (source.zone === 'waste') {
            waste.pop();
            if (wasteShiftCount > 0) {
                triggerWasteSlide(wasteShiftCount);
            }
        } else if (source.zone === 'tableau') {
            tableau[source.colIndex].splice(source.cardIndex, cards.length);
        } else if (source.zone === 'foundation') {
            foundations[source.colIndex].pop();
        }

        const fromPos = startPos || (source.zone === 'tableau'
            ? getTableauPos(source.colIndex, source.cardIndex)
            : source.zone === 'waste'
                ? getWastePos(drawCount === 3 ? Math.min(2, waste.length) : 0)
                : getFoundationPos(source.colIndex));

        // 移動先が場札の場合、飛行中から列の縮小を開始させて着地座標と完全一致させる
        let targetSpacing = layout.tableauCardOverlapY;
        if (target.zone === 'tableau') {
            pendingTableauCountDelta[target.colIndex] += cards.length;
            targetSpacing = getEffectiveColumnOverlapY(target.colIndex);
            // 着地時点で目標の重なり幅に到達するよう即座に同期（途中の重なり崩れ防止）
            currentTableauOverlaps[target.colIndex] = targetSpacing;
        }

        const toPos = getTargetCoords(target);

        // 列のカード増減による重なり幅の伸縮アニメーションを開始
        requestAnimationFrame(renderLoop);

        const moveDuration = isAutoCompleting ? 85 : 220;
        createCardAnimation(cards, fromPos, toPos, moveDuration, {
            verticalSpacing: targetSpacing,
            onComplete: () => {
                addMove();

                // 移動元タブローの未めくりカードをオープン
                if (source.zone === 'tableau') {
                    const col = tableau[source.colIndex];
                    if (col.length > 0 && !col[col.length - 1].faceUp) {
                        col[col.length - 1].faceUp = true;
                        updateScore(SCORE_FLIP_CARD);
                        playSound('flip');
                    }
                }

                // 移動先へ格納 & スコア加算
                if (target.zone === 'foundation') {
                    foundations[target.colIndex].push(...cards);
                    if (source.zone === 'waste') updateScore(SCORE_WASTE_TO_FOUNDATION);
                    else if (source.zone === 'tableau') updateScore(SCORE_TABLEAU_TO_FOUNDATION);
                    playSound('foundation', cards[0] ? cards[0].rank.value : 1);
                } else if (target.zone === 'tableau') {
                    tableau[target.colIndex].push(...cards);
                    if (source.zone === 'waste') updateScore(SCORE_WASTE_TO_TABLEAU);
                    else if (source.zone === 'foundation') updateScore(SCORE_FOUNDATION_TO_TABLEAU);
                    playSound('place');
                }
                if (target.zone === 'tableau') pendingTableauCountDelta[target.colIndex] = 0;

                isInteractionLocked = false;
                if (kbCursor.row === 1) normalizeKbTableauIndex();
                checkAutoCompleteAvailability();
                checkWinCondition();
                draw();
            }
        });
    }

    // --- オートコンプリート (全カードオープン時に全自動回収) ---
    function checkAutoCompleteAvailability() {
        if (isGameWon) return;
        // 条件：場札（tableau）のすべてのカードが表向き（裏向きのカードが1枚もない）
        const hasFaceDownCards = tableau.some(col => col.some(c => !c.faceUp));

        // 全手札が判明しており、かつ組札（foundations）にまだ移されていないカードが残っている場合
        if (!hasFaceDownCards) {
            const remainingInTableau = tableau.reduce((sum, col) => sum + col.length, 0);
            const remainingInStock = stock.length + waste.length;

            if (remainingInTableau + remainingInStock > 0) {
                autoCompleteBtn.classList.remove('hidden');
                return;
            }
        }
        autoCompleteBtn.classList.add('hidden');
    }

    function triggerAutoComplete() {
        if (isAutoCompleting || isInteractionLocked) return;
        isAutoCompleting = true;
        //autoCompleteBtn.classList.add('hidden');
        showToast('自動回収中...');

        let stuckCounter = 0;
        let recyclesWithoutMove = 0;

        function step() {
            autoCompleteTimerId = null;

            if (isGameWon || !isAutoCompleting) {
                isAutoCompleting = false;
                return;
            }

            // アニメーション完了待ち（ロック中・アニメーション中は待機して再チェック）
            if (isInteractionLocked || activeAnimations.length > 0) {
                autoCompleteTimerId = setTimeout(step, 16);
                return;
            }

            let found = false;
            let movedToFoundation = false;

            // 1. 捨て札(Waste)から組札へ移動可能かチェック
            if (waste.length > 0) {
                const wasteTop = waste[waste.length - 1];
                for (let f = 0; f < 4; f++) {
                    if (canMoveToFoundation(wasteTop, f)) {
                        executeAnimatedMove(
                            { zone: 'waste' },
                            { zone: 'foundation', colIndex: f },
                            [wasteTop]
                        );
                        found = true;
                        movedToFoundation = true;
                        break;
                    }
                }
            }

            // 2. 場札(Tableau)の末尾カードから組札へ移動可能かチェック
            if (!found) {
                for (let c = 0; c < 7; c++) {
                    const col = tableau[c];
                    if (col.length === 0) continue;
                    const topCard = col[col.length - 1];

                    for (let f = 0; f < 4; f++) {
                        if (canMoveToFoundation(topCard, f)) {
                            executeAnimatedMove(
                                { zone: 'tableau', colIndex: c, cardIndex: col.length - 1 },
                                { zone: 'foundation', colIndex: f },
                                [topCard]
                            );
                            found = true;
                            movedToFoundation = true;
                            break;
                        }
                    }
                    if (found) break;
                }
            }

            // 3. 場札/捨て札から直接移せないが、山札(Stock)に残っている場合は1枚めくって継続
            if (!found && (stock.length > 0 || waste.length > 0)) {
                const isRecycling = (stock.length === 0 && waste.length > 0);
                if (isRecycling) {
                    recyclesWithoutMove++;
                    // 3ドローで1周めくっても組札へ移せないカードが埋もれている場合は1ドローへ切り替えて回収
                    if (drawCount === 3 && recyclesWithoutMove >= 2) {
                        setDrawMode(1);
                        recyclesWithoutMove = 0;
                    }
                }
                handleStockClick();
                found = true;
            }

            if (found) {
                stuckCounter = 0;
                if (movedToFoundation) {
                    recyclesWithoutMove = 0;
                }
                autoCompleteTimerId = setTimeout(step, 25);
            } else if (!isGameWon && stuckCounter < 5) {
                // 状態反映のラグ対策として数回リトライ
                stuckCounter++;
                autoCompleteTimerId = setTimeout(step, 30);
            } else {
                isAutoCompleting = false;
            }
        }

        step();
    }

    // --- 勝利判定 ---
    function checkWinCondition() {
        const total = foundations.reduce((sum, pile) => sum + pile.length, 0);
        if (total === 52 && !isGameWon) {
            isGameWon = true;
            stopTimer();
            playSound('victory');
            createCelebration();
            showVictoryModal();
        }
    }

    function showVictoryModal() {
        if (victorySubtitleEl) {
            const randomMsg = VICTORY_MESSAGES[Math.floor(Math.random() * VICTORY_MESSAGES.length)];
            victorySubtitleEl.textContent = randomMsg;
        }
        finalScoreEl.textContent = score;
        finalTimeEl.textContent = timerEl.textContent;
        finalMovesEl.textContent = moves;
        victoryModal.classList.remove('hidden');
        victoryFocusIdx = drawCount === 3 ? 1 : 0;
        updateVictoryModalFocus();
        fitVictoryTitle();
    }

    // 紙吹雪アニメーションの停止・クリア
    function stopConfetti() {
        if (confettiAnimId) {
            cancelAnimationFrame(confettiAnimId);
            confettiAnimId = null;
        }
        celebrationParticles = [];
        if (confettiCanvas && confettiCtx) {
            confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
            confettiCanvas.classList.add('hidden');
        }
    }

    // 左右paddingを除いたモーダル内幅に CONGRATULATIONS! を自動調整
    function fitVictoryTitle() {
        const titleEl = document.getElementById('victoryTitle');
        if (!titleEl || victoryModal.classList.contains('hidden')) return;

        titleEl.style.fontSize = '';
        const modalBox = titleEl.parentElement;
        const style = window.getComputedStyle(modalBox);
        const contentWidth =
            modalBox.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight);

        const textWidth = titleEl.getBoundingClientRect().width;
        if (textWidth > contentWidth && contentWidth > 0) {
            const currentSize = parseFloat(window.getComputedStyle(titleEl).fontSize);
            const fittedSize = Math.floor(currentSize * (contentWidth / textWidth) * 10) / 10;
            titleEl.style.fontSize = `${Math.max(12, fittedSize)}px`;
        }
    }

    function createCelebration() {
        celebrationParticles = [];
        if (!confettiCanvas || !confettiCtx) return;

        stopConfetti();
        confettiCanvas.classList.remove('hidden');

        const dpr = window.devicePixelRatio || 1;
        const rect = container.getBoundingClientRect();
        confettiCanvas.width = rect.width * dpr;
        confettiCanvas.height = rect.height * dpr;
        confettiCtx.resetTransform();
        confettiCtx.scale(dpr, dpr);

        const w = rect.width;
        const h = rect.height;
        const colors = ['#fbbf24', '#f59e0b', '#ef4444', '#10b981', '#38bdf8', '#f472b6', '#ffffff'];

        const spawnPiece = (isBurst = false) => {
            return {
                x: isBurst ? w * (0.2 + Math.random() * 0.6) : Math.random() * w,
                y: isBurst ? h * 0.45 : -20 - Math.random() * h * 0.5,
                vx: isBurst ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 1.5,
                vy: isBurst ? -6 - Math.random() * 10 : 0.6 + Math.random() * 0.9,
                w: Math.random() * 8 + 6,
                h: Math.random() * 4 + 4,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * 360,
                vRot: (Math.random() - 0.5) * 8,
                flipPhase: Math.random() * Math.PI * 2,
                flipSpeed: 0.06 + Math.random() * 0.08,
                swayPhase: Math.random() * Math.PI * 2,
                swaySpeed: 0.02 + Math.random() * 0.03
            };
        };

        // 初期バースト（下から弾ける紙吹雪）＋上部から降り注ぐ紙吹雪
        for (let i = 0; i < 70; i++) celebrationParticles.push(spawnPiece(true));
        for (let i = 0; i < 90; i++) celebrationParticles.push(spawnPiece(false));

        function animateConfetti() {
            if (!isGameWon) {
                stopConfetti();
                return;
            }

            const curW = container.clientWidth;
            const curH = container.clientHeight;
            confettiCtx.clearRect(0, 0, curW, curH);

            for (let i = celebrationParticles.length - 1; i >= 0; i--) {
                const p = celebrationParticles[i];
                p.swayPhase += p.swaySpeed;
                p.flipPhase += p.flipSpeed;
                p.rotation += p.vRot;

                // 初速の減衰と重力・空気抵抗
                p.vx *= 0.96;
                p.vy = Math.min(p.vy + 0.04, 1.3);
                p.x += p.vx + Math.sin(p.swayPhase) * 0.8;
                p.y += p.vy;

                // 下端まで落ちたら再投入せず削除する
                if (p.y > curH + 20) {
                    celebrationParticles.splice(i, 1);
                    continue;
                }

                confettiCtx.save();
                confettiCtx.translate(p.x, p.y);
                confettiCtx.rotate((p.rotation * Math.PI) / 180);
                confettiCtx.scale(1, Math.cos(p.flipPhase));
                confettiCtx.fillStyle = p.color;
                confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                confettiCtx.restore();
            }

            // すべての紙吹雪が落ちきったらアニメーションを終了
            if (celebrationParticles.length === 0) {
                stopConfetti();
                return;
            }

            confettiAnimId = requestAnimationFrame(animateConfetti);
        }

        confettiAnimId = requestAnimationFrame(animateConfetti);
    }

    // --- 描画ロジック ---
    function drawCardBack(x, y, w, h, r) {
        ctx.save();
        ctx.translate(x, y);

        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, r);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#94a3b8';
        ctx.stroke();

        const inset = Math.max(3, w * 0.05);
        ctx.beginPath();
        ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, r * 0.7);
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#1e3a8a');
        grad.addColorStop(0.5, '#2563eb');
        grad.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#ffffff25';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function drawCardFront(card, x, y, w, h, r, isFloating = false) {
        ctx.save();
        ctx.translate(x, y);

        if (isFloating) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = 18;
            ctx.shadowOffsetY = 10;
        } else {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
            ctx.shadowBlur = 4;
            ctx.shadowOffsetY = 2;
        }

        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, r);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#cbd5e1';
        ctx.stroke();

        const textColor = card.isRed() ? '#dc2626' : '#111827';
        ctx.fillStyle = textColor;

        const fontSize = Math.max(9, Math.round(w * 0.19));
        ctx.font = `bold ${fontSize}px ${fontType}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        const pad = Math.max(4, Math.round(w * 0.08));
        const ccX = pad + fontSize * 0.35;
        const ccY = pad * 1.5 + fontSize;
        const ccW = fontSize * 2;
        ctx.fillText(card.rank.label, ccX, pad, ccW);

        const miniSuitSize = Math.max(9, Math.round(w * 0.16));
        ctx.font = `${miniSuitSize}px ${fontType}`;
        ctx.fillText(card.suit.symbol, ccX, ccY, ccW);

        ctx.save();
        ctx.translate(w, h);
        ctx.rotate(Math.PI);
        ctx.font = `bold ${fontSize}px ${fontType}`;
        ctx.fillText(card.rank.label, ccX, pad);
        ctx.font = `${miniSuitSize}px ${fontType}`;
        ctx.fillText(card.suit.symbol, ccX, ccY, ccW);
        ctx.restore();

        if (['J', 'Q', 'K'].includes(card.rank.label)) {
            drawCourtCardIllustration(card, w, h);
        } else {
            const centerSize = Math.max(16, Math.round(w * 0.38));
            ctx.font = `${centerSize}px ${fontType}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(card.suit.symbol, w / 2, h / 2);
        }

        ctx.restore();
    }

    // 絵札 (K, Q, J) 専用の中央ベクターイラスト描画
    function drawCourtCardIllustration(card, w, h) {
        const isRed = card.isRed();
        const mainColor = isRed ? '#dc2626' : '#1e293b';
        const subColor = isRed ? '#fca5a5' : '#cbd5e1';
        const goldColor = '#d97706';
        const goldLight = '#fbbf24';

        const frameX = w * 0.23;
        const frameY = h * 0.18;
        const frameW = w * 0.54;
        const frameH = h * 0.64;
        const cx = w / 2;
        const cy = h / 2;

        ctx.save();

        // 1. 中央装飾フレーム（内枠）
        ctx.beginPath();
        ctx.roundRect(frameX, frameY, frameW, frameH, Math.max(3, w * 0.04));
        ctx.fillStyle = isRed ? 'rgba(254, 226, 226, 0.35)' : 'rgba(241, 245, 249, 0.55)';
        ctx.fill();
        ctx.lineWidth = Math.max(1, w * 0.015);
        ctx.strokeStyle = goldColor;
        ctx.stroke();

        // 内側の二重線
        const inset = Math.max(2, w * 0.025);
        ctx.beginPath();
        ctx.roundRect(frameX + inset, frameY + inset, frameW - inset * 2, frameH - inset * 2, Math.max(2, w * 0.02));
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = subColor;
        ctx.stroke();

        // 2. 背景の透かしスート（上下対称）
        ctx.fillStyle = isRed ? 'rgba(220, 38, 38, 0.12)' : 'rgba(15, 23, 42, 0.10)';
        ctx.font = `${Math.round(frameW * 0.42)}px ${fontType}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.suit.symbol, cx, frameY + frameH * 0.26);

        ctx.save();
        ctx.translate(cx, frameY + frameH * 0.74);
        ctx.rotate(Math.PI);
        ctx.fillText(card.suit.symbol, 0, 0);
        ctx.restore();

        // 3. ランク別の専用シンボルイラスト（K: 王冠 / Q: ティアラと薔薇 / J: 羽根付き帽子と剣）
        const iconScale = Math.min(frameW, frameH * 0.55);

        if (card.rank.label === 'K') {
            // --- KING: 重厚な王冠イラスト ---
            const cw = iconScale * 0.72;
            const ch = iconScale * 0.48;
            const topY = cy - ch * 0.55;
            const botY = cy + ch * 0.45;

            ctx.beginPath();
            ctx.moveTo(cx - cw * 0.45, botY);
            ctx.lineTo(cx - cw * 0.55, topY + ch * 0.25);
            ctx.lineTo(cx - cw * 0.22, topY + ch * 0.55);
            ctx.lineTo(cx, topY);
            ctx.lineTo(cx + cw * 0.22, topY + ch * 0.55);
            ctx.lineTo(cx + cw * 0.55, topY + ch * 0.25);
            ctx.lineTo(cx + cw * 0.45, botY);
            ctx.closePath();

            const grad = ctx.createLinearGradient(cx - cw / 2, topY, cx + cw / 2, botY);
            grad.addColorStop(0, goldLight);
            grad.addColorStop(0.5, '#f59e0b');
            grad.addColorStop(1, '#b45309');
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.lineWidth = Math.max(1, w * 0.015);
            ctx.strokeStyle = '#78350f';
            ctx.stroke();

            // 王冠の先端宝石（3点）
            const gems = [
                { x: cx - cw * 0.55, y: topY + ch * 0.22 },
                { x: cx, y: topY - ch * 0.05 },
                { x: cx + cw * 0.55, y: topY + ch * 0.22 }
            ];
            gems.forEach(g => {
                ctx.beginPath();
                ctx.arc(g.x, g.y, Math.max(1.5, w * 0.022), 0, Math.PI * 2);
                ctx.fillStyle = mainColor;
                ctx.fill();
            });

            // 王冠の帯ライン
            ctx.fillStyle = mainColor;
            ctx.fillRect(cx - cw * 0.43, botY - ch * 0.2, cw * 0.86, ch * 0.14);

        } else if (card.rank.label === 'Q') {
            // --- QUEEN: 優雅なティアラ＆スートジュエル ---
            const tw = iconScale * 0.68;
            const th = iconScale * 0.44;
            const botY = cy + th * 0.42;
            const topY = cy - th * 0.52;

            // ティアラのアーチ曲線
            ctx.beginPath();
            ctx.moveTo(cx - tw * 0.48, botY);
            ctx.quadraticCurveTo(cx - tw * 0.35, topY + th * 0.35, cx - tw * 0.2, topY + th * 0.52);
            ctx.quadraticCurveTo(cx, topY - th * 0.1, cx + tw * 0.2, topY + th * 0.52);
            ctx.quadraticCurveTo(cx + tw * 0.35, topY + th * 0.35, cx + tw * 0.48, botY);
            ctx.closePath();

            const grad = ctx.createLinearGradient(cx, topY, cx, botY);
            grad.addColorStop(0, '#fde68a');
            grad.addColorStop(1, goldColor);
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.lineWidth = Math.max(1, w * 0.014);
            ctx.strokeStyle = '#92400e';
            ctx.stroke();

            // 中央の大きなスート宝石
            ctx.fillStyle = mainColor;
            ctx.font = `${Math.round(iconScale * 0.28)}px ${fontType}`;
            ctx.fillText(card.suit.symbol, cx, cy + th * 0.05);

        } else if (card.rank.label === 'J') {
            // --- JACK: 騎士の盾（シールド）＆羽根飾りエンブレム ---
            const sw = iconScale * 0.52;
            const sh = iconScale * 0.58;
            const topY = cy - sh * 0.48;
            const botY = cy + sh * 0.52;

            // シールド（盾）の外形
            ctx.beginPath();
            ctx.moveTo(cx - sw * 0.5, topY);
            ctx.lineTo(cx + sw * 0.5, topY);
            ctx.lineTo(cx + sw * 0.5, topY + sh * 0.45);
            ctx.quadraticCurveTo(cx + sw * 0.45, botY - sh * 0.15, cx, botY);
            ctx.quadraticCurveTo(cx - sw * 0.45, botY - sh * 0.15, cx - sw * 0.5, topY + sh * 0.45);
            ctx.closePath();

            ctx.fillStyle = mainColor;
            ctx.fill();
            ctx.lineWidth = Math.max(1.2, w * 0.018);
            ctx.strokeStyle = goldLight;
            ctx.stroke();

            // 盾の斜めストライプ装飾
            ctx.save();
            ctx.clip();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = sw * 0.22;
            ctx.beginPath();
            ctx.moveTo(cx - sw, topY);
            ctx.lineTo(cx + sw, botY);
            ctx.stroke();
            ctx.restore();

            // 盾の中央に白抜きのスートマーク
            ctx.fillStyle = '#ffffff';
            ctx.font = `${Math.round(sw * 0.52)}px ${fontType}`;
            ctx.fillText(card.suit.symbol, cx, cy);
        }

        ctx.restore();
    }

    function drawEmptySlot(x, y, w, h, r, label = '', icon = '') {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.stroke();

        if (icon instanceof Path2D) {
            const iconSize = w * 0.4;
            const scale = iconSize / 24;
            ctx.save();
            ctx.translate(x + (w - iconSize) / 2, y + (h - iconSize) / 2);
            ctx.scale(scale, scale);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.fill(icon);
            ctx.restore();
        } else if (icon || label) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (icon) {
                ctx.font = `${Math.round(w * 0.35)}px ${fontType}`;
                ctx.fillText(icon, x + w / 2, y + h / 2);
            } else if (label) {
                ctx.font = `bold ${Math.round(w * 0.24)}px ${fontType}`;
                ctx.fillText(label, x + w / 2, y + h / 2);
            }
        }
        ctx.restore();
    }

    // 選択・カーソル用のアウトライン描画
    function drawOutline(x, y, w, h, r, color, lineWidth = 3, gap = 4) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x - gap, y - gap, w + gap * 2, h + gap * 2, r + gap);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
    }

    // キーボード選択・カーソル位置の矩形座標を計算
    function getSelectionRect(sel) {
        const { cardWidth: cw, cardHeight: ch } = layout;
        if (sel.zone === 'stock') {
            const p = getStockPos();
            return { x: p.x, y: p.y, w: cw, h: ch };
        }
        if (sel.zone === 'waste') {
            const p = getWastePos();
            return { x: p.x, y: p.y, w: cw, h: ch };
        }
        if (sel.zone === 'foundation') {
            const p = getFoundationPos(sel.colIndex);
            return { x: p.x, y: p.y, w: cw, h: ch };
        }
        if (sel.zone === 'tableau') {
            const pile = tableau[sel.colIndex] || [];
            if (pile.length === 0) {
                const p = getTableauPos(sel.colIndex, 0);
                return { x: p.x, y: p.y, w: cw, h: ch };
            }
            const startIdx = Math.max(0, Math.min(pile.length - 1, sel.cardIndex >= 0 ? sel.cardIndex : pile.length - 1));
            const p = getTableauPos(sel.colIndex, startIdx);
            const overlap = currentTableauOverlaps[sel.colIndex] || getColumnOverlapY(pile);
            let spanHeight = 0;
            for (let i = startIdx; i < pile.length - 1; i++) {
                spanHeight += (pile[i] && pile[i].faceUp) ? overlap : layout.tableauFaceDownOverlapY;
            }
            return { x: p.x, y: p.y, w: cw, h: ch + spanHeight };
        }
        return null;
    }

    // 現在のキーボードカーソルが指すターゲット情報を取得
    function getKbCursorTarget() {
        if (kbCursor.row === 0) {
            if (kbCursor.col === 0) return { zone: 'stock', colIndex: 0, cardIndex: -1 };
            if (kbCursor.col === 1) return { zone: 'waste', colIndex: 0, cardIndex: waste.length - 1 };
            return { zone: 'foundation', colIndex: kbCursor.col - 2, cardIndex: -1 };
        }
        const pile = tableau[kbCursor.col] || [];
        const idx = pile.length === 0 ? -1 : Math.max(0, Math.min(pile.length - 1, kbCursor.cardIndex >= 0 ? kbCursor.cardIndex : pile.length - 1));
        return { zone: 'tableau', colIndex: kbCursor.col, cardIndex: idx };
    }

    // 場札列の表向きカード位置へカーソルIndexを補正
    function normalizeKbTableauIndex() {
        const pile = tableau[kbCursor.col] || [];
        if (pile.length === 0) {
            kbCursor.cardIndex = -1;
            return;
        }
        const firstFaceUp = pile.findIndex(c => c.faceUp);
        if (firstFaceUp === -1) {
            kbCursor.cardIndex = pile.length - 1;
        } else if (kbCursor.cardIndex < firstFaceUp || kbCursor.cardIndex >= pile.length) {
            kbCursor.cardIndex = pile.length - 1;
        }
    }

    // キーボード入力ハンドラ
    function handleKeyDown(e) {
        const key = e.key.toLowerCase();
        // 操作説明モーダル表示中のキーボード操作
        if (helpModal && !helpModal.classList.contains('hidden')) {
            if (key === 'escape' || key === 'h' || key === '?' || key === ' ' || key === 'enter' || key === 'backspace' || key === 'delete') {
                e.preventDefault();
                closeHelpModal();
            }
            return;
        }

        // ゲーム開始時／新規ゲーム モーダル表示中のキーボード操作
        if (drawSelectModal && !drawSelectModal.classList.contains('hidden')) {
            const btns = getVisibleModalButtons();
            if (key === 'arrowup' || key === 'w' || key === 'arrowleft' || key === 'a') {
                e.preventDefault();
                modalFocusIdx = (modalFocusIdx - 1 + btns.length) % btns.length;
                updateModalFocus();
            } else if (key === 'arrowdown' || key === 's' || key === 'arrowright' || key === 'd') {
                e.preventDefault();
                modalFocusIdx = (modalFocusIdx + 1) % btns.length;
                updateModalFocus();
            } else if (key === ' ' || key === 'enter') {
                e.preventDefault();
                if (btns[modalFocusIdx]) btns[modalFocusIdx].click();
            } else if (key === '1') {
                e.preventDefault();
                selectDraw1Btn.click();
            } else if (key === '3') {
                e.preventDefault();
                selectDraw3Btn.click();
            } else if ((key === 'escape' || key === 'backspace' || key === 'delete') && !drawSelectCancelBtn.classList.contains('hidden')) {
                e.preventDefault();
                closeDrawSelectModal();
            }
            return;
        }

        if (victoryModal && !victoryModal.classList.contains('hidden')) {
            const btns = getVisibleVictoryButtons();
            if (key === 'arrowleft' || key === 'a' || key === 'arrowup' || key === 'w') {
                e.preventDefault();
                victoryFocusIdx = (victoryFocusIdx - 1 + btns.length) % btns.length;
                updateVictoryModalFocus();
            } else if (key === 'arrowright' || key === 'd' || key === 'arrowdown' || key === 's') {
                e.preventDefault();
                victoryFocusIdx = (victoryFocusIdx + 1) % btns.length;
                updateVictoryModalFocus();
            } else if (key === ' ' || key === 'enter') {
                e.preventDefault();
                if (btns[victoryFocusIdx]) btns[victoryFocusIdx].click();
            } else if (key === '1') {
                e.preventDefault();
                modalPlayDraw1Btn.click();
            } else if (key === '3') {
                e.preventDefault();
                modalPlayDraw3Btn.click();
            }
            return;
        }

        // 操作説明モーダルを開く
        if (key === 'h' || key === '?') { e.preventDefault(); openHelpModal(); return; }

        // 効果音 ON/OFF
        if (key === 'm') { e.preventDefault(); toggleMute(); return; }

        // 1/2/3/4 ショートカット（Undo / Restart / Auto / New）
        if (key === '1') { e.preventDefault(); undo(); return; }
        if (key === '2') { e.preventDefault(); startNewGame(initialDeckSeed); return; }
        if (key === '3') { e.preventDefault(); if (!autoCompleteBtn.classList.contains('hidden')) triggerAutoComplete(); return; }
        if (key === '4') { e.preventDefault(); openDrawSelectModal(true); return; }

        if (isGameWon || isInteractionLocked || activeAnimations.length > 0) return;

        // キャンセル（Backspace / Delete）
        if (key === 'backspace' || key === 'delete') {
            e.preventDefault();
            if (kbSelected) {
                kbSelected = null;
                draw();
            }
            return;
        }

        // 移動（WASD / 矢印キー）
        const isMoveKey = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(key);
        if (isMoveKey) {
            e.preventDefault();
            if (!kbCursor.active) {
                kbCursor.active = true;
                kbCursor.row = 0;
                kbCursor.col = 0;
                kbCursor.cardIndex = -1;
                draw();
                return;
            }
            kbCursor.active = true;
            if (key === 'arrowleft' || key === 'a') {
                const maxCol = kbCursor.row === 0 ? 5 : 6;
                if (e.shiftKey && kbCursor.col === 0) {
                    kbCursor.row = kbCursor.row === 0 ? 1 : 0;
                    kbCursor.col = kbCursor.row === 0 ? 5 : 6;
                } else {
                    kbCursor.col = (kbCursor.col - 1 + maxCol + 1) % (maxCol + 1);
                }
                if (kbCursor.row === 1) { kbCursor.cardIndex = -1; normalizeKbTableauIndex(); }
            } else if (key === 'arrowright' || key === 'd') {
                const maxCol = kbCursor.row === 0 ? 5 : 6;
                if (e.shiftKey && kbCursor.col === maxCol) {
                    kbCursor.row = kbCursor.row === 0 ? 1 : 0;
                    kbCursor.col = 0;
                } else {
                    kbCursor.col = (kbCursor.col + 1) % (maxCol + 1);
                }
                if (kbCursor.row === 1) { kbCursor.cardIndex = -1; normalizeKbTableauIndex(); }
            } else if (key === 'arrowup' || key === 'w') {
                if (kbCursor.row === 1) {
                    const pile = tableau[kbCursor.col] || [];
                    normalizeKbTableauIndex();
                    const firstFaceUp = pile.findIndex(c => c.faceUp);
                    if (!e.shiftKey && !kbSelected && firstFaceUp !== -1 && kbCursor.cardIndex > firstFaceUp) {
                        kbCursor.cardIndex--;
                    } else {
                        kbCursor.row = 0;
                        kbCursor.col = kbCursor.col <= 1 ? kbCursor.col : Math.min(5, kbCursor.col - 1);
                    }
                } else if (e.shiftKey) {
                    kbCursor.row = 1;
                    kbCursor.col = kbCursor.col <= 1 ? kbCursor.col : Math.min(6, kbCursor.col + 1);
                    kbCursor.cardIndex = -1;
                    normalizeKbTableauIndex();
                }
            } else if (key === 'arrowdown' || key === 's') {
                if (kbCursor.row === 0) {
                    kbCursor.row = 1;
                    kbCursor.col = kbCursor.col <= 1 ? kbCursor.col : Math.min(6, kbCursor.col + 1);
                    kbCursor.cardIndex = -1;
                    normalizeKbTableauIndex();
                } else {
                    const pile = tableau[kbCursor.col] || [];
                    normalizeKbTableauIndex();
                    if (e.shiftKey) {
                        kbCursor.cardIndex = pile.length - 1;
                        normalizeKbTableauIndex();
                    } else if (!kbSelected && kbCursor.cardIndex < pile.length - 1) {
                        kbCursor.cardIndex++;
                    }
                }
            }
            draw();
            return;
        }

        // 決定（Space / Enter）
        if (key === ' ' || key === 'enter') {
            e.preventDefault();
            kbCursor.active = true;
            const target = getKbCursorTarget();

            if (target.zone === 'stock') {
                kbSelected = null;
                handleStockClick();
                return;
            }

            // すでにカードを選択中なら移動先として判定
            if (kbSelected) {
                const isSame = kbSelected.zone === target.zone &&
                               kbSelected.colIndex === target.colIndex &&
                               (target.zone !== 'tableau' || kbSelected.cardIndex === target.cardIndex);
                if (isSame) {
                    // 同じカードでもう一度決定 -> ダブルクリック相当のオートムーブ
                    const card = kbSelected.cards[0];
                    const src = { zone: kbSelected.zone, colIndex: kbSelected.colIndex, cardIndex: kbSelected.cardIndex };
                    kbSelected = null;
                    if (tryAutoMoveCard(card, src)) {
                        return;
                    }
                    draw();
                    return;
                }
                const firstCard = kbSelected.cards[0];
                if (target.zone === 'foundation' && kbSelected.cards.length === 1 && canMoveToFoundation(firstCard, target.colIndex)) {
                    executeAnimatedMove(kbSelected, { zone: 'foundation', colIndex: target.colIndex }, kbSelected.cards);
                    return;
                }
                if (target.zone === 'tableau' && canMoveToTableau(firstCard, target.colIndex)) {
                    executeAnimatedMove(kbSelected, { zone: 'tableau', colIndex: target.colIndex }, kbSelected.cards);
                    return;
                }
                // 無効な移動先の場合は選択を解除
                kbSelected = null;
                draw();
                return;
            }

            // 未選択ならカーソル位置のカードを選択
            if (target.zone === 'waste' && waste.length > 0) {
                kbSelected = { zone: 'waste', colIndex: 0, cardIndex: waste.length - 1, cards: [waste[waste.length - 1]] };
            } else if (target.zone === 'foundation' && foundations[target.colIndex].length > 0) {
                const pile = foundations[target.colIndex];
                kbSelected = { zone: 'foundation', colIndex: target.colIndex, cardIndex: pile.length - 1, cards: [pile[pile.length - 1]] };
            } else if (target.zone === 'tableau' && tableau[target.colIndex].length > 0) {
                const pile = tableau[target.colIndex];
                const card = pile[target.cardIndex];
                if (card && card.faceUp) {
                    kbSelected = { zone: 'tableau', colIndex: target.colIndex, cardIndex: target.cardIndex, cards: pile.slice(target.cardIndex) };
                }
            }
            draw();
        }
    }

    function draw() {
        const w = container.clientWidth;
        const h = container.clientHeight;
        ctx.clearRect(0, 0, w, h);

        const { cardWidth: cw, cardHeight: ch, cardRadius: cr, paddingX, paddingTop, gapX, tableauOffsetY } = layout;

        // 1. 山札 (Stock)
        const stockPos = getStockPos();
        if (stock.length === 0) {
            drawEmptySlot(stockPos.x, stockPos.y, cw, ch, cr, '', restartIconPath);
        } else {
            // Undoアニメーションで山札へ戻っている最中のカード枚数を除いた厚みで描画
            let hiddenStockCount = 0;
            for (let i = 0; i < stock.length; i++) {
                if (undoHiddenCards.has(getCardKey(stock[i]))) hiddenStockCount++;
            }
            const visibleStockCount = Math.max(0, stock.length - hiddenStockCount);
            const thickness = visibleStockCount > 0 ? Math.min(visibleStockCount, 3) : 0;
            for (let i = 0; i < thickness; i++) {
                drawCardBack(stockPos.x - i, stockPos.y - i, cw, ch, cr);
            }
        }

        // 2. 捨て札 (Waste)
        const wasteBaseX = paddingX + cw + gapX;
        if (waste.length === 0) {
            drawEmptySlot(wasteBaseX, paddingTop, cw, ch, cr);
        } else {
            if (drawCount === 3) {
                const count = Math.min(3, waste.length);
                const startIndex = waste.length - count;

                const isSingleCardHidden = waste.length === 1 && (
                    (drag.active && drag.source.zone === 'waste') ||
                    (returningState.active && returningState.source.zone === 'waste') ||
                    undoHiddenCards.has(getCardKey(waste[0]))
                );
                if (isSingleCardHidden) {
                    drawEmptySlot(wasteBaseX, paddingTop, cw, ch, cr);
                }

                // スライドアニメーションの補間オフセット計算
                let slideOffsetPx = 0;
                if (wasteSlideAnim) {
                    const elapsed = performance.now() - wasteSlideAnim.startTime;
                    const progress = Math.min(1, elapsed / wasteSlideAnim.duration);
                    const ease = easeOutCubic(progress);
                    // 左にあった位置(-1列分)から現在位置(0)へ滑らかに移動
                    slideOffsetPx = -wasteSlideAnim.shiftCount * layout.wasteOffset3Draw * (1 - ease);
                    if (progress >= 1) {
                        wasteSlideAnim = null;
                    }
                }

                // 新規3ドロー中：既存の捨て札がある場合は一番上のカードのみ1枚目に残して裏にカードがあるように見せ、空のときのみ枠を描画する
                if (isDrawingToWaste) {
                    if (waste.length > 0) {
                        drawCardFront(waste[waste.length - 1], wasteBaseX, paddingTop, cw, ch, cr);
                    } else {
                        drawEmptySlot(wasteBaseX, paddingTop, cw, ch, cr);
                    }
                } else {

                    // アニメーション中に左端へ新しく顔を出すカードを1枚下から先読み描画
                    if (wasteSlideAnim && startIndex > 0) {
                        const emergingCard = waste[startIndex - 1];
                        if (!undoHiddenCards.has(getCardKey(emergingCard))) {
                            drawCardFront(emergingCard, wasteBaseX, paddingTop, cw, ch, cr);
                        }
                    }

                    const nowTime = performance.now();
                    for (let i = 0; i < count; i++) {
                        const card = waste[startIndex + i];
                        const cardKey = getCardKey(card);
                        if (undoHiddenCards.has(cardKey)) continue;
                        const isHiddenByDrag = drag.active && drag.source.zone === 'waste' && startIndex + i === waste.length - 1;
                        const isHiddenByReturn = returningState.active && returningState.source.zone === 'waste' && startIndex + i === waste.length - 1;
                        if (isHiddenByDrag || isHiddenByReturn) continue;
                        
                        // Undoによる捨て札内横スライド中の場合は、Z順を保ったままX座標のみ補間する
                        const undoSlide = undoWasteSlides.get(cardKey);
                        if (undoSlide) {
                            const elapsed = Math.max(0, nowTime - undoSlide.startTime);
                            const progress = Math.min(1, elapsed / undoSlide.duration);
                            const curSlideX = undoSlide.fromX + (undoSlide.toX - undoSlide.fromX) * easeOutCubic(progress);
                            drawCardFront(card, curSlideX, paddingTop, cw, ch, cr);
                            if (progress >= 1) {
                                undoWasteSlides.delete(cardKey);
                            }
                        } else {
                            const offsetX = i * layout.wasteOffset3Draw + slideOffsetPx;
                            drawCardFront(card, wasteBaseX + offsetX, paddingTop, cw, ch, cr);
                        }
                    }
                }
            } else {
                // 1ドロー時：ドラッグ中または戻るアニメーション中は1枚後ろのカードを表示する
                const isTopHidden = (drag.active && drag.source.zone === 'waste') ||
                                    (returningState.active && returningState.source.zone === 'waste') ||
                                    undoHiddenCards.has(getCardKey(waste[waste.length - 1]));
                if (!isTopHidden) {
                    drawCardFront(waste[waste.length - 1], wasteBaseX, paddingTop, cw, ch, cr);
                } else if (waste.length > 1) {
                    const secondCard = waste[waste.length - 2];
                    if (!undoHiddenCards.has(getCardKey(secondCard))) {
                        drawCardFront(secondCard, wasteBaseX, paddingTop, cw, ch, cr);
                    }
                } else {
                    drawEmptySlot(wasteBaseX, paddingTop, cw, ch, cr);
                }
            }
        }

        // 3. 組札 (Foundations)
        for (let i = 0; i < 4; i++) {
            const fPos = getFoundationPos(i);
            const pile = foundations[i];
            if (pile.length === 0) {
                drawEmptySlot(fPos.x, fPos.y, cw, ch, cr);
            } else {
                const top = pile[pile.length - 1];
                const isTopHidden = (drag.active && drag.source.zone === 'foundation' && drag.source.colIndex === i) ||
                                    (returningState.active && returningState.source.zone === 'foundation' && returningState.source.colIndex === i) ||
                                    undoHiddenCards.has(getCardKey(top));
                if (!isTopHidden) {
                    drawCardFront(top, fPos.x, fPos.y, cw, ch, cr);
                } else if (pile.length > 1) {
                    const secondCard = pile[pile.length - 2];
                    if (!undoHiddenCards.has(getCardKey(secondCard))) {
                        drawCardFront(secondCard, fPos.x, fPos.y, cw, ch, cr);
                    } else {
                        drawEmptySlot(fPos.x, fPos.y, cw, ch, cr);
                    }
                } else {
                    drawEmptySlot(fPos.x, fPos.y, cw, ch, cr);
                }
            }
        }

        // 4. 場札 (Tableau)
        for (let c = 0; c < 7; c++) {
            const tx = paddingX + c * (cw + gapX);
            const pile = tableau[c];

            // 目標の重なり幅へ向かって滑らかに補間（イージング追従）
            const targetOverlap = getEffectiveColumnOverlapY(c);
            if (currentTableauOverlaps[c] === undefined) {
                currentTableauOverlaps[c] = targetOverlap;
            }
            const diff = targetOverlap - currentTableauOverlaps[c];
            if (Math.abs(diff) > 0.15) {
                currentTableauOverlaps[c] += diff * 0.25;
            } else {
                currentTableauOverlaps[c] = targetOverlap;
            }

            if (pile.length === 0) {
                drawEmptySlot(tx, tableauOffsetY, cw, ch, cr, 'K');
            } else {
                let cy = tableauOffsetY;
                const faceUpOverlapY = currentTableauOverlaps[c];
                // 列内の途中のカードが浮き出ないよう、必ずインデックス順（奥→手前）に描画
                for (let r = 0; r < pile.length; r++) {
                    const isHiddenByDrag = drag.active && drag.source.zone === 'tableau' && drag.source.colIndex === c && r >= drag.source.cardIndex;
                    const isHiddenByReturn = returningState.active && returningState.source.zone === 'tableau' && returningState.source.colIndex === c && r >= returningState.source.cardIndex;
                    if (isHiddenByDrag || isHiddenByReturn) {
                        if (r === 0) {
                            drawEmptySlot(tx, tableauOffsetY, cw, ch, cr, 'K');
                        }
                        break;
                    }
                    const card = pile[r];
                    card.x = tx;
                    card.y = cy;
                    if (undoHiddenCards.has(getCardKey(card))) {
                        if (r === 0 && pile.length === 1) {
                            drawEmptySlot(tx, tableauOffsetY, cw, ch, cr, 'K');
                        }
                        cy += card.faceUp ? faceUpOverlapY : layout.tableauFaceDownOverlapY;
                        continue;
                    }
                    if (card.faceUp) {
                        drawCardFront(card, tx, cy, cw, ch, cr);
                        cy += faceUpOverlapY;
                    } else {
                        drawCardBack(tx, cy, cw, ch, cr);
                        cy += layout.tableauFaceDownOverlapY;
                    }
                }
            }
        }

        // 4.5. 選択中・カーソル中のカードアウトライン描画
        const outlineGap = Math.max(2, Math.min(4, Math.round(cw * 0.045)));
        if (kbSelected) {
            const selRect = getSelectionRect(kbSelected);
            if (selRect) {
                drawOutline(selRect.x, selRect.y, selRect.w, selRect.h, cr, '#22d3ee', Math.max(2.5, Math.min(3.5, outlineGap * 0.9)), outlineGap);
            }
        }
        if (kbCursor.active) {
            const curTarget = getKbCursorTarget();
            const curRect = getSelectionRect(curTarget);
            if (curRect) {
                drawOutline(curRect.x, curRect.y, curRect.w, curRect.h, cr, '#facc15', Math.max(2, Math.min(2.5, outlineGap * 0.7)), outlineGap);
            }
        }

        // 5. ドラッグ中のカード (最前面フローティングレイヤー)
        if (drag.active && drag.cards.length > 0) {
            const dragX = drag.currentX - drag.offsetX;
            let dragY = drag.currentY - drag.offsetY;
            const dragSpacing = (drag.source && drag.source.zone === 'tableau')
                ? (currentTableauOverlaps[drag.source.colIndex] || getColumnOverlapY(tableau[drag.source.colIndex]))
                : layout.tableauCardOverlapY;
            for (let i = 0; i < drag.cards.length; i++) {
                drawCardFront(drag.cards[i], dragX, dragY, cw, ch, cr, true);
                dragY += dragSpacing;
            }
        }

        // 6. アニメーション飛行中カード (最前面レイヤー)
        // 1枚目→2枚目→3枚目の重なり順（Zオーダー）を保つため、先頭から順に描画して完了分を後から削除する
        const now = performance.now();
        const completedCallbacks = [];
        for (let a = 0; a < activeAnimations.length; a++) {
            const anim = activeAnimations[a];
            if (!anim) continue;
            if (now < anim.startTime) continue;

            const elapsed = now - anim.startTime;
            const progress = Math.min(1, elapsed / anim.duration);
            const ease = easeOutCubic(progress);

            const curX = anim.fromX + (anim.toX - anim.fromX) * ease;
            const curY = anim.fromY + (anim.toY - anim.fromY) * ease;

            // 着地直前〜着地済み待機中は浮遊影を消して盤面カードと同じ影に馴染ませる（着地時のちらつき防止）
            const showFloatingShadow = progress < 0.85;

            let cardY = curY;
            for (let i = 0; i < anim.cards.length; i++) {
                const card = anim.cards[i];
                const isCardFaceUp = anim.faceUp !== null ? anim.faceUp : card.faceUp;
                if (isCardFaceUp) {
                    drawCardFront(card, curX, cardY, cw, ch, cr, showFloatingShadow);
                } else {
                    drawCardBack(curX, cardY, cw, ch, cr);
                }
                cardY += anim.verticalSpacing;
            }

            if (progress >= 1) {
                if (anim.holdAtEnd) {
                    if (!anim._notifiedHold) {
                        anim._notifiedHold = true;
                        if (anim.onComplete) completedCallbacks.push(anim.onComplete);
                    }
                    continue;
                }
                if (anim.onComplete) completedCallbacks.push(anim.onComplete);
                activeAnimations.splice(a, 1);
                a--;
            }
        }
        for (let i = 0; i < completedCallbacks.length; i++) {
            completedCallbacks[i]();
        }

        // 7. 勝利時パーティクル
        if (celebrationParticles.length > 0) {
            updateAndDrawParticles();
        }
    }

    function renderLoop() {
        draw();
        // いずれかの場札列が目標の重なり幅へ伸縮アニメーション中か判定
        const isTableauResizing = tableau.some((col, idx) => {
            const target = getEffectiveColumnOverlapY(idx);
            return Math.abs(target - (currentTableauOverlaps[idx] ?? target)) > 0.15;
        });
        if (activeAnimations.length > 0 || celebrationParticles.length > 0 || wasteSlideAnim !== null || undoWasteSlides.size > 0 || isTableauResizing) {
            requestAnimationFrame(renderLoop);
        }
    }

    function updateAndDrawParticles() {
        for (let i = celebrationParticles.length - 1; i >= 0; i--) {
            const p = celebrationParticles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.4;
            p.rotation += p.vRot;
            p.alpha -= 0.006;

            if (p.alpha <= 0 || p.y > container.clientHeight + 50) {
                celebrationParticles.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
        }
    }

    // --- ヒット判定 ---
    function getHitElement(x, y) {
        const { cardWidth: cw, cardHeight: ch, paddingX, paddingTop, gapX, tableauOffsetY } = layout;

        // 山札
        if (x >= paddingX && x <= paddingX + cw && y >= paddingTop && y <= paddingTop + ch) {
            return { zone: 'stock' };
        }

        // 捨て札
        const wasteX = paddingX + cw + gapX;
        let wasteActualX = wasteX;
        if (drawCount === 3 && waste.length > 1) {
            const count = Math.min(3, waste.length);
            wasteActualX = wasteX + (count - 1) * layout.wasteOffset3Draw;
        }
        if (waste.length > 0 && x >= wasteActualX && x <= wasteActualX + cw && y >= paddingTop && y <= paddingTop + ch) {
            return { zone: 'waste', cardIndex: waste.length - 1, card: waste[waste.length - 1] };
        }

        // 組札
        for (let i = 0; i < 4; i++) {
            const fx = paddingX + (i + 3) * (cw + gapX);
            if (x >= fx && x <= fx + cw && y >= paddingTop && y <= paddingTop + ch) {
                const pile = foundations[i];
                return {
                    zone: 'foundation',
                    colIndex: i,
                    card: pile.length > 0 ? pile[pile.length - 1] : null
                };
            }
        }

        // 場札
        for (let c = 0; c < 7; c++) {
            const tx = paddingX + c * (cw + gapX);
            if (x >= tx && x <= tx + cw) {
                const pile = tableau[c];
                if (pile.length === 0) {
                    if (y >= tableauOffsetY && y <= tableauOffsetY + ch) {
                        return { zone: 'tableau', colIndex: c, cardIndex: -1, card: null };
                    }
                    continue;
                }

                let cy = tableauOffsetY;
                const positions = [];
                const faceUpOverlapY = currentTableauOverlaps[c] || getColumnOverlapY(pile);
                for (let r = 0; r < pile.length; r++) {
                    positions.push(cy);
                    cy += pile[r].faceUp ? faceUpOverlapY : layout.tableauFaceDownOverlapY;
                }

                for (let r = pile.length - 1; r >= 0; r--) {
                    const cardTopY = positions[r];
                    const cardBottomY = (r === pile.length - 1) ? cardTopY + ch : positions[r + 1];

                    if (y >= cardTopY && y <= cardBottomY && x >= tx && x <= tx + cw) {
                        return {
                            zone: 'tableau',
                            colIndex: c,
                            cardIndex: r,
                            card: pile[r]
                        };
                    }
                }
            }
        }

        return null;
    }

    // --- ドロップ先判定 ---
    function getDropTarget(x, y) {
        const { cardWidth: cw, cardHeight: ch, paddingX, paddingTop, gapX, tableauOffsetY } = layout;

        // 組札
        for (let i = 0; i < 4; i++) {
            const fx = paddingX + (i + 3) * (cw + gapX);
            if (x >= fx - 10 && x <= fx + cw + 10 && y >= paddingTop - 10 && y <= paddingTop + ch + 20) {
                return { zone: 'foundation', colIndex: i };
            }
        }

        // 場札
        for (let c = 0; c < 7; c++) {
            const tx = paddingX + c * (cw + gapX);
            if (x >= tx - 10 && x <= tx + cw + 10) {
                const pile = tableau[c];
                let topY = tableauOffsetY;
                if (pile.length > 0) {
                    let cy = tableauOffsetY;
                    const faceUpOverlapY = currentTableauOverlaps[c] || getColumnOverlapY(pile);
                    for (let r = 0; r < pile.length - 1; r++) {
                        cy += pile[r].faceUp ? faceUpOverlapY : layout.tableauFaceDownOverlapY;
                    }
                    topY = cy;
                }
                if (y >= topY - 20 && y <= topY + ch + 120) {
                    return { zone: 'tableau', colIndex: c };
                }
            }
        }

        return null;
    }

    // --- イベントハンドラ ---
    function getCanvasCoords(e) {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : (e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0].clientX : e.clientX);
        const clientY = e.touches && e.touches.length > 0 ? e.touches[0].clientY : (e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0].clientY : e.clientY);
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    }

    function handlePointerDown(e) {
        // タッチ操作直後にブラウザが自動発火する疑似mousedownを無視する
        if (e.type === 'mousedown' && performance.now() - lastTouchTime < 500) {
            return;
        }
        if (isGameWon || isInteractionLocked) return;
        const coords = getCanvasCoords(e);
        pointerDownPos = { x: coords.x, y: coords.y };

        const hit = getHitElement(coords.x, coords.y);
        if (!hit) return;

        // 山札クリック
        if (hit.zone === 'stock') {
            kbCursor.active = false;
            kbSelected = null;
            handleStockClick();
            return;
        }

        if (!hit.card || !hit.card.faceUp) {
            if (kbCursor.active || kbSelected) {
                kbCursor.active = false;
                kbSelected = null;
                draw();
            }
            return;
        }

        // 単クリック／単タップされたカードに選択枠を表示
        kbCursor.active = true;
        if (hit.zone === 'waste') {
            kbCursor.row = 0; kbCursor.col = 1; kbCursor.cardIndex = -1;
        } else if (hit.zone === 'foundation') {
            kbCursor.row = 0; kbCursor.col = hit.colIndex + 2; kbCursor.cardIndex = -1;
        } else if (hit.zone === 'tableau') {
            kbCursor.row = 1; kbCursor.col = hit.colIndex; kbCursor.cardIndex = hit.cardIndex;
        }
        draw();

        // ドラッグ待機状態（まだアクティブにはせず、しきい値以上の移動でアクティブ化）
        drag.pending = true;
        drag.active = false;
        drag.source = hit;
        drag.currentX = coords.x;
        drag.currentY = coords.y;

        if (hit.zone === 'tableau') {
            drag.cards = tableau[hit.colIndex].slice(hit.cardIndex);
            const slotPos = getTableauPos(hit.colIndex, hit.cardIndex);
            drag.originPos = slotPos;
            drag.offsetX = coords.x - slotPos.x;
            drag.offsetY = coords.y - slotPos.y;
        } else if (hit.zone === 'waste') {
            drag.cards = [hit.card];
            const slotPos = getWastePos();
            drag.originPos = slotPos;
            drag.offsetX = coords.x - slotPos.x;
            drag.offsetY = coords.y - slotPos.y;
        } else if (hit.zone === 'foundation') {
            drag.cards = [hit.card];
            const slotPos = getFoundationPos(hit.colIndex);
            drag.originPos = slotPos;
            drag.offsetX = coords.x - slotPos.x;
            drag.offsetY = coords.y - slotPos.y;
        }
    }

    function handlePointerMove(e) {
        if (!drag.pending && !drag.active) return;
        const coords = getCanvasCoords(e);
        drag.currentX = coords.x;
        drag.currentY = coords.y;

        // 移動距離がしきい値を超えたらドラッグ開始
        if (drag.pending) {
            const moveDist = Math.hypot(coords.x - pointerDownPos.x, coords.y - pointerDownPos.y);
            if (moveDist > DRAG_THRESHOLD) {
                drag.active = true;
                drag.pending = false;
            }
        }

        if (drag.active) {
            draw();
        }
    }

    function handlePointerUp(e) {
        const coords = getCanvasCoords(e);

        // ドラッグ移動中だった場合
        if (drag.active) {
            const currentPos = {
                x: drag.currentX - drag.offsetX,
                y: drag.currentY - drag.offsetY
            };

            const dropTarget = getDropTarget(drag.currentX, drag.currentY);
            let validDrop = false;

            if (dropTarget && drag.cards.length > 0) {
                const firstCard = drag.cards[0];
                if (dropTarget.zone === 'foundation' && drag.cards.length === 1) {
                    validDrop = canMoveToFoundation(firstCard, dropTarget.colIndex);
                } else if (dropTarget.zone === 'tableau') {
                    validDrop = canMoveToTableau(firstCard, dropTarget.colIndex);
                }
            }

            const source = drag.source;
            const cards = drag.cards;
            const originPos = drag.originPos;

            drag.active = false;
            drag.pending = false;
            drag.cards = [];
            drag.source = null;

            if (validDrop && dropTarget) {
                executeAnimatedMove(source, dropTarget, cards, currentPos);
            } else {
                // 元の位置へスナップバックアニメーション
                isInteractionLocked = true;
                returningState = { active: true, source: source, count: cards.length };
                const returnSpacing = (source && source.zone === 'tableau')
                    ? (currentTableauOverlaps[source.colIndex] || getColumnOverlapY(tableau[source.colIndex]))
                    : layout.tableauCardOverlapY;
                createCardAnimation(cards, currentPos, originPos, 180, {
                    verticalSpacing: returnSpacing,
                    onComplete: () => {
                        returningState = { active: false, source: null, count: 0 };
                        isInteractionLocked = false;
                        draw();
                    }
                });
            }
            return;
        }

        // ドラッグせずにタップ/クリック完了した場合（ダブルタップ/クリック検出）
        if (drag.pending && drag.source) {
            const targetHit = drag.source;
            drag.pending = false;
            drag.cards = [];
            drag.source = null;

            const now = Date.now();
            const distFromLastTap = Math.hypot(coords.x - lastTapPos.x, coords.y - lastTapPos.y);
            const isSameTarget = lastTapTarget &&
                lastTapTarget.zone === targetHit.zone &&
                lastTapTarget.colIndex === targetHit.colIndex &&
                lastTapTarget.cardIndex === targetHit.cardIndex;

            if (isSameTarget && (now - lastTapTime) < DOUBLE_CLICK_THRESHOLD && distFromLastTap < 25) {
                // ダブルタップ/クリック成立 -> オートムーブ
                lastTapTime = 0;
                lastTapTarget = null;
                if (targetHit.card && targetHit.card.faceUp) {
                    tryAutoMoveCard(targetHit.card, targetHit);
                }
            } else {
                // 1回目のタップ/クリックを記録
                lastTapTime = now;
                lastTapTarget = targetHit;
                lastTapPos = { x: coords.x, y: coords.y };
            }
        } else {
            drag.pending = false;
            drag.active = false;
        }
    }

    // PCネイティブ double-click イベント
    function handleCanvasDblClick(e) {
        if (isGameWon || isInteractionLocked) return;
        const coords = getCanvasCoords(e);
        const hit = getHitElement(coords.x, coords.y);
        if (hit && hit.card && hit.card.faceUp) {
            drag.active = false;
            drag.pending = false;
            drag.cards = [];
            drag.source = null;
            tryAutoMoveCard(hit.card, hit);
        }
    }

    // イベントリスナーの登録
    canvas.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    canvas.addEventListener('dblclick', handleCanvasDblClick);

    canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) return;
        lastTouchTime = performance.now();
        handlePointerDown(e);
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
        if (drag.active || drag.pending) {
            e.preventDefault();
            handlePointerMove(e);
        }
    }, { passive: false });

    window.addEventListener('touchend', handlePointerUp);

    window.addEventListener('resize', () => {
        updateLayout();
        draw();
        fitVictoryTitle();
    });

    // コントロールボタン
    selectDraw1Btn.addEventListener('click', () => {
        setDrawMode(1);
        closeDrawSelectModal();
        startNewGame();
        //showToast('1枚ドローで開始しました');
    });

    selectDraw3Btn.addEventListener('click', () => {
        setDrawMode(3);
        closeDrawSelectModal();
        startNewGame();
        //showToast('3枚ドローで開始しました');
    });

    drawSelectCancelBtn.addEventListener('click', () => {
        closeDrawSelectModal();
    });

    if (helpBtn) helpBtn.addEventListener('click', openHelpModal);
    if (helpCloseBtn) helpCloseBtn.addEventListener('click', closeHelpModal);
    if (helpCloseFooterBtn) helpCloseFooterBtn.addEventListener('click', closeHelpModal);
    if (helpModal) {
        helpModal.addEventListener('click', (e) => {
            if (e.target === helpModal) closeHelpModal();
        });
    }

    if (soundToggleBtn) soundToggleBtn.addEventListener('click', toggleMute);
    undoBtn.addEventListener('click', undo);

    restartBtn.addEventListener('click', () => {
        startNewGame(initialDeckSeed);
        //showToast('リスタートしました');
    });

    autoCompleteBtn.addEventListener('click', triggerAutoComplete);

    newGameBtn.addEventListener('click', () => {
        openDrawSelectModal(true);
    });

    modalCloseBtn.addEventListener('click', () => {
        victoryModal.classList.add('hidden');
    });

    modalPlayDraw1Btn.addEventListener('click', () => {
        setDrawMode(1);
        startNewGame();
        //showToast('1枚ドローで新しいゲームを開始しました');
    });

    modalPlayDraw3Btn.addEventListener('click', () => {
        setDrawMode(3);
        startNewGame();
        //showToast('3枚ドローで新しいゲームを開始しました');
    });

    // --- ファビコンの動的生成 & セット ---
    function setDynamicFavicon() {
        const size = 64;
        const favCanvas = document.createElement('canvas');
        favCanvas.width = size;
        favCanvas.height = size;
        const fCtx = favCanvas.getContext('2d');

        // ゴールドの円形グラデーション背景（ヘッダーロゴと同じ配色）
        const grad = fCtx.createLinearGradient(0, size, size, 0);
        grad.addColorStop(0, '#d97706'); // amber-600
        grad.addColorStop(1, '#fde047'); // yellow-300

        fCtx.beginPath();
        fCtx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
        fCtx.fillStyle = grad;
        fCtx.fill();

        // 中央のスペードマーク
        fCtx.fillStyle = '#111827'; // gray-900
        fCtx.font = `bold ${Math.round(size * 0.62)}px ${fontType}`;
        fCtx.textAlign = 'center';
        fCtx.textBaseline = 'middle';
        fCtx.fillText('♠', size / 2, size / 2 + 2);

        let link = document.querySelector("link[rel~='icon']");
        if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
        }
        link.type = 'image/png';
        link.href = favCanvas.toDataURL('image/png');
    }

    // 初期起動
    window.onload = function () {
        infoMsg();
        console.info();
        setDynamicFavicon();
        updateLayout();
        draw();
        openDrawSelectModal(false);
    };

})();