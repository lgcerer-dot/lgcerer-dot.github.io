// 皮節皰疹互動圖：正面／背面人體示意，切換左右側，點選皮節顯示帶狀皰疹分布與說明
// 皮節範圍為簡化示意，個人分布會有差異且相鄰皮節互相重疊。
(function(){
const NS='http://www.w3.org/2000/svg';
const W=300, GAP=20;                       // 每個視圖寬 300，兩圖間距 20
const MIRROR='translate(300,0) scale(-1,1)';
// ---- 人體輪廓（只定義觀看者左半邊，另一半鏡像）----
const half={
  torso:[[150,118],[112,120],[90,128],[80,142],[84,200],[88,262],[86,300],[88,336],[90,362],[150,374]],
  arm:[[82,136],[68,170],[60,220],[54,262],[46,312],[40,352],[32,372],[30,392],[38,410],[50,412],[58,398],[60,372],[64,352],[70,312],[76,266],[82,224],[86,186],[90,156]],
  leg:[[90,352],[86,420],[88,480],[92,530],[94,580],[92,600],[80,610],[82,618],[120,618],[124,606],[122,590],[126,540],[132,486],[140,420],[148,374],[150,374]]
};
const mir=p=>p.map(([x,y])=>[300-x,y]);
const full=p=>p.concat(mir(p).reverse());
const pts=p=>p.map(q=>q.join(',')).join(' ');
// ---- 皮節多邊形（觀看者左半邊座標；c=裁切部位 h/n/t/a/l）----
function band(y,dy,front){ // 軀幹斜帶：正面外側高、中線低；背面中線高、外側低
  const s=front?[-6,4]:[6,-4];
  return {c:'t',p:[[0,y+s[0]],[150,y+s[1]],[150,y+dy+s[1]],[0,y+dy+s[0]]]};
}
const D={}; // id -> {name, area, front:[], back:[]}
function add(id,name,area,front,back){D[id]={id,name,area,front:front||[],back:back||[]};}
add('V1','三叉神經第一支（眼支）','額頭、頭頂前半、上眼皮、鼻樑到鼻尖',
  [{c:'h',p:[[150,10],[110,14],[116,50],[140,50],[146,70],[150,72]]}],
  [{c:'h',p:[[100,0],[150,0],[150,38],[100,38]]}]);
add('V2','三叉神經第二支（上頜支）','臉頰、下眼皮、上唇、鼻翼外側',
  [{c:'h',p:[[116,50],[140,50],[146,70],[150,72],[150,80],[128,80],[118,66]]}]);
add('V3','三叉神經第三支（下頜支）','下巴、下唇、下顎、耳朵前方',
  [{c:'h',p:[[118,66],[128,80],[150,80],[150,100],[126,96],[112,82],[110,60]]}]);
add('C2','頸神經第 2 節','後腦勺、耳後',
  [], [{c:'h',p:[[100,38],[150,38],[150,100],[100,100]]}]);
add('C3','頸神經第 3 節','脖子前後側',
  [{c:'n',p:[[120,86],[150,94],[150,110],[120,106]]}],
  [{c:'n',p:[[100,86],[150,86],[150,108],[100,108]]}]);
add('C4','頸神經第 4 節','脖子下段、肩膀上緣、鎖骨附近',
  [{c:'n',p:[[120,106],[150,110],[150,130],[120,130]]},{c:'t',p:[[40,110],[150,116],[150,138],[40,136]]}],
  [{c:'n',p:[[100,108],[150,108],[150,130],[100,130]]},{c:'t',p:[[40,110],[150,116],[150,134],[40,138]]}]);
const armC5={c:'a',p:[[20,124],[90,132],[84,150],[73,220],[65,264],[20,264]]};
const armC6={c:'a',p:[[0,264],[65,264],[57,312],[50,352],[45,370],[40,370],[40,420],[0,420]]};
const armC7={c:'a',p:[[40,370],[50,370],[50,420],[40,420]]};
const armC8={c:'a',p:[[59,290],[120,290],[120,420],[50,420],[50,370],[45,370],[50,352],[57,312]]};
const armT1={c:'a',p:[[74,215],[120,215],[120,290],[59,290],[65,264]]};
const armT2={c:'a',p:[[84,140],[120,140],[120,215],[74,215],[84,150]]};
add('C5','頸神經第 5 節','肩膀外側、上臂外側',[armC5],[armC5]);
add('C6','頸神經第 6 節','前臂外側、大拇指側',[armC6],[armC6]);
add('C7','頸神經第 7 節','中指',[armC7],[armC7]);
add('C8','頸神經第 8 節','前臂內側下段、小指與無名指',[armC8],[armC8]);
add('T1','胸神經第 1 節','前臂內側靠近手肘',[armT1],[armT1]);
add('T2','胸神經第 2 節','腋下、上臂內側、鎖骨下方的上胸',[armT2,band(138,18,true)],[armT2,band(134,18,false)]);
const tArea={3:'上胸、上背（肩胛骨上半）',4:'乳頭高度的胸部與背部',5:'乳頭下方的胸部與中背',6:'胸骨下端（劍突）高度',
  7:'上腹部、肋骨下緣',8:'上腹部、背部中段',9:'肚臍上方的腹部與背部',10:'肚臍高度的腹部與腰背',11:'肚臍下方的下腹與腰部',12:'下腹部、腰部，靠近鼠蹊上方'};
for(let i=3;i<=12;i++) add('T'+i,'胸神經第 '+i+' 節',tArea[i],[band(156+(i-3)*18,18,true)],[band(152+(i-3)*18,18,false)]);
add('L1','腰神經第 1 節','鼠蹊部、下腹下緣、腰部',
  [{c:'t',p:[[0,332],[150,342],[150,390],[0,390]]},{c:'l',p:[[80,352],[150,374],[148,392],[84,380]]}],
  [band(332,16,false)]);
add('L2','腰神經第 2 節','大腿前側上半、下背',
  [{c:'l',p:[[0,380],[150,392],[150,442],[0,432]]}],[band(348,12,false)]);
add('L3','腰神經第 3 節','大腿前側下半、膝蓋內側',
  [{c:'l',p:[[0,432],[150,442],[150,505],[0,500]]}],[band(360,14,false)]);
add('L4','腰神經第 4 節','小腿內側、內腳踝',
  [{c:'l',p:[[108,500],[150,505],[150,620],[114,620],[116,598]]}],
  [{c:'l',p:[[112,500],[150,505],[150,620],[114,620]]}]);
add('L5','腰神經第 5 節','小腿外側、腳背、大腳趾',
  [{c:'l',p:[[0,500],[108,500],[116,598],[126,602],[126,620],[90,620],[86,596],[0,596]]}]);
add('S1','薦神經第 1 節','小腿後側、腳跟、腳底與腳外側',
  [{c:'l',p:[[0,596],[86,596],[90,620],[0,620]]}],
  [{c:'l',p:[[0,500],[112,500],[114,620],[0,620]]}]);
add('S2','薦神經第 2 節','大腿後側、臀部下緣',
  [],[{c:'l',p:[[0,372],[150,380],[150,500],[0,500]]}]);
add('S3','薦神經第 3 節','臀部內側、肛門周圍',
  [],[{c:'t',p:[[122,346],[150,350],[150,380],[128,380]]},{c:'l',p:[[122,360],[150,372],[150,392],[132,392]]}]);
// ---- 分組與說明 ----
const groups=[
  {k:'V',name:'臉部（三叉神經）',ids:['V1','V2','V3'],
   note:'長在臉部，特別是額頭、眼睛周圍與鼻尖（V1）時，可能影響眼睛，請儘快就醫並接受眼科評估。',
   proc:'急性期依位置可與醫師討論影像導引下的三叉神經分支阻斷、星狀神經節阻斷，或半月神經節脈衝射頻等處置。'},
  {k:'C',name:'頸部與手臂',ids:['C2','C3','C4','C5','C6','C7','C8','T1'],
   note:'耳朵周圍疼痛合併臉歪、聽力或平衡異常時，請儘快就醫。手臂的皮蛇偶爾會合併該節段的肌肉無力。',
   proc:'可與醫師討論頸部硬膜外、頸神經根周圍、星狀神經節阻斷，或背根神經節脈衝射頻。'},
  {k:'T',name:'胸背部',ids:['T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'],
   note:'胸背部是皮蛇常見的位置。出疹前的疼痛可能被誤認為心臟、肺部、膽囊或腎結石的問題；胸痛合併喘、冒冷汗仍應先排除心肺急症。',
   proc:'可與醫師討論胸椎旁阻斷、豎脊肌平面阻斷、肋間神經阻斷、胸部硬膜外，或背根神經節脈衝射頻。'},
  {k:'L',name:'腰臀與下肢',ids:['L1','L2','L3','L4','L5','S1','S2','S3'],
   note:'薦椎（S2–S4）附近的皮蛇偶爾會影響排尿或排便，若出現解尿困難請儘快就醫。',
   proc:'可與醫師討論腰薦部硬膜外、腰椎旁或神經根周圍阻斷，或背根神經節脈衝射頻。'}
];
const groupOf=id=>groups.find(g=>g.ids.includes(id));
// ---- 建立元件 ----
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
function build(box){
  const uid='dm'+Math.random().toString(36).slice(2,7);
  box.innerHTML=`
    <p class="ix-title">🔴 互動圖解：帶狀皰疹沿著「皮節」分布</p>
    <p class="ix-hint">每一條感覺神經負責一塊固定的皮膚，稱為皮節。病毒在哪一節神經活化，疹子與疼痛就出現在那一節，通常只在身體一側。點下方按鈕或直接點圖上的區塊。</p>
    <div class="derm-side" role="group" aria-label="選擇身體側"><span>病人的</span><button data-side="R" class="on">右側</button><button data-side="L">左側</button></div>
    <div class="derm-groups"></div>
    <div class="derm-fig"></div>
    <div class="derm-panel" aria-live="polite"></div>`;
  const gbox=box.querySelector('.derm-groups');
  groups.forEach(g=>{
    const row=document.createElement('div');row.className='derm-row';
    row.innerHTML=`<span class="derm-gname">${g.name}</span>`+g.ids.map(id=>`<button data-id="${id}">${id}</button>`).join('');
    gbox.appendChild(row);
  });
  const svg=el('svg',{viewBox:`20 0 ${W*2+GAP-40} 632`,role:'img','aria-label':'人體皮節示意圖，正面與背面'});
  box.querySelector('.derm-fig').appendChild(svg);
  const defs=el('defs',{},svg);
  const pat=el('pattern',{id:uid+'-rash',patternUnits:'userSpaceOnUse',width:11,height:11},defs);
  el('rect',{width:11,height:11,fill:'#f2a08f'},pat);
  el('circle',{cx:3,cy:3,r:2.3,fill:'#fff2ea',stroke:'#c8382b','stroke-width':1},pat);
  el('circle',{cx:8.5,cy:8,r:1.7,fill:'#fff2ea',stroke:'#c8382b','stroke-width':1},pat);
  const clips={h:'<ellipse cx="150" cy="55" rx="32" ry="42"/>',n:`<polygon points="136,88 164,88 167,124 133,124"/>`,
    t:`<polygon points="${pts(full(half.torso))}"/>`,a:`<polygon points="${pts(half.arm)}"/>`,l:`<polygon points="${pts(half.leg)}"/>`};
  for(const k in clips){const cp=el('clipPath',{id:`${uid}-${k}`,clipPathUnits:'userSpaceOnUse'},defs);cp.innerHTML=clips[k];}
  const views=[{key:'front',label:'正面',ox:0},{key:'back',label:'背面',ox:W+GAP}];
  const layers={};
  views.forEach(v=>{
    const g=el('g',{transform:`translate(${v.ox},0)`},svg);
    const body=el('g',{class:'derm-body'},g);
    el('polygon',{points:pts(half.arm)},body);el('polygon',{points:pts(mir(half.arm))},body);
    el('polygon',{points:pts(half.leg)},body);el('polygon',{points:pts(mir(half.leg))},body);
    el('polygon',{points:pts(full(half.torso))},body);
    el('polygon',{points:'136,88 164,88 167,124 133,124'},body);
    el('ellipse',{cx:150,cy:55,rx:32,ry:42},body);
    layers[v.key]=el('g',{},g);
    if(v.key==='front'){ // 簡單五官與乳頭、肚臍標記（畫在皮節之上）
      const f=el('g',{class:'derm-mark'},g);
      el('circle',{cx:138,cy:50,r:2.2},f);el('circle',{cx:162,cy:50,r:2.2},f);
      el('path',{d:'M150 54 L147 68 L153 68',fill:'none'},f);el('path',{d:'M141 80 Q150 85 159 80',fill:'none'},f);
      el('circle',{cx:116,cy:190,r:2.5},f);el('circle',{cx:184,cy:190,r:2.5},f);el('circle',{cx:150,cy:300,r:2.5},f);
    } else {
      const f=el('g',{class:'derm-mark'},g);
      el('path',{d:'M150 130 L150 360',fill:'none','stroke-dasharray':'2 5'},f); // 脊椎
    }
    el('line',{x1:150,y1:4,x2:150,y2:624,class:'derm-mid'},g);
    const t=el('text',{x:150,y:628,class:'derm-vlabel','text-anchor':'middle'},g);t.textContent=v.label;
  });
  let side='R',cur='T5';
  function draw(){
    views.forEach(v=>{
      const L=layers[v.key];L.innerHTML='';
      // 正面：觀看者左邊＝病人右側；背面：觀看者左邊＝病人左側
      const mirror=(v.key==='front')!==(side==='R');
      const g=el('g',mirror?{transform:MIRROR}:{},L);
      let n=0;
      Object.values(D).forEach(d=>{
        const polys=d[v.key];if(!polys.length)return;
        const dg=el('g',{class:'dz'+(n++%2?' alt':'')+(d.id===cur?' on':''),'data-id':d.id},g);
        polys.forEach(p=>el('polygon',{points:pts(p.p),'clip-path':`url(#${uid}-${p.c})`},dg));
        const tt=el('title',{},dg);tt.textContent=d.id+'：'+d.area;
        if(d.id===cur) dg.querySelectorAll('polygon').forEach(pg=>{pg.style.fill=`url(#${uid}-rash)`;});
        dg.addEventListener('click',()=>select(d.id));
      });
      // 選取的皮節放到最上層
      const on=g.querySelector('.dz.on');if(on)g.appendChild(on);
    });
    const d=D[cur],gp=groupOf(cur);
    box.querySelectorAll('.derm-row button').forEach(b=>b.classList.toggle('on',b.dataset.id===cur));
    box.querySelector('.derm-panel').innerHTML=
      `<p class="derm-h"><b>${d.id}</b>・${d.name}（病人${side==='R'?'右':'左'}側）</p>
       <dl><dt>疹子與疼痛常見位置</dt><dd>${d.area}</dd>
       <dt>需要留意</dt><dd>${gp.note}</dd>
       <dt>可以和醫師討論的神經處置</dt><dd>${gp.proc}是否需要、做哪一種，需依疼痛程度與身體狀況由醫師評估。</dd></dl>`;
  }
  function select(id){cur=id;draw();}
  box.querySelectorAll('.derm-row button').forEach(b=>b.addEventListener('click',()=>select(b.dataset.id)));
  box.querySelectorAll('.derm-side button').forEach(b=>b.addEventListener('click',()=>{
    side=b.dataset.side;box.querySelectorAll('.derm-side button').forEach(x=>x.classList.toggle('on',x===b));draw();
  }));
  draw();
}
document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-dermatome]').forEach(build));
})();
