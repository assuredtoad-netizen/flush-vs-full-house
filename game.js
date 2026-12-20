const $=id=>document.getElementById(id);
const trash=[
'退路？我剛剛拿去繳盲注了。',
'剩這點籌碼，連裝闊都得分期。',
'牌可以爛，氣勢給我刷到爆！',
'再不出招，下一局就輪到我發牌了。',
'算什麼勝率？我現在只剩嘴硬。',
'這張再不來，我就去隔壁桌當桌布。',
'你有籌碼，我有最後一句狠話。',
'老天爺，已讀我整晚了，回一下吧！'
];
let offer=null,stormTimer,stormDone,lastLine=-1;
function eligible(n,total,h,c){return n===total&&h>0&&2*h<=c}
function offerLast(demo=false){
 if(offer||$('storm').open)return;
 let cards=demo?[12,13]:hands[0].slice(),stack=demo?2500:chips[0]+bets[0],other=demo?7500:chips[1]+bets[1];
 offer={demo,cards,stack,index:-1};
 $('lastInfo').textContent=demo?'圖鑑試玩　／　不影響對局':'最終局　／　開局限定';
 $('balance').textContent='盲注前　你 '+fmt(stack)+'　對　電腦 '+fmt(other);
 $('choices').innerHTML=cards.map((x,i)=>'<button aria-label="換掉 '+label(x)+'" aria-pressed="false" onclick="pickLast('+i+')">'+card(x)+'</button>').join('');
 $('commit').disabled=true;$('commit').textContent='先選一張牌';
 $('decline').textContent=demo?'回到圖鑑':'放棄換牌，照常打';
 $('last').showModal()
}
function pickLast(i){
 if(!offer||![0,1].includes(i))return;
 offer.index=i;Array.from($('choices').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 $('commit').disabled=false;$('commit').textContent='換掉 '+label(offer.cards[i])+'　·　全下 '+fmt(offer.stack)
}
function passLast(){
 if(!offer)return;
 const demo=offer.demo;offer=null;$('last').close();
 if(!demo){say('你放棄孤注一擲');if(chips.includes(0))allScene(chips.indexOf(0));else resume()}
}
$('last').oncancel=e=>{e.preventDefault();passLast()};
function commitLast(){
 if(!offer||offer.index<0)return;
 let {index,cards,stack,demo}=offer;offer=null;$('last').close();
 let old=cards[index],pool=demo?deck().filter(x=>!cards.includes(x)):d;
 shuffle(pool,pool.length);let fresh=pool.shift();
 let line=(lastLine+1+Math.floor(Math.random()*(trash.length-(lastLine<0?0:1))))%trash.length;lastLine=line;
 if(!demo){
 ignite(line);hands[0][index]=fresh;odds=equity(hands[0],b);
 put(0,chips[0]);turn=1;acted=true;locked=true;
 say('孤注一擲　'+label(old)+' → '+label(fresh)+'　全下 '+fmt(stack)+'｜'+trash[line]);render();
 }
 let cb=demo?()=>previewTable(index,fresh,line):()=>resume();
 if(!demo&&!$('enabled').checked){cb();return}
 stormDone=cb;
 $('hero').innerHTML='<strong>♠　'+(demo?'試玩':'最終局')+'　／　LAST STAND　♠</strong><h1>孤注一擲</h1><div class="quote">「'+trash[line]+'」</div><div class="cards">'+card(old,'burn')+'<b>⟶</b>'+card(fresh,'fresh')+'</div><div class="stake">ALL IN　'+fmt(stack)+'</div>';
 $('storm').showModal();stormTimer=setTimeout(endStorm,3300)
}
function endStorm(){
 if(!$('storm').open)return;
 clearTimeout(stormTimer);$('storm').close();let cb=stormDone;stormDone=null;if(cb)cb()
}
$('storm').oncancel=e=>{e.preventDefault();endStorm()};

const fmt=n=>n.toLocaleString('en-US'),names=['','高牌','一對','兩對','三條','順子','同花','葫蘆','四條','同花順','皇家同花順'],faces='23456789TJQKA',suits='♠♥♦♣',who=['你','電腦'];
function straight(r){
 let s=new Set(r);if(s.has(14))s.add(1);
 for(let i=14,n=0;i;i--){n=s.has(i)?n+1:0;if(n===5)return i+4}return 0
}
function score(cards){
 let c=Array(15).fill(0),f=[[],[],[],[]],r=[];
 for(let x of cards){let v=x%13+2;c[v]++;f[x/13|0].push(v)}
 for(let i=14;i>=2;i--)if(c[i])r.push(i);
 let flush=f.find(a=>a.length>=5),h=flush&&straight(flush);
 function pack(t,a){let n=t;for(let i=0;i<5;i++)n=n*15+(a[i]||0);return n}
 if(h)return pack(h===14?10:9,[h]);
 let q=r.find(v=>c[v]===4),t=r.find(v=>c[v]===3),p=r.filter(v=>c[v]>=2&&v!==t);
 if(q)return pack(8,[q,r.find(v=>v!==q)]);
 if(t&&p.length)return pack(7,[t,p[0]]);
 if(flush)return pack(6,flush.sort((a,b)=>b-a));
 if(h=straight(r))return pack(5,[h]);
 if(t)return pack(4,[t,...r.filter(v=>v!==t).slice(0,2)]);
 if(p.length>=2)return pack(3,[p[0],p[1],r.find(v=>!p.slice(0,2).includes(v))]);
 if(p.length)return pack(2,[p[0],...r.filter(v=>v!==p[0]).slice(0,3)]);
 return pack(1,r)
}
const type=a=>names[Math.floor(score(a)/15**5)],deck=()=>Array.from({length:52},(_,i)=>i);
function shuffle(d,k){for(let i=0;i<k;i++){let j=i+Math.floor(Math.random()*(d.length-i));[d[i],d[j]]=[d[j],d[i]]}return d}
function equity(a,b){
 let d=deck().filter(x=>!a.includes(x)&&!b.includes(x)),sum=0,n=0;
 function compare(x,y){sum+=x>y?1:x===y?.5:0;n++}
 if(b.length===5){let m=score([...a,...b]);for(let i=0;i<45;i++)for(let j=i+1;j<45;j++)compare(m,score([...b,d[i],d[j]]))}
 else for(let i=0;i<1000;i++){shuffle(d,7-b.length);let board=b.concat(d.slice(2,7-b.length));compare(score(a.concat(board)),score([d[0],d[1],...board]))}
 return sum/n
}
let chips,bets,pot,hands,b,d,turn,acted,last,no,total,record,timer,done,reveal,locked,odds,msg,street;
const phases=['翻牌前','翻牌圈','轉牌圈','河牌圈'],say=s=>{record.push(s);msg=s};
function logs(){$('history').textContent=record.join('\n');$('logbox').showModal();$('history').scrollTop=999999}
const questions=[
 [
  "NBA",
  [
   [
    "誰是 2026 年 NBA 選秀狀元？",
    [
     "AJ Dybantsa",
     "Cooper Flagg",
     "Yixiang Lou"
    ],
    0,
    [
     0
    ]
   ],
   [
    "哪支球隊贏得 2025 年 NBA 總冠軍？",
    [
     "New York Knicks",
     "San Antonio Spurs",
     "Oklahoma City Thunder"
    ],
    2,
    [
     7
    ]
   ],
   [
    "誰獲得 2025–26 賽季 NBA 年度最佳新人？",
    [
     "Cooper Flagg",
     "Dylan Harper",
     "VJ Edgecombe"
    ],
    0,
    [
     1
    ]
   ],
   [
    "誰是 2016 年 NBA 總決賽最有價值球員（FMVP）？",
    [
     "Stephen Curry",
     "LeBron James",
     "Kevin Durant"
    ],
    1,
    [
     2
    ]
   ],
   [
    "依 NBA 官網的國家欄位，下列哪位球員是美國人？",
    [
     "SGA（Shai Gilgeous-Alexander）",
     "Nikola Jokić",
     "Cooper Flagg"
    ],
    2,
    [
     1
    ]
   ]
  ]
 ],
 [
  "MLB",
  [
   [
    "教士隊（Padres）的主場位於哪座城市？",
    [
     "紐約（New York）",
     "聖地牙哥（San Diego）",
     "芝加哥（Chicago）"
    ],
    1,
    [
     8
    ]
   ],
   [
    "MLB 例行賽在沒有延長或提前結束的情況下，原定打幾局？",
    [
     "5 局",
     "7 局",
     "9 局"
    ],
    2,
    [
     9
    ]
   ],
   [
    "棒球比賽中，守備方通常取得幾個出局數後攻守交換？",
    [
     "2 個",
     "3 個",
     "4 個"
    ],
    1,
    [
     10
    ]
   ],
   [
    "打者擊出滿貫全壘打，這一棒共得幾分？",
    [
     "4 分",
     "3 分",
     "1 分"
    ],
    0,
    [
     11
    ]
   ],
   [
    "MLB 的球隊名稱中，哪一隊以紐約為主場？",
    [
     "紅襪（Red Sox）",
     "道奇（Dodgers）",
     "洋基（Yankees）"
    ],
    2,
    [
     12
    ]
   ]
  ]
 ],
 [
  "K-POP",
  [
   [
    "Haewon（海嫄）是哪一個韓國女團的成員？",
    [
     "IVE",
     "NMIXX",
     "aespa"
    ],
    1,
    [
     3
    ]
   ],
   [
    "Beomgyu（崔杋圭）是哪一個韓國男團的成員？",
    [
     "ENHYPEN",
     "SEVENTEEN",
     "TXT（TOMORROW X TOGETHER）"
    ],
    2,
    [
     4
    ]
   ],
   [
    "TXT 的團名全寫是什麼？",
    [
     "TOMORROW X TOGETHER",
     "TIME X TEAM",
     "TODAY X TOMORROW"
    ],
    0,
    [
     13
    ]
   ],
   [
    "TXT 出道時共有幾位成員？",
    [
     "4 位",
     "7 位",
     "5 位"
    ],
    2,
    [
     14
    ]
   ],
   [
    "K-POP 中的「K」代表哪個國家？",
    [
     "加拿大",
     "韓國",
     "肯亞"
    ],
    1,
    [
     15
    ]
   ]
  ]
 ],
 [
  "足球",
  [
   [
    "哪支國家隊贏得 2026 年 FIFA 男子世界盃冠軍？",
    [
     "阿根廷（Argentina）",
     "西班牙（Spain）",
     "英格蘭（England）"
    ],
    1,
    [
     16
    ]
   ],
   [
    "孫興慜（孫行敏）在 2021–22 賽季效力哪支英超球隊？",
    [
     "托特納姆熱刺",
     "曼聯",
     "阿森納"
    ],
    0,
    [
     5
    ]
   ],
   [
    "孫興慜與 Salah 在 2021–22 賽季並列英超進球王，兩人共同獲得哪個獎？",
    [
     "金手套獎",
     "最佳新人獎",
     "金靴獎"
    ],
    2,
    [
     5,
     6
    ]
   ],
   [
    "標準十一人制足球比賽，一隊開賽時有幾名球員在場上（含守門員）？",
    [
     "9 人",
     "11 人",
     "12 人"
    ],
    1,
    [
     17
    ]
   ],
   [
    "英超聯賽中，一支球隊贏下一場比賽可以獲得幾個積分？",
    [
     "3 分",
     "2 分",
     "1 分"
    ],
    0,
    [
     18
    ]
   ]
  ]
 ],
 [
  "C 程式語言",
  [
   [
    "在 C 語言中，哪個函式可用來將格式化文字輸出到螢幕？",
    [
     "scanf()",
     "printf()",
     "strlen()"
    ],
    1,
    [
     19
    ]
   ],
   [
    "在 C 語言中，整數運算式 7 % 3 的結果是多少？",
    [
     "1",
     "2",
     "3"
    ],
    0,
    [
     20
    ]
   ],
   [
    "宣告 int a[5]; 後，第一個元素應該怎麼寫？",
    [
     "a[5]",
     "a[1]",
     "a[0]"
    ],
    2,
    [
     21
    ]
   ],
   [
    "在 C 語言的條件式中，哪一個運算子用來判斷兩個值是否相等？",
    [
     "=",
     "==",
     "!="
    ],
    1,
    [
     22
    ]
   ],
   [
    "在 C 語言中，哪一種型別適合儲存單一英文字母？",
    [
     "char",
     "float",
     "double"
    ],
    0,
    [
     23
    ]
   ]
  ]
 ],
 [
  "中正大學",
  [
   [
    "國立中正大學校本部位於哪個縣市？",
    [
     "嘉義市",
     "嘉義縣",
     "臺南市"
    ],
    1,
    [
     24
    ]
   ],
   [
    "國立中正大學校本部位於哪個鄉鎮？",
    [
     "民雄鄉",
     "大林鎮",
     "水上鄉"
    ],
    0,
    [
     25
    ]
   ],
   [
    "哪一個是國立中正大學的官方網站網域？",
    [
     "nccu.edu.tw",
     "ncku.edu.tw",
     "ccu.edu.tw"
    ],
    2,
    [
     26
    ]
   ],
   [
    "國立中正大學的英文校名是哪一個？",
    [
     "National Chengchi University",
     "National Chung Cheng University",
     "National Cheng Kung University"
    ],
    1,
    [
     27
    ]
   ],
   [
    "國立中正大學校本部的地址位在哪條路上？",
    [
     "大學路",
     "中山路",
     "和平路"
    ],
    0,
    [
     28
    ]
   ]
  ]
 ]
];
const portraits=[{"name":"AJ Dybantsa","author":"imanisvision","link":"https://creativecommons.org/licenses/by/3.0","page":"https://commons.wikimedia.org/wiki/File:AJ_Dybantsa_2024.jpg","license":"CC BY 3.0","src":pokerMedia[0]},{"name":"Cooper Flagg","author":"Hameltion","link":"https://creativecommons.org/publicdomain/zero/1.0/deed.en","page":"https://commons.wikimedia.org/wiki/File:Duke_at_UNC,_Mar_2025,_Flagg.jpg","license":"CC0","src":pokerMedia[1]},{"name":"LeBron James","author":"Erik Drost","link":"https://creativecommons.org/licenses/by/2.0","page":"https://commons.wikimedia.org/wiki/File:LeBron_James_(51959977144)_(cropped2).jpg","license":"CC BY 2.0","src":pokerMedia[2]},{"name":"Haewon","author":"티비텐 TV10","link":"https://creativecommons.org/licenses/by/3.0","page":"https://commons.wikimedia.org/wiki/File:250627_Haewon_(NMIXX)_Airport_Departure.jpg","license":"CC BY 3.0","src":pokerMedia[3]},{"name":"Beomgyu","author":"Dispatch","link":"https://creativecommons.org/licenses/by/3.0","page":"https://commons.wikimedia.org/wiki/File:Beomgyu_at_Soribada_Awards_on_August_23,_2019.png","license":"CC BY 3.0","src":pokerMedia[4]},{"name":"Son Heung-min","author":"Bryan Berlin","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:Son_Heung-min_NYCFC_v_LAFC_17_October_2026-057.jpg","license":"CC BY-SA 4.0","src":pokerMedia[5]},{"name":"Mohamed Salah","author":"Bryan Berlin","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:Mohamed_Salah_Argentina_v_Egypt_7_July_2026-163_(cropped).jpg","license":"CC BY-SA 4.0","src":pokerMedia[6]},{"name":"雷霆主場 · Paycom Center","author":"Quintin Soloviev","license":"CC BY 4.0","link":"https://creativecommons.org/licenses/by/4.0","page":"https://commons.wikimedia.org/wiki/File:Paycom_Center_exterior_aerial_view.jpg","src":pokerMedia[7]},{"name":"教士主場 · Petco Park","author":"Mds08011","license":"CC BY 4.0","link":"https://creativecommons.org/licenses/by/4.0","page":"https://commons.wikimedia.org/wiki/File:Petco_Park_Padres_Game.jpg","src":pokerMedia[8]},{"name":"芬威球場","author":"Dmoore5556","license":"CC BY-SA 4.0","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:Fenway_Park_20-April-2021.jpg","src":pokerMedia[9]},{"name":"捕手準備接球","author":"Rdikeman","license":"CC BY-SA 3.0","link":"https://creativecommons.org/licenses/by-sa/3.0/","page":"https://commons.wikimedia.org/wiki/File:Baseball_catcher.jpg","src":pokerMedia[10]},{"name":"Barry Bonds 揮棒","author":"Kevin Rushforth","license":"CC BY-SA 2.0","link":"https://creativecommons.org/licenses/by-sa/2.0","page":"https://commons.wikimedia.org/wiki/File:20060825_Barry_Bonds_follow_through.jpg","src":pokerMedia[11]},{"name":"洋基球場","author":"vtravelled.com","license":"CC BY 2.0","link":"https://creativecommons.org/licenses/by/2.0","page":"https://commons.wikimedia.org/wiki/File:Yankee_Stadium_overhead_2010.jpg","src":pokerMedia[12]},{"name":"TOMORROW X TOGETHER","author":"K-POPIT 케이팝잇","license":"CC BY 3.0","link":"https://creativecommons.org/licenses/by/3.0","page":"https://commons.wikimedia.org/wiki/File:Tomorrow_X_Together_at_a_Dior_event,_April_18,_2025.png","src":pokerMedia[13]},{"name":"TXT 團體照","author":"티비텐","license":"CC BY 3.0","link":"https://creativecommons.org/licenses/by/3.0","page":"https://commons.wikimedia.org/wiki/File:TXT_at_Dior_Sauvage_campaign_event_(1).jpg","src":pokerMedia[14]},{"name":"首爾 · 德壽宮中和殿","author":"Eunmi Park","license":"CC BY-SA 4.0","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:%EC%A4%91%ED%99%94%EC%A0%84%EC%9D%98_%EB%82%AE.jpg","src":pokerMedia[15]},{"name":"2026 世界盃 · 西班牙對比利時","author":"Alexis Doine","license":"CC0","link":"https://creativecommons.org/publicdomain/zero/1.0/deed.en","page":"https://commons.wikimedia.org/wiki/File:2026_FIFA_World_Cup_Match_98,_Spain_v_Belgium_(3).jpg","src":pokerMedia[16]},{"name":"足球比賽","author":"Rick Dikeman","license":"CC BY-SA 3.0","link":"https://creativecommons.org/licenses/by-sa/3.0/","page":"https://commons.wikimedia.org/wiki/File:Football_in_Bloomington,_Indiana,_1995.jpg","src":pokerMedia[17]},{"name":"老特拉福球場","author":"Arne Müseler from Salzburg, AT","license":"CC BY-SA 2.0","link":"https://creativecommons.org/licenses/by-sa/2.0","page":"https://commons.wikimedia.org/wiki/File:2023_07_31_arne_mueseler_00060-Verbessert-RR_(53106651455).jpg","src":pokerMedia[18]},{"name":"Brian Kernighan 的 Hello World","author":"Brian Kernighan","license":"CC BY-SA 3.0","link":"https://creativecommons.org/licenses/by-sa/3.0","page":"https://commons.wikimedia.org/wiki/File:Hello_World_Brian_Kernighan_1978.jpg","src":pokerMedia[19]},{"name":"科學計算機","author":"Sergei Frolov, Soviet Calculators Collection","license":"Public domain","link":"https://commons.wikimedia.org/wiki/File:FX-77.JPG","page":"https://commons.wikimedia.org/wiki/File:FX-77.JPG","src":pokerMedia[20]},{"name":"DEC VT100 終端機","author":"Gorthmog","license":"CC BY-SA 4.0","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:DEC_VT100_terminal_transparent.png","src":pokerMedia[21]},{"name":"Ken Thompson 與 Dennis Ritchie","author":"作者不詳","license":"Public domain","link":"https://commons.wikimedia.org/wiki/File:Ken_Thompson_and_Dennis_Ritchie--1973.jpg","page":"https://commons.wikimedia.org/wiki/File:Ken_Thompson_and_Dennis_Ritchie--1973.jpg","src":pokerMedia[22]},{"name":"英文字母鍵盤","author":"Karl432","license":"CC BY-SA 4.0","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:Apple_Wireless_Keyboard_(German_QWERTZ_layout)_2012.jpg","src":pokerMedia[23]},{"name":"中正大學校園","author":"Zilupe","license":"Public domain","link":"https://commons.wikimedia.org/wiki/File:ChungChengUniversity_Campus.jpg","page":"https://commons.wikimedia.org/wiki/File:ChungChengUniversity_Campus.jpg","src":pokerMedia[24]},{"name":"中正大學創新路","author":"甲府之虎","license":"Public domain","link":"https://commons.wikimedia.org/wiki/File:A_section_of_Chuangxin_Road_(with_parked_bicycles)_in_National_Chung_Cheng_University,_Taiwan.jpg","page":"https://commons.wikimedia.org/wiki/File:A_section_of_Chuangxin_Road_(with_parked_bicycles)_in_National_Chung_Cheng_University,_Taiwan.jpg","src":pokerMedia[25]},{"name":"中正大學理學院","author":"Wind5537","license":"CC BY-SA 4.0","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:College_of_Science,_National_Chung_Cheng_University.jpg","src":pokerMedia[26]},{"name":"中正大學共同教室","author":"Zimber26","license":"CC BY-SA 4.0","link":"https://creativecommons.org/licenses/by-sa/4.0","page":"https://commons.wikimedia.org/wiki/File:Common_classroom_building,_National_Chung_Cheng_University,_Chiayi,_Taiwan-1.jpg","src":pokerMedia[27]},{"name":"中正大學法學院","author":"Cculawisbast","license":"Public domain","link":"https://commons.wikimedia.org/wiki/File:College_of_law,ccu.jpg","page":"https://commons.wikimedia.org/wiki/File:College_of_law,ccu.jpg","src":pokerMedia[28]}];
function drawTopics(excluded){
 return questions.filter((_,i)=>i!==excluded).map(([name,pool])=>{
   const question=pool[Math.floor(Math.random()*pool.length)];
   return [name,...question]
 })
}

const reward=700;let quizNote="",openingStacks,summary=null,trial=null;
const finalBox=$('finale');
$('settings').oncancel=e=>{if(document.body.classList.contains('lobby'))e.preventDefault()};
function needsQuiz(n,limit,stacks){
 return n===limit&&2*stacks[0]<=stacks[1]-stacks[0]
}
function showFinal(html,style=''){
 finalBox.className=style;finalBox.innerHTML=html;
 if(!finalBox.open)finalBox.showModal();
 finalBox.scrollTop=0
}
function quizOffer(demo=false){
 trial={demo,base:demo?[1500,8500]:chips.slice(),index:0,correct:0,answered:false,phase:'offer'};
 const [a,c]=trial.base,need=Math.floor((c-3*a)/(3*reward))+1;
 showFinal('<div class="kicker">'+(demo?'圖鑑試玩':'最後一局 · 發牌前')+'　／　每科隨機抽一題</div><h2>這是我最後的波紋了</h2>'+tally(a,c)+'<p>答對一題加 <b class="gold">'+reward+'</b>，五題最多加 '+fmt(5*reward)+'。<br>加碼可用於末局下注，答錯不扣分。</p><p class="muted">答對至少 '+need+' 題，若對手跟滿且你全下獲勝，就能反超。<br>保留孤注一擲資格，是否換牌由你決定。</p><button class="wide primary" onclick="beginQuiz()">接受挑戰</button><button onclick="closeQuiz()">'+(demo?'回圖鑑':'略過，直接發牌')+'</button>')
}
function beginQuiz(){
 if(trial?.phase!=='offer')return;
 trial.phase='choose';
 showFinal('<div class="kicker">這是我最後的波紋了　／　六選一</div><h2>挑一個你最有把握的領域</h2><p class="muted">選定後不能更換。</p><div id="domains"></div>');
 questions.forEach(([topic],i)=>{
 const cardBtn=document.createElement('button');
 cardBtn.innerHTML='<small>0'+(i+1)+'</small><b>'+topic+'</b><span>◆</span>';
 cardBtn.onclick=()=>dropTopic(i);$('domains').append(cardBtn)
 })
}
function dropTopic(i){
 if(trial?.phase!=='choose')return;
 trial.phase='twist';trial.list=drawTopics(i);
 const topic=questions[i][0];trial.removed=topic;
 Array.from($('domains').children).forEach((el,j)=>{el.disabled=true;if(j===i)el.classList.add('removed')});
 finalBox.querySelector('h2').textContent='「'+topic+'」出局！';
 finalBox.querySelector('p').textContent='你以為選到的是考題？那是你唯一不用考的！';
 finalBox.insertAdjacentHTML('beforeend','<button id="goFive" class="primary wide">剩下五科，放馬過來 →</button>');
 $('goFive').onclick=()=>{if(trial?.phase==='twist'){trial.phase='quiz';drawQuestion()}}
}
function drawQuestion(){
 const {index,correct}=trial,[topic,prompt,options]=trial.list[index];trial.answered=false;
 showFinal('<div class="row"><span class="kicker">'+topic+'　'+(index+1)+' / 5</span><span class="gold">已加 '+fmt(correct*reward)+'</span></div><div class="meter">'+trial.list.map((_,i)=>'<i class="'+(i<=index?'on':'')+'"></i>').join('')+'</div><small>這是我最後的波紋了　·　每科隨機抽一題</small><h2></h2><div id="answers"></div><p id="feedback" role="status"></p><button class="primary wide" id="nextQ" hidden onclick="nextQuestion()">'+(index===4?'查看加碼':'下一題 →')+'</button>');
 finalBox.querySelector('h2').textContent=prompt;
 options.forEach((text,i)=>{let btn=document.createElement('button');btn.className='option';btn.textContent='ABC'[i]+'　'+text;btn.onclick=()=>answer(i);$('answers').append(btn)})
}
function showFaces(ids){
 if(!ids?.length)return;
 let faces=document.createElement('div');faces.className='faces';
 for(let id of ids){
 const p=portraits[id],fig=document.createElement('figure');
 fig.innerHTML='<img alt="'+p.name+'"><figcaption>'+p.name+'<br><a target="_blank" rel="noopener" href="'+p.page+'">'+p.author+'</a> · <a target="_blank" rel="noopener" href="'+p.link+'">'+p.license+'</a></figcaption>';
 fig.querySelector('img').src=p.src;faces.append(fig)
 }
 $('feedback').after(faces)
}
function answer(i){
 if(trial?.phase!=='quiz'||trial.answered)return;
 trial.answered=true;
 const correct=trial.list[trial.index][3],hit=i===correct;
 if(hit)trial.correct++;
 Array.from($('answers').children).forEach((el,j)=>{el.disabled=true;if(j===correct)el.classList.add('good');else if(i===j)el.classList.add('bad')});
 finalBox.querySelector('.gold').textContent='已加 '+fmt(trial.correct*reward);
 $('feedback').textContent=hit?'答對了！＋700':'答錯了，你選了 '+('ABC'[i])+'。正解是 '+('ABC'[correct])+'，本題不加分。';
 $('feedback').classList.toggle('miss',!hit);showFaces(trial.list[trial.index][4]);$('nextQ').hidden=false;$('nextQ').focus()
}
function nextQuestion(){
 if(trial?.phase!=='quiz'||!trial.answered)return;
 if(++trial.index===trial.list.length)return closeQuiz();
 drawQuestion()
}
function closeQuiz(){
 if(!trial||trial.phase==='paid')return;
 const {demo,base,correct,phase}=trial;
 const bonus=correct*reward;
 trial.phase='paid';
 if(!demo){
 chips[0]=base[0]+bonus;
 quizNote=phase==='offer'?'略過這是我最後的波紋了':'抽掉'+trial.removed+'，末局前答對 '+correct+' / 5 題，已加 '+fmt(bonus);
 record.push(quizNote)
 }
 if(phase==='offer')return proceedLast();
 showFinal('<div class="kicker">'+(demo?'試玩 · 不影響對局':'末局準備')+'</div><h2>答對 '+correct+' / 5 題</h2><b class="gold">原有 '+fmt(base[0])+' ＋ '+fmt(bonus)+'</b>'+tally(base[0]+bonus,base[1])+'<p>這是扣盲注前的籌碼，換牌資格已保留。</p><button class="wide primary" onclick="proceedLast()">'+(demo?'回圖鑑':'開始最後一局 →')+'</button>')
}
function proceedLast(){
 if(trial?.phase!=='paid')return;
 const demo=trial.demo;trial=null;finalBox.close();if(!demo)dealRound()
}
function tally(a,c){
 return '<div class="tally"><div>玩家<b class="'+(a>=c?'gold':'')+'">'+fmt(a)+'</b></div><div>電腦<b class="'+(c>=a?'gold':'')+'">'+fmt(c)+'</b></div></div>'
}
function verdict(a,c){return a===c?'雙方平手':a>c?'玩家獲勝':'電腦獲勝'}
function endPanel(){
 const title=verdict(...chips);
 record.push('對局結束 · '+title+'　'+chips.join(' 對 '));
 $('result').innerHTML='<div class="win"><b class="gold">'+title+'</b>　'+fmt(chips[0])+' 對 '+fmt(chips[1])+'</div><button onclick="revealWinner(summary)">查看結算</button> <button class="primary" onclick="$(\'settings\').showModal()">再玩一次</button>'
}
function revealWinner(data,demo=false){
 const a=data.base[0]+data.bonus,c=data.base[1],title=verdict(a,c);
 showFinal('<div class="kicker">'+(demo?'圖鑑試玩':'對局結算')+'　／　共 '+data.rounds+' 局</div><div class="seal">'+(a===c?'♠':'♛')+'</div><div class="winner">'+title+'</div>'+tally(a,c)+'<p>'+data.hand+'</p>'+(data.detail?'<p class="gold">'+data.detail+'　·　'+fmt(data.base[0])+' ＋ '+fmt(data.bonus)+' ＝ '+fmt(a)+'</p>':'')+(demo?'<button class="primary wide" onclick="finalBox.close()">回圖鑑</button>':'<button class="primary wide" onclick="finalBox.close();$(\'settings\').showModal()">再玩一次</button><button onclick="finalBox.close()">回牌桌</button>'),'score'+($('enabled').checked?' motion':''))
}
finalBox.oncancel=e=>{if(trial)e.preventDefault()};

const SKILL_COST=100,LOSS_PER_POINT=5;
let points=0,usesLeft=0,lossRemainder=0,beforeBlind=0,earned=0,previewPower=false;
function initPower(){
 points=total===1?SKILL_COST:0;usesLeft=total<=5?1:2;lossRemainder=0
}
function settlePower(){
 const loss=Math.max(0,beforeBlind-chips[0]);
 const value=loss+lossRemainder;
 earned=Math.floor(value/LOSS_PER_POINT);lossRemainder=value%LOSS_PER_POINT;points+=earned;
 if(loss)record.push('本局淨輸 '+fmt(loss)+'，技能點 ＋'+earned+'，餘額 '+points)
}
function reason(){
 if(done)return earned?'本局 ＋'+earned+' 點':'本局未獲得點數';
 if(!usesLeft)return '本場次數已用完';
 if(reveal||chips[0]===0)return '攤牌或已全下，無法使用';
 if(street<1)return '翻出三張公共牌後可用';
 if(locked||turn!==0)return '等你行動時使用';
 if(points<SKILL_COST)return '還差 '+(SKILL_COST-points)+' 點';
 return ''
}
function powerBar(){
 let why=reason();
 $('powerText').textContent=fmt(points)+' 點　剩 '+usesLeft+' 次';
 $('charge').value=Math.min(points,SKILL_COST);
 $('powerHint').textContent=why||'重發雙方手牌，不改底池';
 $('powerBtn').disabled=!!why
}
function askPower(demo=false){
 if(!demo&&reason())return;
 previewPower=demo;
 $('powerCards').innerHTML=(demo?[1,18]:hands[0]).map(x=>card(x)).join('');
 $('powerMsg').textContent=(demo?'圖鑑試玩，不扣點。':'使用後剩 '+(points-SKILL_COST)+' 點、'+(usesLeft-1)+' 次。')+'雙方各換兩張新牌，公共牌和下注不變，勝率可能降低。';
 $('yesPower').textContent=demo?'試玩重洗':'消耗 100 點重洗';$('noPower').hidden=false;
 $('powerAsk').showModal()
}
function usePower(){
 if(!$('powerAsk').open)return;
 if($('noPower').hidden){$('powerAsk').close();return}
 if(!previewPower&&reason())return;
 let cards;
 if(previewPower){cards=shuffle(deck().filter(x=>x!==1&&x!==18),2).slice(0,2)}
 else{
 const oldOdds=odds;
 // 從未發牌堆補四張，再將舊底牌洗回牌堆，當次不會重抽。
 shuffle(d,d.length);
 const old=hands.flat();hands=[d.splice(0,2),d.splice(0,2)];d.push(...old);shuffle(d,d.length);
 points-=SKILL_COST;usesLeft--;cards=hands[0];odds=equity(cards,b);previousKind=names.indexOf(type(cards.concat(b)));
 say('乾坤大挪移 · 雙方換牌，消耗 100 點');render();
 $('powerMsg').textContent='勝率 '+(oldOdds*100).toFixed(1)+'% → '+(odds*100).toFixed(1)+'%　·　'+type(cards.concat(b))+'。仍由你行動。'
 }
 if(previewPower)$('powerMsg').textContent='雙方手牌已重發。這是預覽，不影響本局。';
 $('powerCards').innerHTML=cards.map((x,j)=>card(x,$('enabled').checked?'out':'',j*75)).join('');
 $('noPower').hidden=true;$('yesPower').textContent='繼續'
}

let soundContext;
function resultAudio(toggle,audioClip){
let audioBuffer,playingClip,audioVersion=0;

function warmSound(){
 if(!toggle.checked)return;
 try{
 soundContext??=new (window.AudioContext||window.webkitAudioContext)();
 soundContext.resume().catch(()=>{});
 audioBuffer??=soundContext.decodeAudioData(Uint8Array.from(atob(audioClip.split(',')[1]),v=>v.charCodeAt(0)).buffer).then(buffer=>{
 let first=buffer.length;
 for(let i=0;i<buffer.numberOfChannels;i++){
 const samples=buffer.getChannelData(i);
 for(let j=0;j<first;j++)if(Math.abs(samples[j])>.018){first=j;break}
 }
 return {buffer,offset:first===buffer.length?0:Math.max(0,first/buffer.sampleRate-.055)}
 }).catch(()=>null)
 }catch{}
}
function stopClip(){
 audioVersion++;
 if(playingClip){if(playingClip.pause)playingClip.pause();else playingClip.stop();playingClip=null}
}
async function playClip(){
 if(!toggle.checked)return;
 stopClip();const id=audioVersion;
 const clip=await audioBuffer;
 if(id!==audioVersion||!toggle.checked)return;
 if(clip&&soundContext.state==='running'){
 const source=soundContext.createBufferSource(),volume=soundContext.createGain();
 source.buffer=clip.buffer;volume.gain.value=.38;source.connect(volume).connect(soundContext.destination);
 playingClip=source;source.start(0,clip.offset)
 }else{
 playingClip=new Audio(audioClip);playingClip.volume=.38;playingClip.play().catch(()=>{})
 }
}
toggle.onchange=()=>{if(toggle.checked)warmSound();else stopClip()};

return {prepare:warmSound,play:playClip,stop:stopClip}
}
const sounds=[resultAudio($('winOn'),pokerMedia[29]),resultAudio($('soundOn'),pokerMedia[30])];
function start(){sounds.forEach(sound=>sound.prepare());
 $('settings').close();document.body.classList.remove('lobby');$('backTable').hidden=false;$('resetNote').hidden=false;
 pending=null;quizNote="";summary=null;trial=null;clearTimeout(timer);chips=[5000,5000];record=[];no=0;total=+$('count').value;initPower();nextHand()}
function put(i,n){chips[i]-=n;bets[i]+=n;pot+=n}
let previousKind=0;
function nextHand(){sounds.forEach(sound=>sound.stop());
 if(trial)return;
 document.body.classList.remove('duel','respond');
 openingStacks=chips.slice();
 if(needsQuiz(no+1,total,openingStacks))return quizOffer();
 dealRound()
}
function dealRound(){beforeBlind=chips[0];earned=0;
 $('battle').querySelector('strong').textContent='孤注一擲　ALL IN';
 previousKind=0;
 no++;street=0;d=shuffle(deck(),52);hands=[d.splice(0,2),d.splice(0,2)];b=[];bets=[0,0];pot=0;turn=(no-1)%2;last=100;acted=false;done=reveal=false;
 const canSwap=eligible(no,total,...openingStacks);let cap=Math.min(...chips);put(turn,Math.min(50,cap));put(1-turn,Math.min(100,cap));
 say('第 '+no+' 局 · '+who[turn]+'是莊家，已下盲注');odds=equity(hands[0],b);if(canSwap){locked=true;render(true);offerLast()}else if(chips.includes(0))allScene(chips.indexOf(0));else resume(true)
}
function limits(){
 let i=turn,j=1-i,call=Math.max(0,bets[j]-bets[i]),max=Math.min(...chips.map((v,k)=>v+bets[k])),min=Math.min(max,Math.max(...bets)+last);
 return {call,max,min,raise:max>Math.max(...bets)}
}
function resume(fresh=false){
 locked=chips.includes(0)&&bets[0]===bets[1];if(locked)reveal=true;
 render(fresh);
 if(locked)schedule(advance,document.body.classList.contains('duel')?1450:900);
 else if(turn)schedule(ai,document.body.classList.contains('duel')?1400:800)
}
function ai(){
 let r=equity(hands[1],b),{call,max,min,raise}=limits();
 if(r<.25&&call)return act('fold');
 if(r<=.5||!raise)return act('call');
 act('raise',r>.75?max:Math.min(max,Math.max(min,bets[0]+pot)))
}
function act(a,target){
 let i=turn,{call,min,max,raise}=limits();
 if(a==='fold'){say(who[i]+'棄牌');return finish(1-i)}
 if(a==='raise'&&(!raise||!Number.isInteger(target)||target<min||target>max)){$('status').textContent='請輸入 '+min+' ～ '+max+' 的整數';return}
 let n=a==='raise'?target-bets[i]:call;
 if(a==='raise')last=target-bets[1-i];
 put(i,n);say(who[i]+(chips[i]===0?'全下 '+bets[i]:a==='raise'?'加注到 '+target:call?'跟注 '+call:'過牌'));
 if(n)fly(i);
 turn=1-i;
 if(n&&chips[i]===0)return allScene(i);
 if(a==='call'&&acted&&!chips.includes(0)){locked=true;render();schedule(advance,520)}
 else{acted=true;resume()}
}
function advance(){
 if(street===3){let [x,y]=hands.map(h=>score(h.concat(b)));return finish(x===y?-1:x>y?0:1)}
 street++;b.push(...d.splice(0,street===1?3:1));last=100;bets=[0,0];acted=false;turn=no%2;
 say(phases[street]+' · '+b.map(label).join(' '));odds=equity(hands[0],b);
 const cards=hands[0].concat(b),kind=names.indexOf(type(cards)),changed=kind!==previousKind;
 previousKind=kind;
 if(!changed||!$('enabled').checked)return resume();
 locked=true;render();
 schedule(()=>show(kind,bestFive(cards),phases[street]+' · 你的牌型',()=>resume()),street===1?690:490)
}
function finish(w){
 if(done)return;done=locked=true;let fold=msg.endsWith('棄牌');reveal=!fold;
 let desc=fold?msg:'你｜'+type(hands[0].concat(b))+'　電腦｜'+type(hands[1].concat(b));
 let result=w<0?'平手，各得 '+fmt(pot/2):who[w]+'贏得 '+fmt(pot)+' 籌碼';
 if(w<0)chips=chips.map(v=>v+pot/2);else chips[w]+=pot;
 if(w===0||w===1)sounds[w].play();say(desc+' · '+result);settlePower();pot=0;bets=[0,0];render();
 
 let end=no===total||chips.includes(0);
 if(!end){
 $('result').innerHTML='<div class="win"><b class="gold">'+result+'</b>　'+desc+'</div><button class="primary" onclick="nextHand()">下一局 →</button>';return
 }
 summary={hand:'最後一手 · '+desc+' · '+result+(quizNote?'<br>'+quizNote:''),base:chips.slice(),bonus:0,rounds:no};
 
 endPanel();revealWinner(summary)
}
function label(x){return faces[x%13].replace('T','10')+suits[x/13|0]}
function card(x,ani='',delay=0){
 let suit=x/13|0;
 return '<div class="card '+ani+' '+(x==null?'empty':x===-1?'back':suit===1||suit===2?'red':'')+'" style="animation-delay:'+delay+'ms">'+(x==null?'':x===-1?'♠':label(x).slice(0,-1)+'<i>'+suits[suit]+'</i>')+'</div>'
}
function fly(i){let el=document.createElement('span');el.className='chip fly';el.style.setProperty('--y',i?'-120px':'175px');$('arena').append(el);setTimeout(()=>el.remove(),600)}
function render(fresh=false){powerBar();
 document.body.classList.toggle('respond',!done&&!locked&&turn===0&&chips[1]===0);
 $('round').textContent='第 '+no+' / '+total+' 局';$('stage').textContent=phases[street];$('pot').innerHTML='<span class="chip"></span> 底池　'+fmt(pot);
 $('pot').className=!done&&msg.includes('全下')?'pulse':'';
 $('rate').textContent=(100*odds).toFixed(1)+'%';$('kind').textContent=b.length?type(hands[0].concat(b)):hands[0][0]%13===hands[0][1]%13?'口袋對':'待翻牌';
 let old=fresh?0:+$('board').dataset.n||0;
 $('board').innerHTML=Array.from({length:5},(_,i)=>card(b[i],i>=old&&i<b.length?'flip':'',Math.max(0,i-old)*100)).join('');$('board').dataset.n=b.length;
 for(let i=0;i<2;i++){
 let e=$(i?'bot':'me');e.className='seat '+(!locked&&turn===i?'active':'');
 let flip=i&&reveal&&e.querySelector('.back');
 e.innerHTML='<div class="name"><span class="avatar">'+(i?'♞':'♠')+'</span>'+who[i]+' <b>'+fmt(chips[i])+'</b>'+(i===(no-1)%2?'<span class="dealer">D</span>':'')+'<small>'+(bets[i]?'已押 '+fmt(bets[i]):'')+'</small></div><div class="cards">'+hands[i].map((x,j)=>card(i&&!reveal?-1:x,fresh?'deal':flip?'flip':'',fresh?j*120:0)).join('')+'</div>'
 }
 $('play').hidden=done;$('result').hidden=!done;
 let {call,min,max,raise}=limits(),busy=locked||turn===1;
 $('status').textContent=msg+'　'+(locked?'':turn?'電腦思考中…':'輪到你');
 $('call').textContent=busy?'跟注':call?'跟注 '+fmt(call):'過牌';
 for(let id of ['call','fold','all','raise','slider','amount'])$(id).disabled=busy||(!raise&&!['call','fold'].includes(id));
 $('all').textContent=!busy&&max<chips[0]+bets[0]?'押至上限':'全下';
 for(let id of ['amount','slider']){let e=$(id);e.min=min;e.max=max;e.value=min}
}
$('slider').oninput=()=> $('amount').value=$('slider').value;
$('amount').oninput=()=> $('slider').value=$('amount').value;
$('fold').onclick=()=>act('fold');$('call').onclick=()=>act('call');$('raise').onclick=()=>act('raise',+$('amount').value);$('all').onclick=()=>act('raise',limits().max);
const themes='無 星光 共鳴 雙重斬擊 雷擊 能量波 花色風暴 冰火融合 隕石墜落 神龍降臨 王者降臨 烈焰全下 雷神全下 死亡賭局 黑洞全下 金幣風暴 武士拔刀 雙方全下'.split(' ');
const palette='fff ffe59a ff93c6 bbdcff 88caff 5dffcf ff809a ff954c ff634a 58ffd4 ffd36b ff7138 70bcff b891ff c18aff ffd35e ffa29a ffc887'.split(' ').map(x=>'#'+x);
const samples=['','As Kd 9c 6h 3s','Qs Qd Ac 8h 4s','Ks Kd 7c 7h As','Js Jd Jc Ah 9s','5s 6d 7c 8h 9s','Ah Jh 8h 5h 2h','Ts Td Tc 4h 4s','9s 9d 9c 9h As','5c 6c 7c 8c 9c','Ts Js Qs Ks As'];
function bestFive(a){
 let goal=score(a);
 for(let i=a.length===5?5:0;i<6;i++)for(let j=a.length<7?6:i+1;j<7;j++){
 let v=a.filter((_,k)=>k!==i&&k!==j);
 if(v.length!==5||score(v)!==goal)continue;
 let t=names.indexOf(type(v)),freq=x=>v.filter(z=>z%13===x%13).length;
 let rank=x=>x%13===12&&v.some(z=>z%13===0)?-1:x%13;
 return v.sort((x,y)=>[5,9,10].includes(t)?rank(x)-rank(y):freq(y)-freq(x)||y%13-x%13)
 }}
let pending=null,frame,deadline,afterFx,lastStyle=0;
function schedule(fn,ms){timer=setTimeout(()=>{if($('gallery').open||$('fx').open)pending=fn;else fn()},ms)}
function unpause(){if(pending&&!$('gallery').open&&!$('fx').open){let f=pending;pending=null;schedule(f,240)}}
$('gallery').onclose=unpause;
function stopFx(){
 cancelAnimationFrame(frame);clearTimeout(deadline);$('fx').close();let cb=afterFx;afterFx=null;if(cb)cb();unpause()
}
$('fx').oncancel=e=>{e.preventDefault();stopFx()};
function preview(k){show(k,k<=10?samples[k].split(' ').map(s=>faces.indexOf(s[0])+13*'shdc'.indexOf(s[1])):[],'圖鑑預覽')}
for(let k=1;k<=17;k++)$(k<=10?'showHands':'showAll').insertAdjacentHTML('beforeend','<button onclick="preview('+k+')" style="color:'+palette[k]+'">'+(names[k]||themes[k])+'<span>'+(names[k]?themes[k]:k===17?'VS':'ALL IN')+'</span></button>');
function allScene(i){
 let k=11+Math.floor(Math.random()*6);if(k===lastStyle)k=k===16?11:k+1;lastStyle=k;
 const both=chips.every(v=>!v),line=(lastLine+1+Math.floor(Math.random()*7))%8;lastLine=line;
 const title=both?'雙方全下':who[i]+'全下';
 ignite(line);$('battle').querySelector('strong').textContent=title+'　ALL IN';
 locked=true;render();show(both?17:k,[],title,()=>resume(),{quote:trash[line],amount:bets[i]})
}
function show(k,v,caption,cb,dramatic){
 if(!$('gallery').open&&!$('enabled').checked){if(cb)cb();return}
 let fx=$('fx'),scene=$('scene'),canvas=$('paint'),ctx=canvas.getContext('2d'),ink=palette[k],suit=k===6?suits[v[0]/13|0]:'✦';
 let ms=[0,1550,1650,1700,1800,1900,2000,2150,2400,2800,3200][k]||1850;
 let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 scene.className=k<=10?'handfx'+(k>=9?' long':''):'';afterFx=cb;fx.classList.toggle('pair',k===2);scene.style.removeProperty('opacity');scene.style.removeProperty('transform');fx.showModal();scene.style.setProperty('--ink',ink);
 let symbol=['','','','','','','','','','龍','♛','♨','ϟ','☠','◉','♠','⚔',''];
 let title=names[k]||(k===17?'VS':'ALL IN');
 scene.innerHTML='<div class="sigil">'+symbol[k]+'</div><strong>'+caption+'　·　'+themes[k]+'</strong><h1>'+title+'</h1><div class="cards">'+v.map((x,i)=>card(x,i<([0,1,2,4,3,5,5,5,4,5,5][k])?'lit':'',i*56)).join('')+'</div>'+(k===17?'<b>你　 ALL IN　 ×　 ALL IN　 電腦</b>':'');
 scene.classList.toggle('showdown',k>=11);
 if(k>=11){
 let q=dramatic?.quote||trash[k-11];
 scene.insertAdjacentHTML('beforeend','<div class="quote">「'+q+'」</div><div class="stake">'+(dramatic?'本輪投入　'+fmt(dramatic.amount):'ALL IN　／　試玩')+'</div>');
 ms=2350
 }
 if(k<=10&&!$('gallery').open)ms=Math.min(1650,1050+k*65);
 if(reduced)ms=900;
 deadline=setTimeout(stopFx,ms);if(k===2){fx.style.setProperty('--duration',ms+'ms');return}
 let W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio,1.25,Math.sqrt(820000/(W*H))),R=Math.min(W,H)*.45;
 canvas.width=W*dpr;canvas.height=H*dpr;ctx.scale(dpr,dpr);ctx.translate(W/2,H/2);
 let TAU=2*Math.PI,seed=Math.random()*6,random=n=>Math.abs(Math.sin(n*73.1+seed)*999)%1;
 function line(path,color,width){ctx.beginPath();for(let [x,y] of path)ctx.lineTo(x,y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 function dot(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=c;ctx.fill()}
 
 function draw(now){
 
 
 let p=reduced?.52:Math.min(1,(now-started)/ms),a=p*TAU;
 ctx.clearRect(-W/2,-H/2,W,H);ctx.globalAlpha=1;
 if(k>10){let glow=ctx.createRadialGradient(0,0,0,0,0,R*1.25);glow.addColorStop(0,ink+'55');glow.addColorStop(1,ink+'00');ctx.fillStyle=glow;ctx.fillRect(-W/2,-H/2,W,H);}
 scene.style.opacity=Math.min(1,p*9,(1-p)*8);scene.style.transform='translateY(-50%) scale('+(k<=10?1-Math.max(0,.19-p):1+Math.max(0,.19-p)*2)+')';
 if(k<=10){
 let X=W/2,Y=H/2,D=Math.hypot(X,Y),m=Math.min(W,H),sin=Math.sin,cos=Math.cos;
 ctx.save();
 const base=ctx.createLinearGradient(-X,-Y,X,Y);
 base.addColorStop(0,(k===7?'#28bfff':ink)+'88');base.addColorStop(.45,'#070a19');base.addColorStop(1,ink+'80');
 ctx.fillStyle=base;ctx.fillRect(-X,-Y,W,H);
 ctx.globalCompositeOperation='source-over';
 function beam(x,y,u,v,size,col){
 let g=col+'aa';
 ctx.strokeStyle=g;ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
 }
 for(let j=0;j<48;j++){
 let angle=TAU*random(j)+a*.035,t=(random(j+99)+p*1.7)%1;
 let x=cos(angle)*D,y=sin(angle)*D;
 ctx.globalAlpha=.05+.16*t;beam(x*t*.32,y*t*.32,x*t*1.3,y*t*1.3,j%7===0?9:1.4,ink)
 }
 ctx.globalAlpha=.8;
 if(k===1||k===10){
 for(let j=0;j<38;j++){
 let x=(random(j)-.5)*W,y=((random(j+45)+p*.45)%1-.5)*H,r=m*(.02+.065*random(j+22))*(.7+.3*sin(a*2+j));
 beam(x,y-r*2,x,y,3,ink);beam(x,y+r*2,x,y,3,ink);beam(x-r,y,x,y,2,ink);beam(x+r,y,x,y,2,ink);dot(x,y,3,'white')
 }
 if(k===10)for(let i=-8;i<=8;i++){
 ctx.globalAlpha=.25+.2*sin(a+i);beam(i*W/15,-Y,i*W/13,Y,W*.036,ink)
 }
 }
 if(k===7){
 for(let side of [-1,1])for(let j=0;j<8;j++){
 let r=(p*1.4+j/8)%1;ctx.globalAlpha=(1-r)*.84;ctx.strokeStyle=side<0?(k===7?'#51ccff':'#b996ff'):ink;
 ctx.lineWidth=j%3?2:8;ctx.beginPath();ctx.ellipse(side*X*.77,side*Y*.35,W*r,H*r,0,0,TAU);ctx.stroke()
 }
 }
 if(k===3||k===8){
 for(let j=0;j<(k===3?6:14);j++){
 let side=k===3&&j%2?-1:1,t=(p*2+j*.166)%1;
 let x=k===3?X*side*(2.8*t-1.4):W*(random(j)-.5)+X*(.5-t),y=Y*(2.8*t-1.4);
 let dx=k===3?X*side:-X*.36;
 ctx.globalAlpha=.42;beam(x-dx,y-Y,x,y,22,ink);ctx.globalAlpha=1;beam(x-dx,y-Y,x,y,3,ink);
 if(k===8)dot(x,y,5+random(j)*12,'#ffdf8e')
 }}
 if(k===4){
 for(let s of [-1,1])for(let j=0;j<3;j++){
 let path=Array.from({length:29},(_,i)=>[s*X*(.65+.24*sin(i*.2+j*2+a)+.32*(random(i+j+Math.floor(p*7))-.5)),Y*(i/14-1)]);
 line(path,ink+'44',14);line(path,'#ebfcff',2)
 }}
 if(k===5||k===9){
 for(let s of [-1,1])for(let j=0;j<10;j++){
 let path=Array.from({length:65},(_,i)=>[W*(i/64-.5),s*Y*(.67+.22*sin(i*.125+a*s+j*.08)+.015*j+.09*cos(i*.24-a))]);
 ctx.globalAlpha=.25+.5*j/15;line(path,j===9?'#ffffff':ink,j===9?3:1.3)
 }}
 if(k===6){
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(let j=0;j<18;j++){
 ctx.save();ctx.translate((j%2?1:-1)*X*(.71+.2*sin(a+j)),Y*((j/9+p*1.5)%2-1));ctx.rotate(a+j);ctx.font='bold '+m*(.08+.14*random(j))+'px Georgia';ctx.fillStyle=ink;ctx.globalAlpha=.5;ctx.fillText(suit,0,0);ctx.restore()
 }}
 ctx.restore()
 }
 ctx.globalCompositeOperation='source-over';
 for(let i=0;i<68;i++){
 let u=random(i),z=random(i+130),t=(p+z)%1,ang=u*TAU,rad=R*t*1.6,x=rad*Math.cos(ang),y=rad*Math.sin(ang),c=ink;
 ctx.globalAlpha=Math.sin(Math.PI*t)*.85;
 if(k===6||k===15||k===1){ctx.fillStyle=c;ctx.font=(12+26*z)+'px Georgia';ctx.fillText(k===15?'●':suit,(u-.5)*W,(t-.5)*H);continue}
 if(k===11||k===13){x=(u-.5)*W+22*Math.sin(a*2+i);y=H*(.55-t);if(k===13){dot(x,y,R*.15,ink+'18');continue}}
 if(k===14){let r=k===14?(1-t)*R*1.4:R*.33;let f=ang+a*1.6;x=r*Math.cos(f)+(k===2?(i%2?1:-1)*R*.38:0);y=r*Math.sin(f)}
 if(k===7||k===17){let side=i%2?1:-1;c=side>0?'#ff7134':'#54cbff';x=side*R*(1.35-t)*Math.cos(k===7?a:0);y=(u-.5)*R*.75+side*R*(1.35-t)*Math.sin(k===7?a:0)}
 dot(x,y,1+3*z,c)
 }
 ctx.globalAlpha=.85;ctx.shadowColor=ink;ctx.shadowBlur=0;
 if([3,16,8].includes(k))for(let j=0;j<(k===8?4:2);j++){
 let t=Math.min(1,Math.max(0,p*2.6-j*.23)),x=k===8?(j-1.5)*R*.43:0,y=R*(t*2-1),dx=(j%2?1:-1)*R;
 if(k===8){line([[x+R*.5,y-R],[x,y]],ink,6);dot(x,y,16,'#fff')}
 else line([[-dx,-R*.66],[dx*(2*t-1),y*.66]],j?'white':ink,5)
 }
 if(k===4||k===12)for(let j=-1;j<2;j++){let path=Array.from({length:17},(_,i)=>[j*R*.55+(random(i+Math.floor(p*10)+j)-.5)*R*.32,H*(-.5+i*.04)]);line(path,ink,5);line(path,'white',1.6)}
 if(k===5||k===9)for(let j=0;j<5;j++){
 let path=Array.from({length:81},(_,i)=>[W*(i/80-.5),R*(.35*Math.sin(i*.13-a*1.6+j*.13)+.04*j)]);
 line(path,k===9&&j===2?'#ffdf85':ink,2);
 if(k===9&&j===2){for(let i=0;i<80;i+=2)dot(...path[i],5+i*.1,ink+'55');let [x,y]=path[Math.floor(80*p)];dot(x,y,18,ink);line([[x-32,y-32],[x,y],[x-35,y+20]],'#ffe49a',4);dot(x+7,y-4,4,'white')}
 }
 if(k===10||k===17||k===14)for(let j=1;j<=3;j++){ctx.beginPath();ctx.arc(0,0,R*(.35+j*.14+.07*Math.sin(a)),0,TAU);ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.stroke()}
  ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over';
 
 if(!reduced&&p<1)frame=requestAnimationFrame(draw)
 }
 let started=performance.now();draw(started)
}




for(let i=1;i<=10;i++)$('count').add(new Option(i+' 局',i));$('count').value=5;function ignite(line){
 document.body.classList.add('duel');
 $('taunt').textContent='「'+trash[line]+'」';
 if(!$('heat').childElementCount)for(let i=0;i<28;i++){
 const spark=document.createElement('i');
 spark.style.left=(i*37%100)+'%';spark.style.animationDuration=(4+i%5)+'s';spark.style.animationDelay=-(i*.71)+'s';
 $('heat').append(spark)
 }
}
function previewTable(index,fresh,line){
 let dlg=$('tableDemo');
 dlg.querySelector('iframe').src=location.href.split('#')[0]+'#duel-'+index+'-'+fresh+'-'+line;
 dlg.showModal()
}
$('tableDemo').onclose=()=>$('tableDemo').querySelector('iframe').removeAttribute('src');
function sampleTable(index,fresh,line){
 document.body.classList.add('sample');ignite(line);
 no=total=5;turn=1;last=100;acted=true;done=false;locked=true;reveal=true;record=[];
 chips=[0,5000];bets=[2500,2500];pot=5000;street=0;b=[];
 let pair=[12,13];pair[index]=fresh;
 d=shuffle(deck().filter(x=>![12,13,fresh].includes(x)),49);
 hands=[pair,d.splice(0,2)];
 function dealSample(){
 if(street<3){street++;b.push(...d.splice(0,street===1?3:1));bets=[0,0]}
 odds=equity(pair,b);msg='試玩 · 電腦已跟注，雙方攤牌';render();
 if(street<3)setTimeout(dealSample,1500)
 }
 odds=equity(pair,b);msg='試玩 · 電腦已跟注，雙方攤牌';render(true);setTimeout(dealSample,1200)
}
const sampleRoute=location.hash.match(/^#duel-([01])-(\d{1,2})-([0-7])$/);
if(window.self!==window.top&&sampleRoute&&+sampleRoute[2]<52)sampleTable(...sampleRoute.slice(1).map(Number));else {document.body.classList.add('lobby');$('settings').showModal()}

