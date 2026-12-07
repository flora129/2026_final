
window.addEventListener("DOMContentLoaded", () => {

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    const resultBox = document.getElementById("result");
    const joystick = document.getElementById("joystick");
    const stick = document.getElementById("stick");

    // =====================================
    // 一、隱藏的娃娃屬性
    // =====================================

    const species = [
        "狗", "貓", "兔子", "人", "狐狸",
        "鳥", "蛇", "羊", "馬", "獅子"
    ];
window.PickMePageData = window.PickMePageData || {};
window.PickMePageData.species = species;

    const colors = [
        "紅色", "橙色", "黃色", "綠色", "藍色",
        "紫色", "棕色", "黑色", "白色", "灰色"
    ];
window.PickMePageData = window.PickMePageData || {};
window.PickMePageData.colors = colors;

    const accessories = [
        "翅膀", "角", "獠牙", "利爪", "鱗片",
        "觸手", "星形瞳孔", "魔力", "尾巴", "星雲皮毛"
    ];
window.PickMePageData = window.PickMePageData || {};
window.PickMePageData.accessories = accessories;

    const TOY_COUNT = 45;

    const PLAY_AREA = {
        minX: 90,
        maxX: 385,
        minY: 245,
        maxY: 500
    };

    // =====================================
    // 二、遊戲狀態
    // =====================================

    const STATE_IDLE = "IDLE";
    const STATE_DROPPING = "DROPPING";
    const STATE_GRABBING = "GRABBING";
    const STATE_RISING = "RISING";
    const STATE_RETURNING = "RETURNING";
    const STATE_DELIVERING = "DELIVERING";

    let gameState = STATE_IDLE;

    let score = 0;
    let toys = [];
    let heldToy = null;
    let keys = {};

    let combinationDeck = [];
    let combinationIndex = 0;

    let joystickX = 0;
    let joystickY = 0;
    let joystickActive = false;

    const claw = {
        x: 220,
        y: 220,
        dropOffset: 0,
        maxDrop: 110,
        speedX: 4,
        speedY: 3,
        heldToy: null
    };

    // =====================================
    // 三、娃娃外觀
    // 外觀與隱藏屬性完全獨立
    // =====================================

    const characterStyles = [

        // 天使
        {
            type: "angel",
            body: "#fff4d9",
            shade: "#f5c9d8",
            wing: "#ffffff",
            accent: "#f3c66b",
            cheek: "#f3a6b7"
        },

        {
            type: "angel",
            body: "#e8e5ff",
            shade: "#c9c2f0",
            wing: "#fffaff",
            accent: "#b39be8",
            cheek: "#e9a8c5"
        },

        {
            type: "angel",
            body: "#dff5ef",
            shade: "#a9d9cf",
            wing: "#f8fffd",
            accent: "#e9bd68",
            cheek: "#e9a8b7"
        },

        {
            type: "angel",
            body: "#f7e4ee",
            shade: "#e8bfd5",
            wing: "#fff8fc",
            accent: "#a8d1d9",
            cheek: "#ed9db7"
        },

        // 小惡魔
        {
            type: "devil",
            body: "#ffc4ce",
            shade: "#ed829b",
            wing: "#c85b79",
            accent: "#9c405f",
            cheek: "#e87991"
        },

        {
            type: "devil",
            body: "#d9c4f4",
            shade: "#a78bd3",
            wing: "#aa8bcf",
            accent: "#7656a8",
            cheek: "#d98da9"
        },

        {
            type: "devil",
            body: "#f6d0b5",
            shade: "#e9a17e",
            wing: "#d77f75",
            accent: "#a95058",
            cheek: "#e88e8e"
        },

        {
            type: "devil",
            body: "#c9d9f5",
            shade: "#91a9d7",
            wing: "#8398c9",
            accent: "#596fa8",
            cheek: "#d98eaa"
        }
    ];
window.PickMePageData = window.PickMePageData || {};
window.PickMePageData.characterStyles = characterStyles;

    // =====================================
    // 四、隨機打亂陣列
    // =====================================

    function shuffle(array) {

        const arr = [...array];

        for (let i = arr.length - 1; i > 0; i--) {

            const j = Math.floor(Math.random() * (i + 1));

            [arr[i], arr[j]] = [arr[j], arr[i]];
        }

        return arr;
    }

    // =====================================
    // 五、娃娃類別
    // =====================================

    class Toy {

        constructor(x, y, combination) {

            this.x = x;
            this.y = y;

            this.radius = 13;

            // 真正的隱藏組合
            this.combination = combination;

            // 外觀款式獨立隨機
            // 不讀取物種、顏色、配件
            this.visualStyle =
                characterStyles[
                    Math.floor(Math.random() * characterStyles.length)
                ];

            this.visualFlip = Math.random() < 0.5 ? -1 : 1;
        }

        draw() {

            const s = this.visualStyle;

            ctx.save();

            ctx.translate(this.x, this.y);
            ctx.scale(this.visualFlip, 1);

            // 地面陰影
            ctx.fillStyle = "rgba(91, 65, 92, 0.16)";

            ctx.beginPath();
            ctx.ellipse(0, 13, 13, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // =================================
            // 翅膀
            // =================================

            ctx.fillStyle = s.wing;
            ctx.strokeStyle = s.shade;
            ctx.lineWidth = 1.2;

            // 左翅膀
            ctx.beginPath();

            ctx.moveTo(-7, 0);
            ctx.quadraticCurveTo(-19, -12, -17, -3);
            ctx.quadraticCurveTo(-17, 3, -9, 7);
            ctx.quadraticCurveTo(-15, 10, -11, 11);
            ctx.quadraticCurveTo(-7, 10, -6, 6);

            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 右翅膀
            ctx.beginPath();

            ctx.moveTo(7, 0);
            ctx.quadraticCurveTo(19, -12, 17, -3);
            ctx.quadraticCurveTo(17, 3, 9, 7);
            ctx.quadraticCurveTo(15, 10, 11, 11);
            ctx.quadraticCurveTo(7, 10, 6, 6);

            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // =================================
            // 小惡魔尾巴
            // =================================

            if (s.type === "devil") {

                ctx.strokeStyle = s.accent;
                ctx.lineWidth = 2.5;
                ctx.lineCap = "round";

                ctx.beginPath();
                ctx.moveTo(8, 8);
                ctx.quadraticCurveTo(18, 13, 15, 5);
                ctx.stroke();

                ctx.fillStyle = s.accent;

                ctx.beginPath();
                ctx.moveTo(14, 5);
                ctx.lineTo(19, 2);
                ctx.lineTo(18, 8);
                ctx.closePath();
                ctx.fill();
            }

            // =================================
            // 身體
            // =================================

            ctx.fillStyle = s.body;
            ctx.strokeStyle = s.shade;
            ctx.lineWidth = 1.5;

            ctx.beginPath();

            ctx.moveTo(-10, -4);
            ctx.quadraticCurveTo(-13, -15, -5, -15);
            ctx.quadraticCurveTo(0, -19, 5, -15);
            ctx.quadraticCurveTo(13, -15, 10, -4);
            ctx.quadraticCurveTo(15, 3, 9, 10);
            ctx.quadraticCurveTo(5, 15, 0, 14);
            ctx.quadraticCurveTo(-8, 15, -11, 8);
            ctx.quadraticCurveTo(-15, 1, -10, -4);

            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // =================================
            // 頭頂特徵
            // 天使：光環
            // 惡魔：雙角
            // =================================

            if (s.type === "angel") {

                ctx.strokeStyle = s.accent;
                ctx.lineWidth = 2;

                ctx.beginPath();
                ctx.ellipse(0, -18, 6, 2.3, -0.08, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = "rgba(255,255,255,.65)";

                ctx.beginPath();
                ctx.arc(-2, -18, 1, 0, Math.PI * 2);
                ctx.fill();

            } else {

                ctx.fillStyle = s.accent;
                ctx.strokeStyle = s.shade;
                ctx.lineWidth = 1;

                ctx.beginPath();

                ctx.moveTo(-7, -12);
                ctx.quadraticCurveTo(-12, -23, -3, -17);
                ctx.closePath();

                ctx.moveTo(7, -12);
                ctx.quadraticCurveTo(12, -23, 3, -17);
                ctx.closePath();

                ctx.fill();
                ctx.stroke();
            }

            // =================================
            // 臉部
            // =================================

            ctx.fillStyle = "#59475f";

            ctx.beginPath();

            ctx.arc(-4, -3, 1.35, 0, Math.PI * 2);
            ctx.arc(4, -3, 1.35, 0, Math.PI * 2);

            ctx.fill();

            // 腮紅
            ctx.fillStyle = s.cheek;
            ctx.globalAlpha = 0.75;

            ctx.beginPath();

            ctx.ellipse(-7, 1, 2.1, 1.2, 0, 0, Math.PI * 2);
            ctx.ellipse(7, 1, 2.1, 1.2, 0, 0, Math.PI * 2);

            ctx.fill();

            ctx.globalAlpha = 1;

            // 嘴巴
            ctx.strokeStyle = "#567176";
            ctx.lineWidth = 1;

            ctx.beginPath();
            ctx.arc(0, 0, 2, 0.2, Math.PI - 0.2);
            ctx.stroke();

            // 所有娃娃共通的星星裝飾
            ctx.fillStyle = s.accent;
            ctx.font = "bold 7px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("✦", 0, 8);

            ctx.restore();
        }
    }

    // =====================================
    // 六、建立 1,000 種不重複組合
    // =====================================

    function createCombinationDeck() {

        const allCombinations = [];

        for (const sp of species) {

            for (const color of colors) {

                for (const accessory of accessories) {

                    allCombinations.push({
                        species: sp,
                        color: color,
                        accessory: accessory
                    });
                }
            }
        }

        combinationDeck = shuffle(allCombinations);

        combinationIndex = 0;
    }

    function getNextCombination() {

        if (combinationIndex >= combinationDeck.length) {
            return null;
        }

        return combinationDeck[combinationIndex++];
    }

    // =====================================
    // 七、隨機娃娃位置
    // =====================================

    function generateToyPositions(count, existing = []) {

        const positions = [];

        let minDistance = 27;
        let attempts = 0;

        while (positions.length < count && attempts < 30000) {

            attempts++;

            const candidate = {

                x: PLAY_AREA.minX +
                    Math.random() * (PLAY_AREA.maxX - PLAY_AREA.minX),

                y: PLAY_AREA.minY +
                    Math.random() * (PLAY_AREA.maxY - PLAY_AREA.minY)
            };

            const occupied = [...existing, ...positions];

            if (
                occupied.every(point =>
                    Math.hypot(
                        point.x - candidate.x,
                        point.y - candidate.y
                    ) >= minDistance
                )
            ) {

                positions.push(candidate);
            }

            if (attempts % 5000 === 0) {

                minDistance = Math.max(22, minDistance - 1);
            }
        }

        return positions;
    }

    function createToyAt(position, combination) {

        return new Toy(
            position.x,
            position.y,
            combination
        );
    }

    function createToys() {

        toys = [];

        createCombinationDeck();

        const reachableAngle = Math.random() * Math.PI * 2;
        const reachableRadius = Math.random() * 18;
        const reachablePosition = {
            x: 220 + Math.cos(reachableAngle) * reachableRadius,
            y: 330 + Math.sin(reachableAngle) * reachableRadius
        };
        const positions = [
            reachablePosition,
            ...generateToyPositions(TOY_COUNT - 1, [reachablePosition])
        ];

        for (const position of positions) {

            toys.push(
                createToyAt(position, getNextCombination())
            );
        }
    }

    // 抓走一隻後補回一隻
    function refillOneToy() {

        if (toys.length >= TOY_COUNT) return;

        if (combinationIndex >= combinationDeck.length) return;

        const [position] = generateToyPositions(1, toys);

        if (!position) return;

        const combination = getNextCombination();

        if (combination) {

            toys.push(
                createToyAt(position, combination)
            );
        }
    }

    // =====================================
    // 八、尋找夾爪附近的娃娃
    // =====================================

    function findNearestToy() {

        let nearest = null;
        let minDistance = Infinity;

        const targetX = claw.x;
        const targetY = claw.y + claw.dropOffset;

        for (const toy of toys) {

            const distance = Math.hypot(
                targetX - toy.x,
                targetY - toy.y
            );

            if (distance < minDistance) {

                minDistance = distance;
                nearest = toy;
            }
        }

        return nearest && minDistance <= 45
            ? nearest
            : null;
    }

    // =====================================
    // 九、開始抓取
    // =====================================

    function startGrab() {

        if (gameState !== STATE_IDLE) return;

        if (toys.length === 0) {

            resultBox.textContent =
                "本輪 1,000 種組合已全部使用！請重新開始。";

            return;
        }

        gameState = STATE_DROPPING;

        resultBox.textContent = "夾爪正在下降……";
    }

    // =====================================
    // 十、搖桿控制
    // =====================================

    function updateJoystick(event) {

        const rect = joystick.getBoundingClientRect();

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        let dx = event.clientX - centerX;
        let dy = event.clientY - centerY;

        const maxDistance = 34;

        const distance = Math.hypot(dx, dy);

        if (distance > maxDistance) {

            dx = dx / distance * maxDistance;
            dy = dy / distance * maxDistance;
        }

        joystickX = dx / maxDistance;
        joystickY = dy / maxDistance;

        stick.style.left = `calc(50% + ${dx}px)`;
        stick.style.top = `calc(50% + ${dy}px)`;
    }

    function resetJoystick() {

        joystickX = 0;
        joystickY = 0;
        joystickActive = false;

        stick.style.left = "50%";
        stick.style.top = "50%";
    }

    joystick.addEventListener("pointerdown", event => {

        joystickActive = true;

        joystick.setPointerCapture(event.pointerId);

        updateJoystick(event);
    });

    joystick.addEventListener("pointermove", event => {

        if (joystickActive) {
            updateJoystick(event);
        }
    });

    joystick.addEventListener("pointerup", resetJoystick);
    joystick.addEventListener("pointercancel", resetJoystick);
    joystick.addEventListener("lostpointercapture", resetJoystick);

    // =====================================
    // 十一、鍵盤控制
    // =====================================

    window.addEventListener("keydown", event => {
        if (
            event.target instanceof Element &&
            event.target.closest(".topic-notebook-overlay")
        ) {
            return;
        }

        keys[event.code] = true;

        if (event.code === "Space") {

            event.preventDefault();

            if (!event.repeat) {
                startGrab();
            }
        }
    });

    window.addEventListener("keyup", event => {
        keys[event.code] = false;
    });

    // =====================================
    // 十二、移動夾爪
    // =====================================

    function moveClaw() {

        if (gameState !== STATE_IDLE) return;

        let dx = joystickX;
        let dy = joystickY;

        if (keys["ArrowLeft"]) dx -= 1;
        if (keys["ArrowRight"]) dx += 1;
        if (keys["ArrowUp"]) dy -= 1;
        if (keys["ArrowDown"]) dy += 1;

        const length = Math.hypot(dx, dy);

        if (length > 1) {

            dx /= length;
            dy /= length;
        }

        claw.x += dx * claw.speedX;
        claw.y += dy * claw.speedY;

        claw.x = Math.max(85, Math.min(380, claw.x));
        claw.y = Math.max(190, Math.min(350, claw.y));
    }

    // =====================================
    // 十三、遊戲更新
    // =====================================

    function update() {

        moveClaw();

        switch (gameState) {

            case STATE_IDLE:
                break;

            // 夾爪下降
            case STATE_DROPPING:

                claw.dropOffset += 5;

                if (claw.dropOffset >= claw.maxDrop) {

                    claw.dropOffset = claw.maxDrop;

                    gameState = STATE_GRABBING;
                }

                break;

            // 嘗試抓取
            case STATE_GRABBING:

                heldToy = findNearestToy();

                claw.heldToy = heldToy;

                if (heldToy) {

                    heldToy.x = claw.x;
                    heldToy.y = claw.y + claw.dropOffset + 20;
                }

                gameState = STATE_RISING;

                break;

            // 夾爪上升
            case STATE_RISING:

                claw.dropOffset -= 5;

                if (heldToy) {

                    heldToy.x = claw.x;
                    heldToy.y = claw.y + claw.dropOffset + 20;
                }

                if (claw.dropOffset <= 0) {

                    claw.dropOffset = 0;

                    gameState = STATE_RETURNING;

                    resultBox.textContent = heldToy
                        ? "抓到了！正在送往出貨口……"
                        : "沒有抓到娃娃，請再試一次！";
                }

                break;

            // 移動至出貨口
            case STATE_RETURNING: {

                claw.x = Math.max(45, claw.x - 4);

                if (claw.y < 390) {

                    claw.y = Math.min(390, claw.y + 3);

                } else if (claw.y > 390) {

                    claw.y = Math.max(390, claw.y - 3);
                }

                if (heldToy) {

                    heldToy.x = claw.x;
                    heldToy.y = claw.y + 22;
                }

                if (claw.x === 45 && claw.y === 390) {

                    if (heldToy) {

                        gameState = STATE_DELIVERING;

                        resultBox.textContent =
                            "娃娃正在掉進出貨口！";

                    } else {

                        gameState = STATE_IDLE;

                        claw.y = 220;

                        resultBox.textContent =
                            "沒有抓到娃娃，請再試一次！";
                        window.PickMeWallet.awardToolCompletion("draw-claw");
                    }
                }

                break;
            }

            // =================================
            // 十四、成功出貨後揭曉答案
            // =================================

            case STATE_DELIVERING: {

                if (heldToy) {

                    heldToy.x = 45;
                    heldToy.y += 7;

                    if (heldToy.y >= 490) {

                        const selectedCombination =
                            heldToy.combination;

                        toys = toys.filter(
                            toy => toy !== heldToy
                        );

                        heldToy = null;
                        claw.heldToy = null;

                        score++;

                        refillOneToy();

                        // 只有成功抓取後才揭曉隱藏屬性
                        let result =
                            `${selectedCombination.species}+${selectedCombination.color}+${selectedCombination.accessory}`;

                        if (
                            combinationIndex >= combinationDeck.length &&
                            toys.length === 0
                        ) {

                            result +=
                                "\n\n本輪 1,000 種組合已全部使用！";
                        }

                        resultBox.textContent = result;
                        window.PickMeWallet.awardToolCompletion("draw-claw");

                        claw.x = 220;
                        claw.y = 220;
                        claw.dropOffset = 0;

                        gameState = STATE_IDLE;
                    }
                }

                break;
            }
        }
    }

    // =====================================
    // 十五、繪製背景
    // =====================================

    function drawBackground() {

        ctx.fillStyle = "#fff0f3";

        ctx.fillRect(0, 0, 400, 520);

        // 上方橫線
        ctx.strokeStyle = "#ff6b8b";
        ctx.lineWidth = 5;

        ctx.beginPath();

        ctx.moveTo(30, 60);
        ctx.lineTo(370, 60);

        ctx.stroke();

        // 出貨口
        ctx.fillStyle = "#e0a6b1";

        ctx.fillRect(15, 430, 65, 90);

        ctx.fillStyle = "#2d2d2d";

        ctx.fillRect(20, 440, 55, 80);

        ctx.fillStyle = "rgba(182, 243, 255, 0.6)";

        ctx.fillRect(80, 450, 6, 70);
    }

    // =====================================
    // 十六、繪製夾爪
    // =====================================

    function drawClaw() {

        const tipY = claw.y + claw.dropOffset;

        // 連接線
        ctx.strokeStyle = "#888";
        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.moveTo(claw.x, 60);
        ctx.lineTo(claw.x, tipY);

        ctx.stroke();

        // 夾爪中心
        ctx.fillStyle = "#ff4d6d";

        ctx.beginPath();

        ctx.arc(claw.x, tipY, 9, 0, Math.PI * 2);

        ctx.fill();

        ctx.strokeStyle = "#ff4d6d";
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";

        if (gameState === STATE_GRABBING || heldToy) {

            // 閉合
            ctx.beginPath();

            ctx.moveTo(claw.x - 13, tipY);
            ctx.lineTo(claw.x - 8, tipY + 20);

            ctx.moveTo(claw.x + 13, tipY);
            ctx.lineTo(claw.x + 8, tipY + 20);

            ctx.stroke();

        } else {

            // 張開
            ctx.beginPath();

            ctx.moveTo(claw.x, tipY);
            ctx.lineTo(claw.x - 13, tipY + 20);

            ctx.moveTo(claw.x, tipY);
            ctx.lineTo(claw.x + 13, tipY + 20);

            ctx.stroke();
        }
    }

    // =====================================
    // 十七、繪製整個畫面
    // =====================================

    function draw() {

        ctx.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        drawBackground();

        const sortedToys = [...toys].sort(
            (a, b) => a.y - b.y
        );

        // 繪製未被抓住的娃娃
        for (const toy of sortedToys) {

            if (toy !== heldToy) {
                toy.draw();
            }
        }

        // 繪製被抓住的娃娃
        if (heldToy) {
            heldToy.draw();
        }

        drawClaw();

        // 出貨數量
        ctx.fillStyle = "#ff4d6d";
        ctx.font = "bold 18px 'Microsoft JhengHei'";
        ctx.textAlign = "left";

    }

    // =====================================
    // 十八、遊戲主迴圈
    // =====================================

    function gameLoop() {

        update();

        draw();

        requestAnimationFrame(gameLoop);
    }

    // =====================================
    // 十九、按鈕事件
    // =====================================

    document.getElementById("btnDrop")
        .addEventListener("click", startGrab);

    document.getElementById("btnReset")
        .addEventListener("click", () => {

            score = 0;

            heldToy = null;

            claw.heldToy = null;

            claw.x = 220;
            claw.y = 220;
            claw.dropOffset = 0;

            gameState = STATE_IDLE;

            resultBox.textContent =
                "娃娃已重新排列，請下爪抓取！";

            resetJoystick();

            createToys();
        });

    // =====================================
    // 二十、啟動遊戲
    // =====================================

    createToys();

    gameLoop();

});
