

/* =========================
   25 個選項
========================= */

const destinations = [
    "選項一",
    "選項二",
    "選項三",
    "選項四",
    "選項五",
    "選項六",
    "選項七",
    "選項八",
    "選項九",
    "選項十",
    "選項十一",
    "選項十二",
    "選項十三",
    "選項十四",
    "選項十五",
    "選項十六",
    "選項十七",
    "選項十八",
    "選項十九",
    "選項二十",
    "選項二十一",
    "選項二十二",
    "選項二十三",
    "選項二十四",
    "選項二十五"
];

let customMode = false;

window.PickMeIntroTool = {
    configure(config) {
        customMode = true;
        this.refresh(config);
        return true;
    },
    refresh(config) {
        const group = config.groups[0];
        const values = (group?.options || [])
            .filter((option) => !config.noReplacement || !group.used.includes(option.id))
            .map((option) => option.value);
        destinations.splice(0, destinations.length, ...values);
    }
};

let isDrawing = false;

/* =========================
   教學狀態控制
========================= */

let tutorialActive = false;
let tutorialStep = 0;
let tutorialResultClosed = false;
let tutorialFirstDrawCompleted = false;

const colors = [
    '#F4A9C2',
    '#F7C5A5',
    '#F5D98E',
    '#B9DDB8',
    '#9ED9D0',
    '#A9C9E8',
    '#C9A9E8'
];

const faces = [
    'ᵔᴥᵔ',
    '˶ᵔ ᵕ ᵔ˶'
];

/* =========================
   更新教學進度
========================= */

function updateTutorialProgress(step) {

    const dots = document.querySelectorAll('.tutorial-dot');

    let activeIndex = 0;

    if (step === 0) {
        activeIndex = 0;
    } else if (step === 1) {
        activeIndex = 1;
    } else if (step === 2) {
        activeIndex = 2;
    } else {
        activeIndex = 3;
    }

    dots.forEach((dot, index) => {
        dot.classList.toggle('active', index === activeIndex);
    });
}

/* =========================
   顯示教學內容
========================= */

function showTutorial(step) {

    const overlay = document.getElementById('tutorialOverlay');
    const stepText = document.getElementById('tutorialStep');
    const title = document.getElementById('tutorialTitle');
    const text = document.getElementById('tutorialText');
    const button = document.getElementById('tutorialButton');
    const crank = document.getElementById('crank');
    if (step === 3 && !tutorialFirstDrawCompleted) return;
    if (step === 4 && !tutorialResultClosed) return;

    tutorialStep = step;

    overlay.classList.add('show');

    updateTutorialProgress(step);

    crank.classList.remove('tutorial-highlight');

    if (step === 0) {

        stepText.innerText = '新手教學';
        title.innerText = '歡迎來到 PickMe扭蛋機！';

        text.innerText =
            '喜歡轉扭蛋嗎？快來轉一個吧！';

        button.innerText = '開始教學';
        button.style.display = 'inline-block';

    } else if (step === 1) {

        stepText.innerText = 'STEP 1 / 4';
        title.innerText = '認識轉軸操作';

        text.innerText =
            '機臺下方的圓形轉軸就是啟動按鈕。可以點擊轉軸，或按住轉軸拖動，就能啟動扭蛋機。';

        button.innerText = '我知道了';
        button.style.display = 'inline-block';

    } else if (step === 2) {

        stepText.innerText = 'STEP 2 / 4';
        title.innerText = '換你親自操作！';

        text.innerText =
            '請點擊或拖動下方發出粉色光芒的轉軸，親自轉出你的第一顆扭蛋！';

        button.style.display = 'none';
        crank.classList.add('tutorial-highlight');

    } else if (step === 3) {

        stepText.innerText = 'STEP 3 / 4';
        title.innerText = '查看你的扭蛋結果';

        text.innerText =
            '恭喜你完成第一次扭蛋！請點擊畫面任意處，即可完成教學。';

        button.style.display = 'none';

    } else if (step === 4) {

        stepText.innerText = 'STEP 4 / 4';
        title.innerText = '教學完成！';

        text.innerText =
            '你已經學會扭蛋機的操作方式，現在可以自由重複扭蛋！';

        button.innerText = '開始自由遊玩';
        button.style.display = 'inline-block';
    }
}

/* =========================
   教學按鈕
========================= */

function nextTutorial() {

    if (!tutorialActive) return;

    if (tutorialStep === 0) {
        showTutorial(1);
        return;
    }

    if (tutorialStep === 1) {
        showTutorial(2);
        return;
    }

    if (tutorialStep === 4) {
        finishTutorial();
        return;
    }
}

/* =========================
   完成教學
========================= */

function finishTutorial() {

    if (!tutorialActive) return;
    if (tutorialStep !== 4) return;
    if (!tutorialFirstDrawCompleted) return;
    if (!tutorialResultClosed) return;
    if (isDrawing) return;

    tutorialActive = false;

    document.getElementById('tutorialOverlay')
        .classList.remove('show');

    document.getElementById('crank')
        .classList.remove('tutorial-highlight');
}

/* =========================
   開始扭蛋
========================= */

function drawNumber() {

    if (isDrawing) return;

    // 教學期間只能在第三階段操作轉軸
    if (tutorialActive && tutorialStep !== 2) return;

    // 第一次教學扭蛋完成後，不允許再次扭蛋直到教學結束
    if (tutorialActive && tutorialFirstDrawCompleted) return;

    const customSelection = customMode
        ? window.PickMeIntroNotebook?.choose()?.[0] || null
        : null;
    if (customMode && !customSelection) {
        document.getElementById('cardNumber').innerText = '請先開啟自訂筆記本設定可抽取項目。';
        return;
    }

    isDrawing = true;

    const machine = document.getElementById('machine');
    const crank = document.getElementById('crank');
    const eggContainer = document.getElementById('eggContainer');
    const eggShell = document.getElementById('eggShell');
    const luckyCard = document.getElementById('luckyCard');
    const resultOverlay = document.getElementById('resultOverlay');

    // 轉軸動畫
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

        const chosenDestination = customSelection?.value ||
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
                    window.PickMeWallet.awardToolCompletion('gift-gachagacha');
                    if (customMode) window.PickMeIntroNotebook?.record(chosenDestination);

                    // 第一次扭蛋動畫完整結束，結果卡片顯示後才進入下一階段
                    if (tutorialActive && tutorialStep === 2) {

                        tutorialFirstDrawCompleted = true;

                        showTutorial(3);
                    }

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

    // 教學期間只允許第三階段操作
    if (tutorialActive && tutorialStep !== 2) return;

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
   點擊畫面，收起結果卡片
========================= */

function closeModal() {

    const luckyCard = document.getElementById('luckyCard');
    const resultOverlay = document.getElementById('resultOverlay');

    if (!luckyCard.classList.contains('show')) return;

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

    // 允許下一次扭蛋
    isDrawing = false;

    // 只有第一次教學扭蛋的結果卡片被收起後，才進入完成階段
    if (tutorialActive && tutorialStep === 3) {

        tutorialResultClosed = true;

        showTutorial(4);
    }
}

document.getElementById('resultOverlay').addEventListener('click', closeModal);
