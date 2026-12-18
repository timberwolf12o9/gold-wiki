
(function(){
var root=document.body.getAttribute('data-root')||'';
var built=+document.body.getAttribute('data-built')||0;
// ---- tooltips on anything with data-tip
var tip=document.createElement('div');tip.className='tip';document.body.appendChild(tip);
document.addEventListener('mouseover',function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tip.style.display='none';return;}
 tip.textContent=t.getAttribute('data-tip');tip.style.display='block';});
document.addEventListener('mousemove',function(e){if(tip.style.display!=='block')return;var x=e.clientX+14,y=e.clientY+14;
 var w=tip.offsetWidth,h=tip.offsetHeight;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y+h>innerHeight-8)y=e.clientY-h-14;tip.style.left=x+'px';tip.style.top=y+'px';});
// ---- menu on small screens
var mb=document.querySelector('.menu-btn'),side=document.querySelector('nav.side');
if(mb)mb.onclick=function(){side.classList.toggle('open');};
// ---- freshness: how old the data is, and a newer build
var fr=document.querySelector('.fresh');
function ago(s){s=Math.max(0,s);if(s<90)return 'just now';var m=Math.round(s/60);if(m<60)return m+' min ago';var h=Math.round(m/6)/10;if(h<36)return h+' h ago';return Math.round(h/24)+' days ago';}
function paint(){if(!fr||!built)return;var age=Date.now()/1000-built;fr.querySelector('.txt').textContent='Updated '+ago(age);
 fr.classList.toggle('old',age>3*3600&&age<=12*3600);fr.classList.toggle('stale',age>12*3600);
 fr.title=age>3*3600?'The data has not been refreshed for a while. It updates every hour while the owner\'s PC is on.':'The site rebuilds itself every hour from the live data.';}
function check(){fetch(root+'version.json?'+Date.now(),{cache:'no-store'}).then(function(r){return r.json();}).then(function(v){
 if(v&&v.built>built+60&&!fr.querySelector('button')){var b=document.createElement('button');b.textContent='Newer data: reload';b.onclick=function(){location.reload();};fr.appendChild(b);}
}).catch(function(){});}
paint();setInterval(paint,30000);setInterval(check,300000);
// ---- search
var box=document.querySelector('.search input'),res=document.querySelector('.results'),idx=null,sel=-1;
function load(cb){if(idx)return cb();var s=document.createElement('script');s.src=root+'search.js?'+built;s.onload=function(){idx=window.WIKI_INDEX||[];cb();};document.head.appendChild(s);}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function run(){var q=box.value.trim().toLowerCase();sel=-1;if(!q){res.classList.remove('on');return;}
 var words=q.split(/\s+/),out=[];
 for(var i=0;i<idx.length;i++){var d=idx[i],t=d.t.toLowerCase(),x=(d.x||'').toLowerCase(),sc=0,ok=true;
  for(var j=0;j<words.length;j++){var w=words[j];var a=t.indexOf(w),b=x.indexOf(w);if(a<0&&b<0){ok=false;break;}sc+=(a===0?30:a>0?18:0)+(b>=0?4:0);}
  if(ok){sc+=(d.w||0);out.push([sc,d]);}}
 out.sort(function(a,b){return b[0]-a[0];});out=out.slice(0,14);
 res.innerHTML=out.length?out.map(function(o){var d=o[1],x=d.x||'',p=x.toLowerCase().indexOf(words[0]),snip=p>60?'… '+x.substr(p-50,150):x.substr(0,150);
  return '<a href="'+root+d.u+'"><em>'+esc(d.s)+'</em><b>'+esc(d.t)+'</b><span>'+esc(snip)+'</span></a>';}).join(''):'<div class="none">Nothing found for “'+esc(q)+'”.</div>';
 res.classList.add('on');}
if(box){box.addEventListener('focus',function(){load(function(){});});
 box.addEventListener('input',function(){load(run);});
 box.addEventListener('keydown',function(e){var as=res.querySelectorAll('a');if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,Math.min(as.length-1,sel+(e.key==='ArrowDown'?1:-1)));
  as.forEach(function(a,i){a.classList.toggle('sel',i===sel);});}else if(e.key==='Enter'){var a=as[sel<0?0:sel];if(a)location.href=a.href;}else if(e.key==='Escape'){res.classList.remove('on');box.blur();}});
 document.addEventListener('click',function(e){if(!e.target.closest('.search'))res.classList.remove('on');});
 document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement.tagName!=='INPUT'){e.preventDefault();box.focus();}});}
// ---- table filter boxes: <input data-filter="tableId">
document.querySelectorAll('input[data-filter]').forEach(function(inp){var t=document.getElementById(inp.getAttribute('data-filter'));
 inp.addEventListener('input',function(){var q=inp.value.toLowerCase();var rows=t.querySelectorAll('tbody tr');if(!rows.length)rows=t.querySelectorAll('.entry');
 rows.forEach(function(tr){tr.style.display=tr.textContent.toLowerCase().indexOf(q)>=0?'':'none';});});
 var qp=new URLSearchParams(location.search).get('q');if(qp){inp.value=qp;inp.dispatchEvent(new Event('input'));}});
// ---- sortable tables: <th data-s="n|t">
document.querySelectorAll('table.t th[data-s]').forEach(function(th){th.addEventListener('click',function(){var tb=th.closest('table').tBodies[0],i=[].indexOf.call(th.parentNode.children,th),num=th.getAttribute('data-s')==='n';
 var dir=th.getAttribute('data-dir')==='d'?1:-1;th.setAttribute('data-dir',dir===1?'a':'d');
 var rows=[].slice.call(tb.rows).filter(function(r){return !r.classList.contains('tot');});
 rows.sort(function(a,b){var x=a.cells[i].getAttribute('data-v')||a.cells[i].textContent,y=b.cells[i].getAttribute('data-v')||b.cells[i].textContent;
  if(num){x=parseFloat(x.replace(/[^0-9.\-]/g,''))||0;y=parseFloat(y.replace(/[^0-9.\-]/g,''))||0;return (x-y)*dir;}return x.localeCompare(y)*dir;});
 rows.forEach(function(r){tb.appendChild(r);});});});
// ---- chip filters: <div class="filter" data-chips="containerId"> buttons with data-cat; items with data-cat="a b"
document.querySelectorAll('[data-chips]').forEach(function(bar){var box=document.getElementById(bar.getAttribute('data-chips'));
 bar.querySelectorAll('.chip').forEach(function(ch){ch.addEventListener('click',function(){bar.querySelectorAll('.chip').forEach(function(c){c.classList.remove('on');});ch.classList.add('on');
  var cat=ch.getAttribute('data-cat');box.querySelectorAll('[data-cat]').forEach(function(it){it.style.display=(cat==='all'||(' '+it.getAttribute('data-cat')+' ').indexOf(' '+cat+' ')>=0)?'':'none';});});});});
})();

window.Cohort=(function(){
var NS='http://www.w3.org/2000/svg',COL={sold:'#257de0',profit:'#00b894',f1:'#f47230',f2:'#b8480f',wait:'#c3c9d1',dep:'#ec4647'};
function el(p,n,a,t){var x=document.createElementNS(NS,n);for(var k in a)x.setAttribute(k,a[k]);if(t!=null)x.textContent=t;p.appendChild(x);return x;}
function g(v){if(Math.abs(v)<0.005)return '0g';var a=Math.abs(v),s=a>=100?Math.round(a).toLocaleString():a>=10?a.toFixed(1):a.toFixed(2);return (v<0?'−':'')+s+'g';}
function n(v){return Math.round(v).toLocaleString();}
function nice(lo,hi){if(hi===lo)hi=lo+1;var raw=(hi-lo)/4,m=Math.pow(10,Math.floor(Math.log10(raw))),st=[1,2,2.5,5,10].map(function(k){return k*m;}).filter(function(k){return k>=raw;})[0];
 var a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st,o=[];for(var v=a;v<=b+st/2;v+=st)o.push(+v.toFixed(6));return o;}
function date(d,k){var x=new Date(d+'T12:00:00');x.setDate(x.getDate()+k);return x.toLocaleDateString('en-GB',{day:'numeric',month:'short'});}
// r = [k, sold_n, sold_cost, sold_net, f1_n, f1_cost, f2_n, f2_cost, w_n, w_cost, dep]
function parts(r,mode){if(mode==='pieces')return [['sold',r[1]],['f2',r[6]],['f1',r[4]],['wait',r[8]]];
 var cost=Math.min(r[2],r[3]),prof=r[3]-r[2];return [['sold',r[2]+Math.min(0,prof)],['profit',Math.max(0,prof)],['f2',r[7]],['f1',r[5]],['wait',r[9]]];}
function say(c,r){var prof=r[3]-r[2];return 'Day '+r[0]+' ('+date(c.day,r[0])+')\n'+
 'Sold: '+n(r[1])+' pieces for '+g(r[3])+' (paid '+g(r[2])+', profit '+g(prof)+')\n'+
 'Failed 2+ times, back on sale: '+n(r[6])+' ('+g(r[7])+' paid)\nFailed once, back on sale: '+n(r[4])+' ('+g(r[5])+' paid)\n'+
 'Listed, not failed yet: '+n(r[8])+' ('+g(r[9])+' paid)\nDeposits lost so far: '+g(r[10]);}
function detail(box,c,mode,cur){box.innerHTML='';var W=900,H=310,L=60,R=14,T=16,B=36,rows=c.d,N=rows.length;
 var tops=rows.map(function(r){return parts(r,mode).reduce(function(a,p){return a+p[1];},0);});
 var hi=Math.max.apply(null,tops.concat([mode==='pieces'?c.n:c.cost])),lo=mode==='pieces'?0:-Math.max.apply(null,rows.map(function(r){return r[10];}));
 var tk=nice(lo,hi);lo=tk[0];hi=tk[tk.length-1];var y=function(v){return T+(H-T-B)*(hi-v)/((hi-lo)||1);};
 var svg=el(box,'svg',{viewBox:'0 0 '+W+' '+H,role:'img'}),bw=Math.min(110,(W-L-R)/N);
 tk.forEach(function(t){el(svg,'line',{'class':'grid',x1:L,x2:W-R,y1:y(t),y2:y(t)});el(svg,'text',{'class':'ax',x:L-7,y:y(t)+4,'text-anchor':'end'},mode==='pieces'?n(t):g(t));});
 rows.forEach(function(r,i){var x=L+i*bw,acc=0;
  parts(r,mode).forEach(function(p){if(p[1]<=0)return;var y0=y(acc),y1=y(acc+p[1]);el(svg,'rect',{x:x+1,y:y1,width:Math.max(1,bw-2),height:Math.max(0.5,y0-y1-(acc>0?0:0)),fill:COL[p[0]],stroke:'#fff','stroke-width':acc>0?1:0});acc+=p[1];});
  if(mode!=='pieces'&&r[10]>0)el(svg,'rect',{x:x+1,y:y(0),width:Math.max(1,bw-2),height:y(-r[10])-y(0),fill:COL.dep});
  if(i===cur)el(svg,'rect',{x:x,y:T-4,width:bw,height:H-T-B+8,fill:'none',stroke:'#191919','stroke-width':1.5,rx:3});
  var lab=N<=16||i%Math.ceil(N/14)===0;if(lab)el(svg,'text',{'class':'ax',x:x+bw/2,y:H-20,'text-anchor':'middle'},'Day '+r[0]);
  if(lab)el(svg,'text',{'class':'ax',x:x+bw/2,y:H-7,'text-anchor':'middle'},date(c.day,r[0]));
  el(svg,'rect',{'class':'hit',x:x,y:T,width:bw,height:H-T-B,'data-tip':say(c,r),'data-k':i});});
 var ref=mode==='pieces'?c.n:c.cost;el(svg,'line',{x1:L,x2:L+N*bw,y1:y(ref),y2:y(ref),stroke:'#191919','stroke-dasharray':'5 4','stroke-width':1.2});
 el(svg,'text',{'class':'lbl',x:L+N*bw+6>W-60?W-R:L+N*bw+6,y:y(ref)-5,'text-anchor':L+N*bw+6>W-60?'end':'start'},mode==='pieces'?n(c.n)+' bought':g(c.cost)+' paid');
 el(svg,'line',{'class':'base',x1:L,x2:W-R,y1:y(0),y2:y(0)});return svg;}
function strip(box,c,r,mode){var mx=Math.max.apply(null,c.d.map(function(q){return parts(q,mode).reduce(function(a,p){return a+p[1];},0);}).concat([mode==='pieces'?c.n:c.cost]));
 var ps=parts(r,mode),h='<div style="display:flex;height:34px;border-radius:6px;overflow:hidden;background:#f3f5f7">';
 var NAMES={sold:'Sold (paid)',profit:'Profit on sold',f2:'Failed 2+, back on sale',f1:'Failed once, back on sale',wait:'Listed, not failed yet'};
 ps.forEach(function(p){if(p[1]<=0)return;var w=100*p[1]/mx;h+='<div data-tip="'+NAMES[p[0]]+': '+(mode==='pieces'?n(p[1])+' pieces':g(p[1]))+'" style="width:'+w+'%;background:'+COL[p[0]]+';border-right:2px solid #fff;color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap">'+(w>7?(mode==='pieces'?n(p[1]):g(p[1])):'')+'</div>';});
 h+='</div>';if(mode!=='pieces'&&r[10]>0){var w=100*r[10]/mx;h+='<div style="display:flex;margin-top:3px"><div data-tip="Deposits lost so far: '+g(r[10])+'" style="width:'+Math.max(w,.5)+'%;height:12px;background:'+COL.dep+';border-radius:3px"></div><span style="font-size:12px;color:#b32122;margin-left:6px">'+g(r[10])+' deposits lost</span></div>';}
 box.innerHTML=h;}
function ribbons(box,list,pick,sel){var mx=Math.max.apply(null,list.map(function(c){var r=c.d[c.d.length-1];return Math.max(c.cost,r[3]+r[5]+r[7]+r[9]);}));
 var h='';list.slice().reverse().forEach(function(c){var r=c.d[c.d.length-1],sc=function(v){return 100*v/mx;},prof=r[3]-r[2],net=prof-r[10];
  h+='<div class="rib'+(c.day===sel?' on':'')+'" data-day="'+c.day+'"><div class="rl"><b>'+date(c.day,0)+'</b><span>'+n(c.n)+' pieces, '+g(c.cost)+'</span></div><div class="rb">'+
  '<div class="rbar">'+[['sold',r[2]+Math.min(0,prof)],['profit',Math.max(0,prof)],['f2',r[7]],['f1',r[5]],['wait',r[9]]].map(function(p){return p[1]>0?'<i style="width:'+sc(p[1])+'%;background:'+COL[p[0]]+'"></i>':'';}).join('')+'</div>'+
  (r[10]>0?'<div class="rdep" style="width:'+sc(r[10])+'%"></div>':'')+'</div><div class="rr"><b class="'+(net>=0?'up':'down')+'">'+(net>=0?'+':'')+g(net)+'</b><span>'+Math.round(100*r[1]/c.n)+'% sold</span></div></div>';});
 box.innerHTML=h;box.querySelectorAll('.rib').forEach(function(x){var c=list.filter(function(q){return q.day===x.getAttribute('data-day');})[0],r=c.d[c.d.length-1];
  x.setAttribute('data-tip',say(c,r).replace(/^Day \d+ \([^)]*\)/,'Bought '+date(c.day,0)+', as of today'));x.onclick=function(){pick(c.day);};});}
function app(root,list,start){var pick0=list.filter(function(c){return c.d.length>=4;});var st={day:start||(pick0.length?pick0[pick0.length-1]:list[list.length-1]).day,mode:'gold',k:null,timer:null};
 var q=function(s){return root.querySelector(s);};
 function cur(){return list.filter(function(c){return c.day===st.day;})[0];}
 function draw(){var c=cur();if(st.k===null||st.k>=c.d.length)st.k=c.d.length-1;var r=c.d[st.k];
  if(q('.co-pick'))q('.co-pick').value=st.day;var s=q('.co-slider');s.max=c.d.length-1;s.value=st.k;
  q('.co-title').textContent='Pieces bought on '+date(c.day,0)+': '+n(c.n)+' pieces for '+g(c.cost);
  detail(q('.co-chart'),c,st.mode,st.k);strip(q('.co-strip'),c,r,st.mode);
  var prof=r[3]-r[2];q('.co-say').innerHTML='<b>Day '+r[0]+' ('+date(c.day,r[0])+')</b>: '+n(r[1])+' of '+n(c.n)+' sold ('+Math.round(100*r[1]/c.n)+'%) for '+g(r[3])+', '+
   '<span class="'+(prof>=0?'up':'down')+'">'+(prof>=0?'+':'')+g(prof)+' profit</span>; '+n(r[4]+r[6])+' failed and are back on sale; '+n(r[8])+' listed without a failure yet; '+
   '<span class="down">'+g(r[10])+' deposits lost</span>. Result so far: <b>'+g(prof-r[10])+'</b> after deposits.';
  root.querySelectorAll('.co-mode').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-m')===st.mode);});
  if(q('.co-ribbons'))ribbons(q('.co-ribbons'),list,function(d){st.day=d;st.k=null;stop();draw();q('.co-title').scrollIntoView({behavior:'smooth',block:'center'});},st.day);}
 function stop(){if(st.timer){clearInterval(st.timer);st.timer=null;q('.co-play').textContent='▶ Play';}}
 if(q('.co-pick')){q('.co-pick').innerHTML=list.slice().reverse().map(function(c){return '<option value="'+c.day+'">'+date(c.day,0)+' ('+n(c.n)+' pieces)</option>';}).join('');
  q('.co-pick').onchange=function(){st.day=this.value;st.k=null;stop();draw();};}
 root.querySelectorAll('.co-mode').forEach(function(b){b.onclick=function(){st.mode=b.getAttribute('data-m');draw();};});
 q('.co-slider').oninput=function(){st.k=+this.value;stop();draw();};
 q('.co-chart').addEventListener('click',function(e){var t=e.target.getAttribute&&e.target.getAttribute('data-k');if(t!=null){st.k=+t;stop();draw();}});
 q('.co-play').onclick=function(){if(st.timer)return stop();var c=cur();if(st.k>=c.d.length-1)st.k=0;this.textContent='❚❚ Pause';
  st.timer=setInterval(function(){var c=cur();if(st.k>=c.d.length-1)return stop();st.k++;draw();},700);draw();};
 root.querySelectorAll('[data-pick]').forEach(function(a){a.onclick=function(e){e.preventDefault();st.day=a.getAttribute('data-pick');st.k=null;stop();draw();q('.co-title').scrollIntoView({behavior:'smooth',block:'center'});};});
 draw();}
return {detail:detail,ribbons:ribbons,app:app,COL:COL};
})();
