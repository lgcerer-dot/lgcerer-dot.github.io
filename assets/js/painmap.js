// 疼痛位置、轉移痛與症狀示意圖：<div class="ix painmap" data-painmap="主題"></div>
// 範圍為簡化示意，每個人的分布不同，僅供看診時與醫師討論。
// 座標慣例：人體圖以「觀看者左半邊＝外側」定義（同 dermatome.js），背面圖自動鏡像，
// 因此圖上一律畫病人的右側；手、足等局部圖直接用各自的座標。
(function(){
const NS='http://www.w3.org/2000/svg';
const VH=380;                                  // 每個視圖在畫布上的高度
// ---- 人體輪廓（與皮節圖相同）----
const half={
  torso:[[150,118],[112,120],[90,128],[80,142],[84,200],[88,262],[86,300],[88,336],[90,362],[150,374]],
  arm:[[82,136],[68,170],[60,220],[54,262],[46,312],[40,352],[32,372],[30,392],[38,410],[50,412],[58,398],[60,372],[64,352],[70,312],[76,266],[82,224],[86,186],[90,156]],
  leg:[[90,352],[86,420],[88,480],[92,530],[94,580],[92,600],[80,610],[82,618],[120,618],[124,606],[122,590],[126,540],[132,486],[140,420],[148,374],[150,374]]
};
const mirP=p=>p.map(([x,y])=>[300-x,y]);
const full=p=>p.concat(mirP(p).reverse());
const pts=p=>p.map(q=>q.map(v=>+v.toFixed(1)).join(',')).join(' ');
// 平滑封閉曲線（Catmull-Rom → Bézier）
function smooth(p,closed=true){
  const n=p.length,g=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
  let d=`M${p[0][0]},${p[0][1]}`;
  for(let i=0;i<(closed?n:n-1);i++){
    const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    d+=`C${c1.map(v=>v.toFixed(1))} ${c2.map(v=>v.toFixed(1))} ${p2[0]},${p2[1]}`;
  }
  return d+(closed?'Z':'');
}
// ---- 局部輪廓 ----
const HAND=[[104,420],[103,330],[100,292],[92,268],[74,240],[54,208],[40,178],[36,152],[44,138],[58,142],[72,166],[90,192],[106,206],
  [106,176],[103,110],[102,66],[110,48],[122,50],[128,70],[131,150],[136,150],[136,90],[136,44],[146,28],[158,32],[162,60],[161,148],
  [166,150],[168,96],[170,62],[180,50],[190,58],[191,100],[189,160],[194,166],[198,128],[202,104],[212,98],[219,108],[217,150],[213,200],
  [216,236],[212,270],[208,300],[206,420]];
const SOLE=[[110,428],[86,422],[70,404],[64,370],[68,330],[78,290],[80,250],[72,214],[62,182],[60,146],[60,104],[66,72],[82,58],[98,66],
  [104,96],[108,82],[118,72],[128,80],[131,100],[137,92],[147,90],[153,102],[156,108],[164,106],[171,116],[171,130],[178,134],[187,142],
  [186,162],[180,196],[170,250],[160,310],[156,360],[152,400],[136,422]];
const MEDIAL=[[72,0],[74,70],[72,118],[62,148],[44,166],[40,190],[50,208],[70,214],[110,210],[150,196],[190,194],[230,204],[290,212],
  [340,214],[372,210],[388,198],[382,182],[350,176],[300,166],[250,150],[200,126],[160,102],[140,80],[136,40],[134,0]];
// 會陰部（由下往上看）：只畫骨盆底的骨頭界線，不畫外觀
const PERINEUM=[[150,18],[200,26],[246,58],[276,112],[284,168],[268,226],[226,272],[178,290],[150,284],[122,290],[74,272],[32,226],[16,168],[24,112],[54,58],[100,26]];
const BASES={
  perineum:{w:300,h:310,outline:PERINEUM},
  front:{w:300,h:632,body:true},back:{w:300,h:632,body:true,mirror:true},
  hand:{w:250,h:430,outline:HAND},sole:{w:240,h:440,outline:SOLE},medial:{w:400,h:240,outline:MEDIAL}
};
// ---- 圖例 ----
const TYPES={
  p:{name:'主要痛點',cls:'pm-p'},
  r:{name:'可能延伸、轉移的範圍',cls:'pm-r'},
  s:{name:'常見症狀',cls:'pm-s'},
  d:{name:'需要區分的其他來源',cls:'pm-d'}
};
// ---- 各主題資料 ----
// view：v=底圖，c=裁切範圍 [x,y,w,h]，label=圖下標示
// item：t=類型 p/r/s/d，name、desc，sh=形狀 [{v:視圖序號, e:[cx,cy,rx,ry,轉角] | p:[[x,y]...] | a:[[x,y]...]箭頭, both:左右都畫, nm:不放編號}]
const T={};
T.knee={title:'膝關節退化：痛在哪裡、會延伸到哪裡',
 views:[{v:'front',c:[60,330,180,296],label:'正面'},{v:'back',c:[60,330,180,296],label:'背面'}],
 items:[
  {t:'p',name:'膝蓋周圍，內側較常見',desc:'退化性關節炎的痛多在膝蓋內側關節縫與膝蓋骨周圍，上下樓梯、蹲下站起時明顯，休息後減輕。',
   sh:[{v:0,e:[117,490,16,14]}]},
  {t:'s',name:'膝蓋腫脹、積水感',desc:'膝蓋骨上方鼓起、摸起來有水的感覺，或局部微熱。突然紅腫熱痛、發燒要儘快就醫。',sh:[{v:0,e:[111,463,15,8]}]},
  {t:'s',name:'膝蓋後方緊、脹',desc:'關節積水較多時，膝窩可能鼓出一個囊腫（膕窩囊腫），蹲下或伸直時覺得緊。',sh:[{v:1,e:[112,490,12,10]}]},
  {t:'d',name:'髖關節問題也可能痛到膝蓋',desc:'髖關節退化的痛可以沿大腿前側傳到膝蓋。膝蓋檢查找不到原因、或合併鼠蹊部痛時，要一起檢查髖關節。',
   sh:[{v:0,e:[121,370,13,8,28]},{v:0,a:[[118,384],[114,430],[112,468]],nm:1}]},
  {t:'s',name:'早上僵硬、走路卡住',desc:'起床後膝蓋僵硬，活動十幾分鐘後鬆開；有時走路卡住或突然無力。'}
 ]};
T.hip={title:'髖關節退化：痛在哪裡、會延伸到哪裡',
 views:[{v:'front',c:[50,270,200,250],label:'正面'},{v:'back',c:[50,270,200,250],label:'背面'}],
 items:[
  {t:'p',name:'鼠蹊部',desc:'髖關節在骨盆深處，痛常出現在鼠蹊部（大腿根部前方），走路、上下樓梯時加重。',sh:[{v:0,e:[121,368,15,9,28]}]},
  {t:'r',name:'大腿前側，可能傳到膝蓋',desc:'痛可沿大腿前側往下，有些人主要感覺膝蓋痛，反而不覺得髖部痛。',
   sh:[{v:0,p:[[104,384],[128,384],[126,470],[104,470]]},{v:0,a:[[115,400],[114,470],[113,500]],nm:1}]},
  {t:'r',name:'屁股',desc:'部分人會痛到同側屁股，需要和腰椎、薦髂關節的問題區分。',sh:[{v:1,e:[116,352,18,14]}]},
  {t:'d',name:'大腿外側（大轉子疼痛）',desc:'痛點在大腿外側的骨頭突起，側躺壓到會痛，多與臀中肌腱或滑囊有關，處理方式和髖關節退化不同。',
   sh:[{v:0,e:[90,372,8,13]},{v:1,e:[90,372,8,13],nm:1}]},
  {t:'s',name:'穿襪子、剪腳趾甲變困難',desc:'髖關節轉動（特別是往內轉）受限，盤腿、穿鞋襪不方便；早上僵硬多在一小時內改善。'},
  {t:'d',name:'腰椎神經根',desc:'痛或麻一路延伸到小腿、腳，或合併無力，較像腰椎神經根的問題。'}
 ]};
T.shoulder={title:'五十肩：痛在哪裡、會延伸到哪裡',
 views:[{v:'front',c:[16,70,190,350],label:'正面'},{v:'back',c:[94,70,190,350],label:'背面'}],
 items:[
  {t:'p',name:'肩膀深處，前外側',desc:'五十肩是關節囊發炎、變厚，痛在肩膀深處，說不太出確切一點；早期夜間痛特別明顯。',sh:[{v:0,e:[90,148,13,15]}]},
  {t:'r',name:'上臂外側，通常不過手肘',desc:'痛常傳到上臂外側（三角肌附近），抬手或往外轉時加重。',
   sh:[{v:0,p:[[63,166],[80,170],[76,224],[60,220]]},{v:1,p:[[63,166],[80,170],[76,224],[60,220]],nm:1}]},
  {t:'s',name:'各方向都轉不動',desc:'自己抬、別人幫忙抬都抬不高，往外轉（像開門）和手繞到背後特別受限。'},
  {t:'s',name:'壓到患側會痛醒',desc:'睡覺翻身壓到痛的那側會痛醒，是疼痛期常見的情形。'},
  {t:'d',name:'頸椎神經根：痛到手肘以下、手麻',desc:'從脖子一路痛到前臂、手指，合併麻木或無力，較像頸椎神經根的問題，請儘快就醫。',
   sh:[{v:1,e:[140,110,9,10]},{v:1,a:[[132,116],[88,140],[66,230],[54,300],[44,360]],nm:1}]},
  {t:'d',name:'旋轉肌腱、肩峰下滑囊',desc:'手舉到中段（約 60–120 度）痛，但別人幫忙抬得上去，較像旋轉肌腱或滑囊的問題，也可能和五十肩並存。'}
 ]};
T.rotatorcuff={title:'旋轉肌腱病變：痛在哪裡、會延伸到哪裡',
 views:[{v:'front',c:[16,70,190,350],label:'正面'},{v:'back',c:[94,70,190,350],label:'背面'}],
 items:[
  {t:'p',name:'肩膀前外側、肩峰下方',desc:'棘上肌腱和上方的滑囊發炎時，痛多在肩膀前外側，手舉高、往旁邊抬時明顯。',sh:[{v:0,e:[84,142,12,11]}]},
  {t:'r',name:'上臂外側（三角肌附近）',desc:'痛常往下傳到上臂外側，大約在三角肌下緣，很多人會以為是手臂肌肉拉傷。',
   sh:[{v:0,p:[[64,160],[80,164],[77,212],[61,208]]},{v:1,p:[[64,160],[80,164],[77,212],[61,208]],nm:1}]},
  {t:'s',name:'手舉到中段特別痛',desc:'手往旁邊或前面抬到大約 60–120 度時痛（疼痛弧），舉過這段反而比較不痛。'},
  {t:'s',name:'側睡壓到、穿外套時痛',desc:'躺向患側、手往後伸穿袖子、拿高處東西時容易誘發疼痛。'},
  {t:'d',name:'五十肩：各方向都卡住',desc:'別人幫忙抬也抬不高、往外轉明顯受限，較像五十肩，兩者也可能同時存在。'},
  {t:'d',name:'頸椎神經根：痛過手肘、手麻',desc:'從脖子一路痛到前臂或手指，合併麻木、無力，較像頸椎神經根的問題，請儘快就醫。',
   sh:[{v:1,e:[140,110,9,10]},{v:1,a:[[132,116],[88,140],[66,230],[54,300],[44,360]],nm:1}]},
  {t:'d',name:'外傷後突然舉不起來',desc:'跌倒或用力拉扯後，手臂突然抬不起來、明顯無力，可能是肌腱全層撕裂，需要儘快檢查。'}
 ]};
T.elbow={title:'網球肘：痛在哪裡、會延伸到哪裡',
 views:[{v:'front',c:[20,150,90,280],label:'正面（掌心朝前）'},{v:'back',c:[190,150,90,280],label:'背面'}],
 items:[
  {t:'p',name:'手肘外側骨頭突起（外上髁）',desc:'按壓手肘外側的骨頭突起及稍下方會痛，手掌朝下提東西、擰毛巾、握手時明顯。',
   sh:[{v:0,e:[64,236,9,11]},{v:1,e:[64,236,9,11],nm:1}]},
  {t:'r',name:'沿前臂背側往下延伸',desc:'痛可以沿著伸腕肌往前臂背側延伸，用力抓握時整條痠痛。',
   sh:[{v:1,p:[[54,250],[74,252],[68,320],[50,316]]},{v:1,a:[[72,256],[67,296],[62,334]],nm:1}]},
  {t:'d',name:'再下方 3–5 公分、偏前方（橈隧道）',desc:'痛點比外上髁更遠、偏前方，轉動前臂（像轉門把）時痛，可能是橈神經深支受壓，也可能和網球肘並存。',sh:[{v:0,e:[64,274,8,10]}]},
  {t:'s',name:'早上或休息後僵硬',desc:'剛起床或久未活動時手肘外側緊、僵，活動後稍緩解。'},
  {t:'d',name:'頸椎神經根、肘關節內問題',desc:'合併手麻、無力，或手肘卡住、外傷後痛，需要進一步檢查。'}
 ]};
T.wrist={title:'媽媽手：痛在哪裡、會延伸到哪裡',
 views:[{v:'hand',c:[0,0,250,430],label:'右手手背'}],
 items:[
  {t:'p',name:'手腕大拇指側骨頭突起（橈骨莖突）',desc:'按壓手腕大拇指側的骨頭突起會痛，可能微腫；大拇指握在掌心、手腕往小指側彎時劇痛。',sh:[{v:0,e:[116,294,15,19]}]},
  {t:'r',name:'往大拇指、往前臂延伸',desc:'痛可沿著肌腱往大拇指方向，或往前臂拇指側延伸，抱小孩、擰毛巾、滑手機時明顯。',
   sh:[{v:0,p:[[106,318],[124,318],[124,372],[106,372]]},{v:0,a:[[120,272],[104,238],[84,200]],nm:1},{v:0,a:[[130,318],[130,352],[130,386]],nm:1}]},
  {t:'d',name:'虎口根部（拇指基底關節炎）',desc:'比媽媽手更靠近手掌的大拇指根部，捏東西、開瓶蓋時痛，年紀較大者常見，可能和媽媽手並存。',sh:[{v:0,e:[86,250,9,11,-35]}]},
  {t:'d',name:'更靠近手肘側（交叉症候群）',desc:'痛點在手腕上方 4～8 公分的前臂背側，活動時可能有摩擦感。',sh:[{v:0,e:[150,396,12,16]}]},
  {t:'d',name:'麻、刺痛',desc:'手背拇指側麻或刺痛，要考慮橈神經淺支受壓；跌倒後手腕痛要排除骨折。'}
 ]};
T.plantar={title:'足底筋膜炎：痛在哪裡、會延伸到哪裡',
 views:[{v:'sole',c:[45,40,160,400],label:'右腳腳底'},{v:'medial',c:[20,40,390,190],label:'右腳內側',vh:240}],
 items:[
  {t:'p',name:'腳跟底部偏內側',desc:'痛點在腳跟底部偏內側（足底筋膜起點）。早上下床第一步、久坐站起特別痛，走一下稍緩解，走久又痛。',
   sh:[{v:0,e:[96,376,16,15]},{v:1,e:[82,206,18,8],nm:1}]},
  {t:'r',name:'沿足弓往前',desc:'痛可以沿著足底筋膜往足弓方向延伸。',
   sh:[{v:0,p:[[80,360],[106,360],[104,240],[82,240]]},{v:0,a:[[94,356],[93,300],[92,236]],nm:1},{v:1,p:[[100,212],[200,198],[200,210],[100,220]],nm:1}]},
  {t:'d',name:'腳跟內側麻、燒灼感',desc:'足底外側神經第一分支（Baxter 神經）或跗骨隧道的神經受壓，常合併麻、燒灼感，可能和足底筋膜炎同時存在。',
   sh:[{v:1,e:[92,170,14,12]},{v:1,a:[[96,150],[100,128]],nm:1}]},
  {t:'d',name:'後腳跟（跟腱、滑囊）',desc:'痛在後腳跟，穿硬鞋後跟摩擦時痛，處理方式和足底筋膜炎不同。',sh:[{v:1,e:[52,160,9,16]}]},
  {t:'d',name:'腳跟正中央（脂肪墊）',desc:'腳跟正中央深壓痛，久站、赤腳走硬地板更明顯，要考慮脂肪墊萎縮；夜間痛、明顯腫脹則要排除疲勞性骨折。',sh:[{v:0,e:[112,404,13,10]}]}
 ]};
T.sij={title:'薦髂關節痛：痛在哪裡、會延伸到哪裡',
 views:[{v:'back',c:[40,240,220,390],label:'背面'},{v:'front',c:[40,240,220,390],label:'正面'}],
 items:[
  {t:'p',name:'腰帶線以下、屁股上方偏內側',desc:'用一根手指指出痛的位置，常落在骨盆後方突起（後上髂棘）的內下方。從椅子站起、下車、單腳站時特別痛。',sh:[{v:0,e:[130,342,13,16]}]},
  {t:'r',name:'屁股、大腿後側，很少到腳',desc:'痛可以延伸到屁股與大腿後側，通常不過膝，很少到腳。',
   sh:[{v:0,p:[[106,362],[132,364],[134,470],[108,470]]},{v:0,a:[[124,366],[122,420],[121,478]],nm:1}]},
  {t:'r',name:'鼠蹊部',desc:'部分人會痛到同側鼠蹊部。',sh:[{v:1,e:[120,366,17,10,28]}]},
  {t:'d',name:'痛點偏腰部（腰椎小面關節）',desc:'痛點在腰部正中兩側，後仰、轉身時更痛，較像腰椎小面關節的問題。',sh:[{v:0,e:[138,306,8,13]}]},
  {t:'d',name:'痛麻到小腿、腳',desc:'屁股深處痛往大腿後側、甚至小腿延伸，合併麻木，要考慮坐骨神經（梨狀肌、腰椎神經根）的問題。',
   sh:[{v:0,a:[[100,372],[93,470],[97,540],[100,604]]}]}
 ]};
T.disc={title:'盤源性腰痛：痛在哪裡、會延伸到哪裡',
 views:[{v:'back',c:[50,230,200,400],label:'盤源性腰痛'},{v:'back',c:[50,230,200,400],label:'對照：椎間盤突出壓迫神經'}],
 items:[
  {t:'p',name:'腰部正中，深層痠痛',desc:'痛在腰部中間，說不太出確切位置。久坐、彎腰、搬重物、咳嗽時加重，站起來走一走反而舒服。',
   sh:[{v:0,p:[[134,284],[150,284],[150,336],[132,336]],both:1}]},
  {t:'r',name:'屁股、大腿後側，通常不過膝',desc:'有時延伸到屁股或大腿後側，但通常不過膝蓋，也沒有明顯麻木無力。',
   sh:[{v:0,p:[[102,354],[130,360],[130,450],[104,450]],both:1},{v:0,a:[[116,362],[117,410],[118,456]],nm:1}]},
  {t:'d',name:'腿痛比腰痛明顯，沿神經到小腿、腳',desc:'椎間盤突出壓迫神經根時，痛麻常沿著神經走向一路延伸到小腿或腳，可能合併無力。大小便異常、會陰部麻木請立即就醫。',
   sh:[{v:1,p:[[136,330],[150,330],[150,350],[134,350]],nm:1},{v:1,p:[[96,380],[112,380],[106,470],[100,540],[96,600],[86,600],[88,540],[92,470]]},
       {v:1,a:[[132,344],[110,372],[100,460],[94,540],[90,604]],nm:1}]},
  {t:'s',name:'坐久了就痠',desc:'坐超過 30 分鐘、彎腰洗臉或穿襪子時腰特別痛。'}
 ]};
T.sciatica={title:'椎間盤突出坐骨神經痛：痛在哪裡、會延伸到哪裡',
 views:[{v:'back',c:[50,230,200,400],label:'L5 神經根'},{v:'back',c:[50,230,200,400],label:'S1 神經根'}],
 items:[
  {t:'p',name:'單側屁股、腰下方',desc:'常從一側腰下方或屁股開始痛，咳嗽、打噴嚏、彎腰時可能加重。',
   sh:[{v:0,e:[118,350,15,13]},{v:1,e:[118,350,15,13],nm:1}]},
  {t:'r',name:'L5：大腿後外側到小腿外側、腳背',desc:'L5 神經根受壓時，痛麻常沿大腿後外側往下，到小腿外側與腳背、大拇趾附近。',
   sh:[{v:0,p:[[100,380],[116,380],[110,470],[104,540],[100,600],[88,600],[92,540],[96,470]]},{v:0,a:[[114,362],[106,420],[100,500],[94,598]],nm:1}]},
  {t:'r',name:'S1：大腿後側到小腿後側、腳跟與腳外側',desc:'S1 神經根受壓時，痛麻較常走大腿正後方、小腿肚，到腳跟與腳掌外側。',
   sh:[{v:1,p:[[108,380],[126,380],[122,470],[118,540],[116,604],[104,604],[106,540],[108,470]]},{v:1,a:[[120,362],[118,440],[114,520],[110,600]],nm:1}]},
  {t:'s',name:'腿痛比腰痛明顯、麻木或無力',desc:'典型是腿比腰痛，可能合併麻、刺，或腳背上翹、踮腳尖變得無力。'},
  {t:'d',name:'大小便異常、會陰部麻木',desc:'解尿困難、失禁、肛門或會陰部麻木，或兩腿越來越無力，可能是馬尾症候群，需要立即就醫。'},
  {t:'d',name:'梨狀肌、薦髂關節、髖關節',desc:'屁股痛延伸到大腿，也可能來自梨狀肌、薦髂關節或髖關節，痛麻通常不會一路到腳，需要醫師檢查區分。'}
 ]};
T.pudendal={title:'會陰神經痛：痛在哪裡、會延伸到哪裡',
 views:[{v:'perineum',c:[0,0,300,310],label:'會陰部（由下往上看，上方是身體前側）',vh:330},{v:'back',c:[60,290,180,250],label:'背面',vh:330}],
 items:[
  {t:'p',name:'會陰部：外生殖器到肛門之間',desc:'會陰神經負責的範圍從前方外生殖器延伸到肛門周圍，可以只痛其中一段，也可以單側或兩側。常被形容為灼熱、刺痛、電到。',
   sh:[{v:0,p:[[146,62],[146,228],[124,222],[108,180],[112,130],[130,82]]}]},
  {t:'r',name:'屁股深處、坐骨內側',desc:'部分人坐著時會同時感覺屁股深處或坐骨內側痠痛。',
   sh:[{v:0,e:[92,196,16,24,-20],nm:1},{v:1,e:[128,368,12,12]}]},
  {t:'s',name:'肛門或陰道內的異物感',desc:'像坐在一顆球上，或直腸、陰道裡卡著東西，解便時或解便後可能加重。',sh:[{v:0,e:[150,212,13,13]}]},
  {t:'s',name:'坐著加重，站起或躺下減輕',desc:'越坐越痛，站起、躺下，或坐在中空的馬桶座上比較舒服；夜裡通常不會被痛醒。'},
  {t:'d',name:'尾骨痛',desc:'痛點集中在屁股溝上方的尾骨，按壓會痛，從坐到站的瞬間特別明顯。',sh:[{v:0,e:[150,258,12,10]},{v:1,e:[150,358,7,9],nm:1}]},
  {t:'d',name:'梨狀肌、坐骨神經',desc:'痛在屁股外側深處，並沿大腿後側往下，較像梨狀肌或坐骨神經的問題。',sh:[{v:1,e:[104,350,13,11]},{v:1,a:[[106,366],[110,430],[108,500]],nm:1}]},
  {t:'d',name:'會陰部變麻，合併大小便異常或腿無力',desc:'突然感覺不到擦拭、解不出尿、失禁或兩腿無力，可能是馬尾症候群，需要立即就醫。'},
  {t:'d',name:'泌尿、婦科、肛門直腸與皮膚疾病',desc:'感染、痔瘡、肛裂、皮膚病與腫瘤也會在同一區疼痛，要先由醫師檢查排除。'}
 ]};
T.neck={title:'頸椎小面關節：不同節段，痛在不同地方',
 views:[{v:'back',c:[30,0,240,250],label:'背面'}],
 items:[
  {t:'p',name:'C1-2：枕下、後腦勺上頸交界',desc:'常見於轉頭時痛，也是頸因性頭痛的來源之一。',sh:[{v:0,p:[[122,80],[150,84],[150,98],[128,96]]}]},
  {t:'p',name:'C2-3：後腦勺、枕部',desc:'痛可傳到後腦勺，造成頸因性頭痛。',sh:[{v:0,e:[132,54,16,20]}]},
  {t:'p',name:'C3-4：後頸上半部與兩側',desc:'',sh:[{v:0,p:[[136,98],[150,98],[150,111],[136,111]]}]},
  {t:'p',name:'C4-5：後頸下半部、頸肩交界',desc:'',sh:[{v:0,p:[[134,112],[150,112],[150,124],[120,128],[128,118]]}]},
  {t:'p',name:'C5-6：肩膀上方、肩胛骨上緣',desc:'',sh:[{v:0,p:[[88,132],[118,128],[132,136],[130,152],[92,152]]}]},
  {t:'p',name:'C6-7：肩胛骨內側、上背部',desc:'',sh:[{v:0,p:[[114,156],[140,156],[142,212],[118,212]]}]},
  {t:'s',name:'轉頭、後仰時痛',desc:'脖子轉向某一側受限，抬頭後仰時加重，按壓頸椎旁某一點特別痛，但手不麻。'},
  {t:'d',name:'痛麻延伸到手臂、手指',desc:'合併手臂麻木無力、手變笨拙、走路不穩，可能是神經根或脊髓壓迫，請儘快就醫。',sh:[{v:0,a:[[136,118],[86,142],[72,200],[64,240]]}]}
 ]};
// ---- 繪圖 ----
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
function center(s){
  if(s.e)return [s.e[0],s.e[1]];
  const p=s.p||s.a;if(s.a)return p[Math.floor((p.length-1)/2)];
  let x=0,y=0;p.forEach(q=>{x+=q[0];y+=q[1];});return [x/p.length,y/p.length];
}
function mirShape(s){
  const o=Object.assign({},s);
  if(s.e)o.e=[300-s.e[0],s.e[1],s.e[2],s.e[3],-(s.e[4]||0)];
  if(s.p)o.p=mirP(s.p);if(s.a)o.a=mirP(s.a);
  return o;
}
function build(box){
  const topic=T[box.dataset.painmap];if(!topic)return;
  const uid='pm'+Math.random().toString(36).slice(2,7);
  box.innerHTML=`<p class="ix-title">🗺️ 示意圖：${topic.title}</p>
    <p class="ix-hint">圖上畫的是病人的右側。點圖上的編號或下方項目，可以單獨看那一區。</p>
    <div class="pm-legend">${Object.keys(TYPES).filter(k=>topic.items.some(i=>i.t===k)).map(k=>`<span class="${TYPES[k].cls}"><i></i>${TYPES[k].name}</span>`).join('')}</div>
    <div class="pm-fig"></div><ol class="pm-list"></ol>
    <p class="ix-hint" style="margin:8px 0 0">範圍為簡化示意，每個人的分布不同，相鄰區域也會重疊；僅供整理症狀、看診時與醫師討論，不能用來自我診斷。</p>`;
  // 版面：每個視圖等高，水平排列
  const GAP=24;let X=0;
  const lay=topic.views.map(v=>{const h=v.vh||VH,s=h/v.c[3],w=v.c[2]*s,o={v,s,w,h,x:X};X+=w+GAP;return o;});
  const W=X-GAP;
  const svg=el('svg',{viewBox:`0 0 ${W} ${VH+26}`,role:'img','aria-label':topic.title});
  box.querySelector('.pm-fig').appendChild(svg);
  const groups=[];                                 // 每個項目的 <g>（可能跨多個視圖）
  topic.items.forEach(()=>groups.push([]));
  lay.forEach((L,vi)=>{
    const b=BASES[L.v.v],k=1/L.s;               // k：畫布 1 單位在底圖座標中的長度
    const sv=el('svg',{x:L.x,y:(VH-L.h)/2,width:L.w,height:L.h,viewBox:L.v.c.join(' '),overflow:'hidden'},svg);
    const defs=el('defs',{},sv);
    const pat=el('pattern',{id:`${uid}-h${vi}`,patternUnits:'userSpaceOnUse',width:7*k,height:7*k,patternTransform:'rotate(45)'},defs);
    el('rect',{width:7*k,height:7*k,class:'pm-hbg'},pat);el('rect',{width:3.2*k,height:7*k,class:'pm-hfg'},pat);
    const cp=el('clipPath',{id:`${uid}-c${vi}`,clipPathUnits:'userSpaceOnUse'},defs);
    const body=el('g',{class:'pm-body'},sv);
    if(b.body){
      const shapes=[['polygon',{points:pts(half.arm)}],['polygon',{points:pts(mirP(half.arm))}],['polygon',{points:pts(half.leg)}],
        ['polygon',{points:pts(mirP(half.leg))}],['polygon',{points:pts(full(half.torso))}],['polygon',{points:'136,88 164,88 167,124 133,124'}],
        ['ellipse',{cx:150,cy:55,rx:32,ry:42}]];
      shapes.forEach(([t,a])=>{el(t,a,body);el(t,a,cp);});
      const f=el('g',{class:'pm-mark'},sv);
      if(!b.mirror){el('circle',{cx:138,cy:50,r:2.2},f);el('circle',{cx:162,cy:50,r:2.2},f);el('path',{d:'M141 80 Q150 85 159 80',fill:'none'},f);
        el('circle',{cx:150,cy:300,r:2.5},f);el('ellipse',{cx:110,cy:484,rx:9,ry:11,fill:'none'},f);el('ellipse',{cx:190,cy:484,rx:9,ry:11,fill:'none'},f);}
      else{el('path',{d:'M150 100 L150 360',fill:'none','stroke-dasharray':'2 5'},f);
        el('path',{d:'M106 150 L132 146 L128 206 Z',fill:'none'},f);el('path',{d:'M194 150 L168 146 L172 206 Z',fill:'none'},f);}
    }else{
      const d=smooth(b.outline);el('path',{d},body);el('path',{d},cp);
      const f=el('g',{class:'pm-mark'},sv);
      if(L.v.v==='hand'){el('path',{d:'M100 300 Q110 296 122 298 M180 298 Q194 296 208 300',fill:'none'},f);
        [[116,206],[148,200],[178,206],[204,214]].forEach(([x,y])=>el('path',{d:`M${x-7} ${y} Q${x} ${y-5} ${x+7} ${y}`,fill:'none'},f));}
      if(L.v.v==='perineum'){el('path',{d:'M150 52 L72 168 L150 262 L228 168 Z',fill:'none','stroke-dasharray':'4 5'},f);
        el('circle',{cx:150,cy:212,r:4,fill:'none'},f);
        [[150,40,'恥骨'],[46,172,'坐骨'],[254,172,'坐骨'],[150,281,'尾骨']].forEach(([x,y,n])=>{const q=el('text',{x,y,class:'pm-vlabel','text-anchor':'middle',style:'font-size:12px;stroke:none'},f);q.textContent=n;});}
      if(L.v.v==='medial'){el('circle',{cx:106,cy:122,r:9,fill:'none'},f);}
    }
    topic.items.forEach((it,ii)=>{
      (it.sh||[]).filter(s=>s.v===vi).forEach(s0=>{
        const list=[b.mirror?mirShape(s0):s0];
        if(s0.both)list.push(b.mirror?s0:mirShape(s0));
        list.forEach((s,si)=>{
          const g=el('g',{class:`pm-z ${TYPES[it.t].cls}`,'data-i':ii},sv);groups[ii].push(g);
          if(s.a){
            const d='M'+s.a.map(q=>q.join(',')).join(' L');
            el('path',{d,class:'pm-arrow','vector-effect':'non-scaling-stroke'},g);
            const [x1,y1]=s.a[s.a.length-2],[x2,y2]=s.a[s.a.length-1],ang=Math.atan2(y2-y1,x2-x1),L2=9*k;
            el('path',{d:`M${x2},${y2} L${x2-L2*Math.cos(ang-0.45)},${y2-L2*Math.sin(ang-0.45)} L${x2-L2*Math.cos(ang+0.45)},${y2-L2*Math.sin(ang+0.45)}Z`,class:'pm-head'},g);
          }else{
            const a={'clip-path':`url(#${uid}-c${vi})`,class:'pm-area','vector-effect':'non-scaling-stroke'};
            if(it.t==='r')a.fill=`url(#${uid}-h${vi})`;
            if(s.e)el('ellipse',Object.assign({cx:s.e[0],cy:s.e[1],rx:s.e[2],ry:s.e[3],transform:`rotate(${s.e[4]||0} ${s.e[0]} ${s.e[1]})`},a),g);
            else el('polygon',Object.assign({points:pts(s.p)},a),g);
          }
          const tt=el('title',{},g);tt.textContent=(ii+1)+'. '+it.name;
          g.addEventListener('click',()=>select(ii));
          if(!s0.nm&&si===0){
            const [cx,cy]=center(s);const m=el('g',{class:`pm-num ${TYPES[it.t].cls}`,'data-i':ii},sv);groups[ii].push(m);
            el('circle',{cx,cy,r:10*k},m);const t=el('text',{x:cx,y:cy+4.3*k,'font-size':12*k,'text-anchor':'middle'},m);t.textContent=ii+1;
            m.addEventListener('click',()=>select(ii));
          }
        });
      });
    });
    // 編號放最上層
    sv.querySelectorAll('.pm-num').forEach(m=>sv.appendChild(m));
    const t=el('text',{x:L.x+L.w/2,y:VH+19,class:'pm-vlabel','text-anchor':'middle'},svg);t.textContent=L.v.label;
  });
  const ol=box.querySelector('.pm-list');
  topic.items.forEach((it,ii)=>{
    const li=document.createElement('li');li.className=TYPES[it.t].cls;li.tabIndex=0;li.dataset.i=ii;
    li.innerHTML=`<i></i><b>${it.name}</b>${it.sh?'':'<small>（不在圖上）</small>'}${it.desc?`<span>${it.desc}</span>`:''}`;
    li.addEventListener('click',()=>select(ii));
    li.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(ii);}});
    ol.appendChild(li);
  });
  let cur=-1;
  function select(i){
    cur=(cur===i)?-1:i;
    box.classList.toggle('pm-focus',cur>=0);
    groups.forEach((gs,j)=>gs.forEach(g=>g.classList.toggle('on',j===cur)));
    ol.querySelectorAll('li').forEach((li,j)=>li.classList.toggle('on',j===cur));
  }
}
document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-painmap]').forEach(build));
})();
