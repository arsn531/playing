const games = [
    {name: '一粒万倍 v1', link: 'Gain10K_v1', description: '和風インクリメンタルゲーム'},
    {name: '一粒万倍 v2', link: 'Gain10K_v1', description: '和風インクリメンタルゲーム'},
    {name: '黄金の稲穂', link: 'GoldRice', description: '時間制限付き 稲刈りインクリメンタルゲーム'},
    {name: 'NEON PINBALL', link: 'NeonPinBall', description: 'パチンコ型 クリッカー＆放置ゲーム'},
    {name: 'Klondike Solitaire', link: 'KlondikeSolitaire', description: 'クロンダイク・ソリティアゲーム'},
    {name: '深淵の剣と魔導書', link: 'AbyssalClicker', description: 'ダークファンタジー風 リアルタイム・ハクスラ×クリッカーゲーム'},
];

const playgames = document.getElementById('playgames');

function createEls() {
    for (g of games) {
        const panel = document.createElement('a');
        panel.className = 'panel';
        panel.href = `./${g.link}/index.html`;
        panel.target = '_blank';

        const title = document.createElement('span');
        title.innerText = g.name;
        title.className = 'title';

        const description = document.createElement('span');
        description.innerText = g.description;
        description.className = 'description';

        panel.append(
            title,
            description
        );
        playgames.append(panel);
    }
}

function init() {
    createEls();
}

window.addEventListener('load', init);