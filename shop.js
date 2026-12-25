(()=>{
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const icons={
grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
menu:'M2 8h20M2 16h20',close:'M5 5l14 14M19 5L5 19',
list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
mountain:'M2 19l7-12 3 5 4-8 7 15zM12 12l2 3',
gallery:'M7 3h10v18H7zM3 5v14M21 5v14',
desktop:'M2 4h20v13H2zM12 17v4M8 21h8',
hand:'M6 13V6a1.7 1.7 0 0 1 3.4 0v5-7a1.7 1.7 0 0 1 3.4 0v7-5a1.7 1.7 0 0 1 3.4 0v6-3a1.7 1.7 0 0 1 3.4 0v6a7 7 0 0 1-7 7h-1c-4 0-6-4-9-9q0-3 3.4 0',
expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
reset:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
shop:'M4 10v11h16V10M2 10l3-7h14l3 7q-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0M10 21v-6h4v6',
sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'};
all('[data-icon]').forEach(el=>el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[el.dataset.icon]+'"/></svg>');
const noMotion=matchMedia('(prefers-reduced-motion: reduce)'), ru=document.documentElement.lang==='ru',L=(r,en)=>ru?r:en;
const price=$('#price'),stock=$('#stock'),discount=$('#discount'),buy=$('[data-act=buy]');
let orders=[],actual=450,timeout,windowDrag=null;
function sync(){
 const basePrice=+price.value;
 actual=discount.checked?Math.round(.8*basePrice):basePrice;
 $('#cash').textContent=basePrice+' ₽';
 $('#cost').innerHTML=actual+' ₽'+(discount.checked?'<del>'+basePrice+' ₽</del>':'');
 $('#sale').hidden=!discount.checked;
 $('#badge').hidden=!$('#hit').checked;
 $('[data-act=less]').disabled=basePrice<=+price.min;
 $('[data-act=more]').disabled=basePrice>=+price.max;
 buy.disabled=!stock.checked;
 buy.textContent=stock.checked?L('Заказать','Order'):L('Нет в наличии','Sold out');
 $('.cake img').style.opacity=stock.checked?1:.45;
}
[price,stock,discount,$('#hit')].forEach(el=>el.oninput=sync);
const states=L(['Новый','Принят','Готов','Выдан','Отменён'],['New','Accepted','Ready','Collected','Cancelled']);
const steps=L(['Принять','Приготовить','Выдать'],['Accept','Mark ready','Hand over']);
const rub=n=>n.toLocaleString('ru-RU')+' ₽';
function tab(id){
 for(const t of ['catalog','orders','stats']){
  $('#'+t).hidden=t!==id;
  $('[data-act='+t+']').setAttribute('aria-pressed',String(t===id));
 }
 if(id==='stats')summary()
}
function listOrders(){
 $('#total').textContent=orders.length;
 $('#orders').innerHTML=orders.length?orders.map((o,i)=>
 '<div class="item"><div><strong>'+L('Заказ №','Order #')+(orders.length-i)+' · '+rub(o.p)+'</strong><span>'+L('Клубничный шу','Strawberry choux')+' × 1</span><em data-state="'+o.s+'">'+states[o.s]+'</em></div><div class="actions">'+
 (o.s<3?'<button data-advance="'+i+'">'+steps[o.s]+'</button><button data-cancel="'+i+'">'+L('Отменить','Cancel')+'</button>':'')+'</div></div>'
 ).join(''):'<p>'+L('Оформите заказ на витрине. Здесь вы сможете принять его и отметить готовность.','Place an order in the storefront. You can accept it and update its status here.')+'</p>';
}
function summary(){
 const count=states.map((_,i)=>orders.filter(o=>o.s===i).length);
 const total=orders.reduce((sum,o)=>sum+(o.s===3?o.p:0),0);
 $('.numbers').innerHTML='<div><span>'+L('Выручка за выданные','Collected sales')+'</span><strong>'+rub(total)+'</strong></div><div><span>'+L('В работе','Open orders')+'</span><strong>'+(count[0]+count[1]+count[2])+'</strong></div>';
 const chart=$('.chart');
 chart.setAttribute('aria-label',states.map((v,i)=>v+' '+count[i]).join(', '));
 chart.innerHTML=states.map((v,i)=>'<div><span>'+v+'</span><div class="track"><div data-state="'+i+'" style="width:'+(count[i]/Math.max(...count,1)*100)+'%"></div></div><strong>'+count[i]+'</strong></div>').join('');
 $('[data-act=download]').disabled=orders.length===0
}
function download(){
 if(!orders.length)return;
 const header=L('Номер;Товар;Сумма в рублях;Статус','Order;Product;Price in RUB;Status');
 const rows=orders.map((o,i)=>[orders.length-i,L('Клубничный шу','Strawberry choux'),o.p,states[o.s]].join(';'));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff'+[header,...rows].join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.download='North-Stone-demo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function change(i,s){
 const o=orders[i];if(!o||o.s>=3)return;
 o.s=s;listOrders();toast(L('Заказ №','Order #')+(orders.length-i)+' · '+states[o.s]);
 const next=$('[data-advance="'+i+'"]');if(next)next.focus({preventScroll:true})
}

function toast(msg){
 const t=$('#toast');clearTimeout(timeout);t.textContent=msg;t.classList.add('active');timeout=setTimeout(()=>t.classList.remove('active'),2600);
}

// A printed order follows the product from the storefront into the real demo queue.
// Page coordinates keep the landing point locked to the row during mobile scrolling.
function printOrder(origin){
 if(noMotion.matches||!Element.prototype.animate)return;
 const item=$('#orders .item');
 if(!item)return;
 const mobile=matchMedia('(max-width:720px),(max-aspect-ratio:4/5)').matches;
 const ticket=document.createElement('div');
 ticket.className='order-ticket';ticket.setAttribute('aria-hidden','true');
 const n=String(orders.length).padStart(3,'0');
 ticket.innerHTML='<div><b>remove.</b><small>'+L('ЗАКАЗ','ORDER')+' / '+n+'</small><strong>'+rub(actual)+'</strong><span>'+L('Клубничный шу','Strawberry choux')+' × 1</span></div><i></i>';
 document.body.append(ticket);
 const r=item.getBoundingClientRect();
 const x0=origin.left+origin.width*.5,y0=origin.top+origin.height*.5;
 const x1=r.left+r.width*.5,y1=r.top+r.height*.5;
 const cx=clampX((x0+x1)/2),cy=(y0+y1)/2-(mobile?0:80);
 function clampX(x){return Math.max(130,Math.min(innerWidth-130,x))}
 const pose=(x,y,k,rz,ry)=>'translate3d('+(x+scrollX)+'px,'+(y+scrollY)+'px,0) translate(-50%,-50%) perspective(620px) rotateZ('+rz+'deg) rotateY('+ry+'deg) scale('+k+')';
 const fly=ticket.animate([
  {transform:pose(x0,y0,.13,4,-72),opacity:0,offset:0},
  {transform:pose(cx,cy,1,-9,12),opacity:1,offset:.34},
  {transform:pose(cx+8,cy-8,1.04,-4,-9),opacity:1,offset:.61},
  {transform:pose(x1,y1,.34,4,-61),opacity:.92,offset:.9},
  {transform:pose(x1,y1,.1,0,-80),opacity:0,offset:1}
 ],{duration:1100,easing:'cubic-bezier(.27,.53,.52,.99)'});
 fly.onfinish=fly.oncancel=()=>ticket.remove();
 item.animate([{backgroundColor:'#dbdbff',transform:'translateY(-3px)'},{backgroundColor:'transparent',transform:'none'}],{delay:890,duration:620});
}

function order(){
 if(!stock.checked)return;
 const origin=buy.getBoundingClientRect();
 orders.unshift({p:actual,s:0});listOrders();tab('orders');
 $('#orders').scrollTop=0;resetWindowPositions();
 printOrder(origin);
 toast(L('Заказ №'+orders.length+' появился в админке','Order #'+orders.length+' is in the dashboard'));
 if(matchMedia('(max-width:720px),(max-aspect-ratio:4/5)').matches)$('#admin').scrollIntoView({block:'center',behavior:noMotion.matches?'instant':'smooth'})
}
function resetWindowPositions(){
 all('.win').forEach(w=>{w.classList.remove('big');w.style.transform='';w.style.zIndex='';w.dataset.x=w.dataset.y='0'});
}
all('.bar').forEach(bar=>{
 const win=bar.parentElement;
 bar.onpointerdown=e=>{
 if(matchMedia('(max-width:720px),(max-aspect-ratio:4/5)').matches||win.classList.contains('big')||e.target.closest('button')||e.button!==0)return;
 bar.setPointerCapture(e.pointerId);
 all('.win').forEach(w=>w.style.zIndex='');win.style.zIndex='2';
 windowDrag={x:e.clientX,y:e.clientY,startX:+win.dataset.x,startY:+win.dataset.y,box:win.getBoundingClientRect()};
 };
 bar.onpointermove=e=>{
 if(!windowDrag||!bar.hasPointerCapture(e.pointerId))return;
 let {x,y,startX,startY,box}=windowDrag;
 let dx=Math.min(innerWidth-box.right-4,Math.max(4-box.left,e.clientX-x)),dy=Math.min(32-startY,Math.max(-32-startY,e.clientY-y));
 win.dataset.x=startX+dx;win.dataset.y=startY+dy;win.style.transform='translate('+win.dataset.x+'px,'+win.dataset.y+'px)'
 };
 bar.onlostpointercapture=()=>windowDrag=null;
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.advance!=null)return change(+d.advance,orders[+d.advance].s+1);
 if(d.cancel!=null)return change(+d.cancel,4);
 switch(d.act){
 case 'stats':tab('stats');break;
 case 'download':download();break;
 case 'less':case 'more':price.value=+price.value+(d.act==='more'?50:-50);sync();break;
 case 'orders':tab('orders');break;
 case 'catalog':tab('catalog');break;
 case 'buy':order();break;
 case 'expand':{const win=b.closest('.win'),was=win.classList.contains('big');resetWindowPositions();win.classList.toggle('big',!was);break}
 case 'reset':all('.order-ticket').forEach(t=>t.remove());price.value=450;stock.checked=true;discount.checked=$('#hit').checked=false;orders=[];resetWindowPositions();sync();tab('catalog');listOrders();toast(L('Демо сброшено','Demo reset'));break;
 }
});

window.addEventListener('resize',resetWindowPositions);
sync();listOrders();

})();
