const defaultDestinations = [
  "臺北101", "國父紀念館", "中正紀念堂", "西門町", "大稻埕碼頭",
  "松山文創園區", "華山1914文創園區", "迪化街", "剝皮寮歷史街區",
  "榕錦時光生活園區", "赤峰街", "陽明山國家公園", "擎天崗草原",
  "象山步道", "大安森林公園", "北投地熱谷", "貓空",
  "國立故宮博物院", "臺北市立美術館", "臺北植物園",
  "國家兩廳院", "臺北市立動物園", "兒童新樂園",
  "士林夜市", "寧夏夜市"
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

(function () {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#222";

  const balls = [
    [310,390,32,"#8a5bb5",-30,0],
    [498,300,58,"#8a4fb0",-35,0],
    [230,358,50,"#d9604f",-160,1],
    [352,318,48,"#4fb07a",180,2],
    [535,358,32,"#d9604f",200,1],
    [604,345,33,"#4a79c4",-20,0],
    [515,445,58,"#4fa86a",-65,3],
    [278,440,48,"#f0c63a",0,4],
    [355,466,50,"#f0b63a",-20,5],
    [582,395,48,"#f6c33c",165,6],
    [425,382,55,"#3f6fb8",0,7]
  ];

  function el(name, attrs, parent) {
    const element = document.createElementNS(NS, name);
    for (const key in attrs) element.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(element);
    return element;
  }

  function face(group, radius, type) {
    const y = radius * .42;
    const s = radius / 50;
    const ex = radius * .24;
    const faceGroup = el("g", {
      fill: "none",
      stroke: INK,
      "stroke-width": 2.4,
      "stroke-linecap": "round"
    }, group);

    if (type == 7) {
      el("path", {d:`M${-ex-8*s} ${y-4*s} l${7*s} ${3*s} l${-7*s} ${3*s}`}, faceGroup);
      el("path", {d:`M${ex+8*s} ${y-4*s} l${-7*s} ${3*s} l${7*s} ${3*s}`}, faceGroup);
      el("path", {d:`M-4 ${y+6*s} q4 -6 8 0 q-4 6 -8 0`}, faceGroup);
      return;
    }
    if (type == 2) {
      el("path", {d:`M${-ex-8} ${y-3} l8 4 l-8 4 M${ex+8} ${y-3} l-8 4 l8 4`}, faceGroup);
      el("path", {d:`M-5 ${y+9*s} q5 5 10 0`}, faceGroup);
      return;
    }
    if (type == 4) {
      el("path", {d:`M-22 ${y} h4 M-8 ${y} h4 M5 ${y} h4 M18 ${y} h4`}, faceGroup);
      el("path", {d:`M-6 ${y+8} q6 5 12 0`}, faceGroup);
      return;
    }
    el("circle", {cx:-ex, cy:y, r:2.2, fill:INK}, faceGroup);
    el("circle", {cx:ex, cy:y, r:2.2, fill:INK}, faceGroup);
    el("path", {d:`M-5 ${y+8*s} q5 6 10 0`}, faceGroup);
    if (type == 6) {
      el("path", {d:`M${-ex-5} ${y} q5 -5 10 0 M${ex-5} ${y} q5 -5 10 0`}, faceGroup);
    }
  }

  const host = document.getElementById("balls");
  balls.forEach((ball) => {
    const group = el("g", {class:"ball"}, host);
    const inner = el("g", {
      transform:`translate(${ball[0]} ${ball[1]}) rotate(${ball[4]})`
    }, group);
    el("circle", {r:ball[2], fill:ball[3]}, inner);
    el("path", {
      d:`M${-ball[2]} 0 A${ball[2]} ${ball[2]} 0 0 1 ${ball[2]} 0 Z`,
      fill:"#fff"
    }, inner);
    el("path", {
      d:`M${-ball[2]} 0 H${ball[2]}`,
      stroke:INK,
      "stroke-width":3.5,
      fill:"none"
    }, inner);
    if (ball[5] !== 3) {
      face(inner, ball[2], ball[5]);
    } else {
      el("path", {
        d:"M-18 18 q8 8 16 0",
        stroke:INK,
        "stroke-width":2.4,
        fill:"none"
      }, inner);
    }
    el("circle", {
      r:ball[2],
      fill:"none",
      stroke:INK,
      "stroke-width":4.5
    }, inner);
  });

  const svg = document.getElementById("m");
  const knob = document.getElementById("knob");
  const luckyCard = document.getElementById("luckyCard");
  const resultOverlay = document.getElementById("resultOverlay");
  const cardNumber = document.getElementById("cardNumber");
  const eggContainer = document.getElementById("eggContainer");
  const eggTop = document.getElementById("eggTop");
  const eggBottom = document.getElementById("eggBottom");
  let turns = 0;
  let isDrawing = false;

  function drawEgg() {
    const color = ["#ef7560", "#4fae82", "#f0c63a", "#4a79c4", "#8a5bb5"][turns % 5];
    const faceType = turns % 5;
    let face = `
      <circle cx="52" cy="84" r="3" fill="#222"/>
      <circle cx="88" cy="84" r="3" fill="#222"/>
      <path d="M58 102 Q70 112 82 102" fill="none" stroke="#222" stroke-width="3" stroke-linecap="round"/>
    `;

    if (faceType === 2) {
      face = `
        <path d="M44 80 l10 8 l-10 8 M96 80 l-10 8 l10 8" fill="none" stroke="#222" stroke-width="3" stroke-linecap="round"/>
        <path d="M65 102 q5 5 10 0" fill="none" stroke="#222" stroke-width="3" stroke-linecap="round"/>
      `;
    } else if (faceType === 4) {
      face = `
        <path d="M48 84 h8 M64 84 h8 M78 84 h8 M92 84 h8" fill="none" stroke="#222" stroke-width="3" stroke-linecap="round"/>
        <path d="M64 102 q6 5 12 0" fill="none" stroke="#222" stroke-width="3" stroke-linecap="round"/>
      `;
    }

    eggTop.innerHTML = `
      <g>
        <path d="M12 70 C12 38 38 12 70 12 C102 12 128 38 128 70 Z" fill="#fff" stroke="#222" stroke-width="7" stroke-linejoin="round"/>
        <path d="M12 70 H128" fill="none" stroke="#222" stroke-width="5"/>
      </g>
    `;

    eggBottom.innerHTML = `
      <g>
        <path d="M12 70 C12 102 38 128 70 128 C102 128 128 102 128 70 Z" fill="${color}" stroke="#222" stroke-width="7" stroke-linejoin="round"/>
        <path d="M12 70 H128" fill="none" stroke="#222" stroke-width="5"/>
        ${face}
      </g>
    `;
  }

  function drawNumber() {
    if (isDrawing) return;
    isDrawing = true;
    luckyCard.classList.remove("show");
    resultOverlay.classList.remove("show");
    eggTop.className = "egg-shell egg-top";
    eggBottom.className = "egg-shell egg-bottom";
    eggContainer.className = "gacha-drop-container";

    turns++;
    knob.style.transform = `rotate(${turns * 180}deg)`;
    svg.classList.remove("shake");
    void svg.getBoundingClientRect();
    svg.classList.add("shake");

    setTimeout(() => {
      svg.classList.remove("shake");
      cardNumber.textContent =
        destinations[Math.floor(Math.random() * destinations.length)];
      drawEgg();
      eggTop.className = "egg-shell egg-top";
      eggBottom.className = "egg-shell egg-bottom";
      eggContainer.className = "gacha-drop-container roll-out-anim";

      const onRollOut = (event) => {
        if (event.animationName !== "rollOut") return;
        eggContainer.removeEventListener("animationend", onRollOut);
        eggTop.classList.add("wiggle");
        eggBottom.classList.add("wiggle");

        setTimeout(() => {
          eggTop.classList.remove("wiggle");
          eggBottom.classList.remove("wiggle");
          eggContainer.classList.add("egg-container-open");

          setTimeout(() => {
            luckyCard.classList.add("show");
            resultOverlay.classList.add("show");
            window.PickMeWallet.awardToolCompletion("travel-gacha");
          }, 300);
        }, 1000);
      };
      eggContainer.addEventListener("animationend", onRollOut);
    }, 2200);
  }

  function closeResult() {
    luckyCard.classList.remove("show");
    resultOverlay.classList.remove("show");
    eggTop.className = "egg-shell egg-top";
    eggBottom.className = "egg-shell egg-bottom";
    eggContainer.className = "gacha-drop-container";
    isDrawing = false;
  }

  knob.style.transformOrigin = "518px 625px";
  knob.setAttribute("role", "button");
  knob.setAttribute("tabindex", "0");
  knob.setAttribute("aria-label", "旋轉扭蛋機");
  knob.addEventListener("click", drawNumber);
  knob.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      drawNumber();
    }
  });
  resultOverlay.addEventListener("click", closeResult);
})();
