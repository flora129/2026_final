

/* Default destination pool */
const defaultDestinations = [
    "臺北101",
    "國父紀念館",
    "中正紀念堂",
    "西門町",
    "大稻埕碼頭",
    "松山文創園區",
    "華山1914文創園區",
    "迪化街",
    "剝皮寮歷史街區",
    "榕錦時光生活園區",
    "赤峰街",
    "陽明山國家公園",
    "擎天崗草原",
    "象山步道",
    "大安森林公園",
    "北投地熱谷",
    "貓空",
    "國立故宮博物院",
    "臺北市立美術館",
    "臺北植物園",
    "國家兩廳院",
    "臺北市立動物園",
    "兒童新樂園",
    "士林夜市",
    "寧夏夜市"
];
const travelLocation = window.PickMeTravelLocation.getPreference();
const localDestinations = travelLocation
    ? window.PickMeTravelLocation.getAttractions(travelLocation.city)
        .map(place => place.name)
        .filter(Boolean)
    : [];
const destinations = localDestinations.length
    ? localDestinations.slice(0, defaultDestinations.length)
    : defaultDestinations;

window.PickMePageData = window.PickMePageData || {};
window.PickMePageData.destinations = destinations;

let isDrawing = false;

const colors = [
    '#F4A9C2',
    '#F7C5A5',
    '#F5D98E',
    '#B9DDB8',
    '#9ED9D0',
    '#A9C9E8',
    '#C9A9E8'
];
window.PickMePageData = window.PickMePageData || {};
window.PickMePageData.colors = colors;

const faces = [
    'ᵔᴥᵔ',
    '˶ᵔ ᵕ ᵔ˶'
];

/* =========================
   開始扭蛋
========================= */

function drawNumber() {

    if (isDrawing) return;

    isDrawing = true;

    const machine = document.getElementById('machine');
    const crank = document.getElementById('crank');
    const eggContainer = document.getElementById('eggContainer');
    const eggShell = document.getElementById('eggShell');
    const luckyCard = document.getElementById('luckyCard');
    const resultOverlay = document.getElementById('resultOverlay');

    // 轉軸保持顯示
    crank.classList.remove('rotate');
    void crank.offsetWidth;
    crank.classList.add('rotate');

    machine.className = 'gachapon-machine shake-machine';

    // 清除上一輪結果
    luckyCard.classList.remove('show');
    resultOverlay.classList.remove('show');

    eggShell.className = 'egg-shell';
    eggContainer.className = 'gacha-drop-container';

    // 2.2 秒後停止震動並讓扭蛋滾出
    setTimeout(() => {

        machine.classList.remove('shake-machine');

        const chosenDestination =
            destinations[
                Math.floor(Math.random() * destinations.length)
            ];

        const chosenFace = faces[Math.floor(Math.random() * faces.length)];
        const chosenColor = colors[Math.floor(Math.random() * colors.length)];

        document.getElementById('cardNumber').innerText =
            chosenDestination;

        window.PickMeGachaArt.drawBall(
            eggShell.getContext('2d'),
            eggShell.width / 2,
            eggShell.height / 2,
            eggShell.width * .42,
            chosenColor,
            chosenFace,
            0
        );

        eggShell.className = 'egg-shell';

        eggContainer.className =
            'gacha-drop-container roll-out-anim';

        eggContainer.addEventListener('animationend', function handleRollOut(event) {

            if (event.animationName !== 'rollOut') return;

            eggContainer.removeEventListener('animationend', handleRollOut);

            eggShell.classList.add('wiggle');

            setTimeout(() => {

                eggShell.classList.remove('wiggle');

                eggShell.classList.add('open');

                setTimeout(() => {

                    luckyCard.classList.add('show');

                    resultOverlay.classList.add('show');

                }, 300);

            }, 1000);

        });

    }, 2200);
}

/* =========================
   轉軸互動功能
   點擊、拖動皆可啟動
========================= */

const crank = document.getElementById('crank');

let crankStartX = 0;
let crankStartY = 0;
let crankMoved = false;
let suppressCrankClick = false;

crank.addEventListener('pointerdown', (e) => {

    if (isDrawing) return;

    crankStartX = e.clientX;
    crankStartY = e.clientY;
    crankMoved = false;

    crank.classList.add('pressed');

    crank.setPointerCapture(e.pointerId);
});

crank.addEventListener('pointermove', (e) => {

    if (!crank.hasPointerCapture(e.pointerId)) return;

    if (
        Math.abs(e.clientX - crankStartX) > 8 ||
        Math.abs(e.clientY - crankStartY) > 8
    ) {
        crankMoved = true;
    }
});

crank.addEventListener('pointerup', () => {

    crank.classList.remove('pressed');

    if (crankMoved) {

        suppressCrankClick = true;

        drawNumber();

        setTimeout(() => {
            suppressCrankClick = false;
        }, 0);
    }

    crankMoved = false;
});

crank.addEventListener('pointercancel', () => {

    crank.classList.remove('pressed');
    crankMoved = false;
});

crank.addEventListener('click', () => {

    if (suppressCrankClick) {
        suppressCrankClick = false;
        return;
    }

    drawNumber();
});

/* 支援鍵盤 Enter 和空白鍵 */
crank.addEventListener('keydown', (e) => {

    if (e.key === 'Enter' || e.key === ' ') {

        e.preventDefault();

        if (!e.repeat) {
            drawNumber();
        }
    }
});

/* =========================
   點擊畫面，收起挑戰卡片
========================= */

function closeModal() {

    const luckyCard = document.getElementById('luckyCard');
    const resultOverlay = document.getElementById('resultOverlay');

    // 隱藏結果卡片
    luckyCard.classList.remove('show');

    // 關閉點擊層
    resultOverlay.classList.remove('show');

    // 關閉扭蛋
    document.getElementById('eggShell').className =
        'egg-shell';

    document.getElementById('eggContainer').className =
        'gacha-drop-container';

    // 機臺恢復原狀
    document.getElementById('machine').className =
        'gachapon-machine';

    // 恢復轉軸
    document.getElementById('crank')
        .classList.remove('rotate', 'pressed');

    // 允許下一次抽取
    isDrawing = false;
}

document.getElementById('resultOverlay').addEventListener('click', closeModal);
