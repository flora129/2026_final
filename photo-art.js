/* 拍貼機插圖（招牌、相機、三格拍貼相框）：隨機挑小夥伴放進相機和拍貼裡
   用法：PickooLBoothArt.mount(容器)；換一組小夥伴：PickooLBoothArt.shuffle(容器) */
(() => {
'use strict';
const TEMPLATE=`<h2 class="booth-title"><svg class="booth-title-frame" viewBox="0 0 300 112" aria-hidden="true"></svg><span>拍貼機</span></h2>

<div class="booth-art" aria-hidden="true">
<div class="strip strip-back"><div class="strip-cells"></div><span class="strip-foot">PickooL</span></div>
<div class="strip strip-front"><div class="strip-cells"></div><span class="strip-foot">♥ PickooL ♥</span></div>
<div class="cam">
<span class="cam-shutter"></span>
<div class="cam-body">
<div class="cam-screen"><div class="cam-photo"></div><span class="cam-rec">●REC</span></div>
<div class="cam-ctrl"><span class="cam-dpad"><i></i><i></i><i></i><i></i></span><span class="cam-btn"></span></div>
</div>
<svg class="cam-strap" viewBox="0 0 60 120"></svg>
</div>
<svg class="deco bow bow-1" viewBox="0 0 48 36"><use href="#boothBow"/></svg>
<svg class="deco bow bow-2" viewBox="0 0 48 36"><use href="#boothBow"/></svg>
<svg class="deco star star-1" viewBox="0 0 24 24"><use href="#boothStar"/></svg>
<svg class="deco star star-2" viewBox="0 0 24 24"><use href="#boothStar"/></svg>
<svg class="deco star star-3" viewBox="0 0 24 24"><use href="#boothStar"/></svg>
<svg class="deco flower flower-1" viewBox="0 0 32 32"><use href="#boothFlower"/></svg>
<svg class="deco flower flower-2" viewBox="0 0 32 32"><use href="#boothFlower"/></svg>
<span class="deco tape tape-1"></span>
<span class="deco tape tape-2"></span>
<svg class="booth-defs" width="0" height="0" style="position:absolute">
<defs>
<symbol id="boothBow" viewBox="0 0 48 36"><g fill="#ffd6dc" stroke="#e5484d" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M24 15C17 4 5 3 4 11s10 12 20 4z"/><path d="M24 15c7-11 19-12 20-4s-10 12-20 4z"/><path d="M22 17 14 33l5-2 3 4 3-16"/><path d="M26 17l8 16-5-2-3 4-3-16"/><circle cx="24" cy="15.5" r="4.2" fill="#e5484d"/></g></symbol>
<symbol id="boothStar" viewBox="0 0 24 24"><path d="M12 2.5l2.6 6 6.4.6-4.9 4.2 1.5 6.3L12 16.3 6.4 19.6l1.5-6.3L3 9.1l6.4-.6z" fill="#ffe08a" stroke="#e5484d" stroke-width="1.8" stroke-linejoin="round"/></symbol>
<symbol id="boothFlower" viewBox="0 0 32 32"><g stroke="#e5484d" stroke-width="2" fill="#ffc2cc"><circle cx="16" cy="8" r="6"/><circle cx="24" cy="14" r="6"/><circle cx="21" cy="23.5" r="6"/><circle cx="11" cy="23.5" r="6"/><circle cx="8" cy="14" r="6"/></g><circle cx="16" cy="16.5" r="4.6" fill="#ffe08a" stroke="#e5484d" stroke-width="2"/></symbol>
</defs>
</svg>
</div>`;
const BOOTH_PARTNERS=['bear','cat','fox','penguin','pink','rabbit','white'];
function shuffle(a){
const b=[...a];
for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}
return b;
}
function partnerImg(id,style){
const im=document.createElement('img');
im.src='images/partners/'+id+'.webp';
im.alt='';
im.draggable=false;
Object.assign(im.style,style);
return im;
}
function doodle(text,style){
const d=document.createElement('span');
d.className='doodle';
d.textContent=text;
Object.assign(d.style,style);
return d;
}
/* 三種不一樣的可愛照片：兩隻擠在一起、一隻大特寫、三隻排排站 */
const CELL_LAYOUTS={
duo:(ids)=>[
partnerImg(ids[0],{left:'-6%',height:'112%',transform:'rotate(-8deg)'}),
partnerImg(ids[1],{right:'-8%',height:'112%',transform:'rotate(8deg) scaleX(-1)'}),
doodle('♥',{left:'44%',top:'10%'})
],
close:(ids)=>[
partnerImg(ids[0],{left:'50%',height:'150%',bottom:'-62%',transform:'translateX(-50%) rotate(-4deg)'}),
doodle('✦',{left:'10%',top:'10%',color:'#f4b400'}),
doodle('✦',{right:'12%',top:'26%',fontSize:'2.4cqw',color:'#f4b400'})
],
trio:(ids)=>[
partnerImg(ids[0],{left:'-4%',height:'84%',bottom:'-20%'}),
partnerImg(ids[1],{left:'50%',height:'92%',bottom:'-22%',transform:'translateX(-50%)'}),
partnerImg(ids[2],{right:'-4%',height:'84%',bottom:'-20%',transform:'scaleX(-1)'}),
doodle('♪',{left:'40%',top:'6%',color:'#7b61ff'})
]
};
const CELL_COLORS=['#ffe1ea','#fff1c4','#d9f3ea','#dfe8ff','#f0e3ff','#ffe6cf'];
function fillStrip(strip){
const box=strip.querySelector('.strip-cells');
box.replaceChildren();
const colors=shuffle(CELL_COLORS);
shuffle(Object.keys(CELL_LAYOUTS)).forEach((k,i)=>{
const cell=document.createElement('div');
cell.className='cell';
cell.style.setProperty('--cell',colors[i]);
cell.append(...CELL_LAYOUTS[k](shuffle(BOOTH_PARTNERS)));
box.appendChild(cell);
});
}
function paintBoothArt(root){
root.querySelectorAll('.strip').forEach(fillStrip);
// 相機螢幕：隨機兩位小夥伴的合照
const [a,b]=shuffle(BOOTH_PARTNERS);
root.querySelector('.cam-photo').replaceChildren(
partnerImg(a,{left:'3%',height:'82%',bottom:'-12%',transform:'rotate(-10deg)'}),
partnerImg(b,{right:'2%',height:'90%',bottom:'-24%',transform:'rotate(9deg) scaleX(-1)'}),
Object.assign(document.createElement('span'),{className:'spark',textContent:'✦',style:'left:46%;top:10%'}),
Object.assign(document.createElement('span'),{className:'spark',textContent:'✧',style:'left:60%;top:30%;font-size:3cqw;animation-delay:.6s'})
);
}
function buildBoothArt(root){
// 招牌：波浪邊框＋虛線內框
const f=root.querySelector('.booth-title-frame');
let circles='';
const W2=300,H2=112,r=11,step=20;
for(let x=14;x<=W2-14;x+=step){circles+=`<circle cx="${x}" cy="12" r="${r}"/><circle cx="${x}" cy="${H2-12}" r="${r}"/>`;}
for(let y=12+step;y<=H2-12-step+1;y+=step){circles+=`<circle cx="12" cy="${y}" r="${r}"/><circle cx="${W2-12}" cy="${y}" r="${r}"/>`;}
f.innerHTML=`<g fill="#fffdf7" stroke="#1d2b64" stroke-width="3">${circles}</g><rect x="12" y="12" width="${W2-24}" height="${H2-24}" fill="#fffdf7"/><rect x="22" y="22" width="${W2-44}" height="${H2-44}" rx="6" fill="none" stroke="#1d2b64" stroke-width="2.4" stroke-dasharray="9 6"/>`;
// 相機吊繩：一串珠子
const strap=root.querySelector('.cam-strap');
let beads='';
for(let i=0;i<=16;i++){
const t=i/16*Math.PI*2;
const x=30+Math.sin(t)*20;
const y=8+(1-Math.cos(t))*48;
beads+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i%4===0?7:5.4}" fill="${i%4===0?'#ffd6dc':'#dbe6ff'}" stroke="#1d2b64" stroke-width="2.2"/>`;
}
strap.innerHTML=beads;
paintBoothArt(root);
}


window.PickooLBoothArt={
mount(root){
if(!root)return;
root.innerHTML=TEMPLATE;
// 同一頁只留一份 SVG 符號
const defs=root.querySelectorAll('.booth-defs');
if(document.querySelectorAll('.booth-defs').length>defs.length)defs.forEach(d=>d.remove());
buildBoothArt(root);
},
shuffle(root){if(root&&root.querySelector('.strip'))paintBoothArt(root);}
};
})();
