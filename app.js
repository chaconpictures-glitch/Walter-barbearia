const SERVICES=[
  {name:"Corte infantil",price:55,duration:45},
  {name:"Barba",price:55,duration:40},
  {name:"Combo Barba + Cabelo",price:90,oldPrice:110,duration:75},
  {name:"Corte High Fade",price:55,duration:45}
];
const STORAGE_KEY="walter-bookings-v1";
const $=(s,el=document)=>el.querySelector(s);
const $$=(s,el=document)=>[...el.querySelectorAll(s)];
const state={service:null,date:"",time:"",reserveProduct:false};
const pad=n=>String(n).padStart(2,"0");
const localDate=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fmtDate=value=>new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"long"}).format(new Date(`${value}T12:00:00`));
const money=value=>value.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const getBookings=()=>JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");
const saveBookings=data=>localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
const toast=message=>{const el=$(".toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)};

function renderServiceOptions(){
  $("#service-options").innerHTML=SERVICES.map((s,i)=>`<button class="service-option" type="button" data-index="${i}"><span class="radio"></span><span><strong>${s.name}</strong><small>${s.duration} minutos${s.oldPrice?" · oferta de "+money(s.oldPrice):""}</small></span><span class="option-price">${s.oldPrice?`<del>${money(s.oldPrice)}</del>`:""}<b>${money(s.price)}</b></span></button>`).join("");
}
function selectService(index){
  state.service=SERVICES[index];
  $$(".service-option").forEach((el,i)=>el.classList.toggle("selected",i===index));
  $('[data-step="1"] .next-step').disabled=false;
}
function setStep(step){
  $$(".form-step").forEach(el=>el.classList.toggle("active",+el.dataset.step===step));
  $(".booking-progress span").style.width=`${step*33.34}%`;
  $$(".booking-intro li").forEach((el,i)=>el.classList.toggle("active",i<step));
  if(step===2) renderTimes();
  if(step===3) renderSummary();
}
function availableHours(){
  if(!state.date)return[];
  const day=new Date(`${state.date}T12:00:00`).getDay();
  if(day===0||day===1)return[];
  const start=day===6?8:9,end=19;
  const result=[];
  for(let h=start;h<end;h++) for(const m of [0,30]) result.push(`${pad(h)}:${pad(m)}`);
  return result;
}
const timeToMinutes=time=>{const [hours,minutes]=time.split(":").map(Number);return hours*60+minutes};
function isUnavailable(time){
  if(!state.service)return true;
  const candidateStart=timeToMinutes(time);
  const candidateEnd=candidateStart+state.service.duration;
  return getBookings().some(b=>{
    if(b.date!==state.date||b.status==="cancelado")return false;
    const bookedStart=timeToMinutes(b.time);
    const bookedEnd=bookedStart+(b.duration||30);
    return candidateStart<bookedEnd&&candidateEnd>bookedStart;
  });
}
function renderTimes(){
  const grid=$("#time-grid");state.time="";
  $('[data-step="2"] .next-step').disabled=true;
  if(!state.date){grid.innerHTML='<p style="grid-column:1/-1;color:#888;font-size:12px">Escolha a data para ver os horários.</p>';return}
  const hours=availableHours();
  if(!hours.length){grid.innerHTML='<p style="grid-column:1/-1;color:#888;font-size:12px">Não atendemos nesta data. Escolha de terça a sábado.</p>';return}
  grid.innerHTML=hours.map(t=>`<button type="button" ${isUnavailable(t)?"disabled":""}>${t}</button>`).join("");
}
function renderSummary(){
  const productLine=state.reserveProduct?`<br>+ Óleo para Barba · retirada na loja • ${money(59)}`:"";
  const total=state.service.price+(state.reserveProduct?59:0);
  $("#booking-summary").innerHTML=`<strong>${state.service.name}</strong>${state.service.oldPrice?` <span class="summary-discount">de <del>${money(state.service.oldPrice)}</del> por ${money(state.service.price)}</span>`:""}<br>${fmtDate(state.date)}, às <strong>${state.time}</strong><br>${state.service.duration} min • ${money(state.service.price)}${productLine}<br><strong>Total previsto: ${money(total)}</strong>`;
}
function resetBooking(){
  state.service=null;state.date="";state.time="";state.reserveProduct=false;
  $("#booking-form").reset();$(".booking-success").hidden=true;$("#booking-form").hidden=false;
  $$(".service-option").forEach(el=>el.classList.remove("selected"));
  $('[data-step="1"] .next-step').disabled=true;setStep(1);
}
function handleBooking(event){
  event.preventDefault();
  if(isUnavailable(state.time)){toast("Este horário acabou de ser reservado. Escolha outro.");setStep(2);return}
  const booking={id:crypto.randomUUID?crypto.randomUUID():Date.now().toString(),service:state.service.name,price:state.service.price,duration:state.service.duration,date:state.date,time:state.time,name:$("#client-name").value.trim(),phone:$("#client-phone").value.trim(),productReserved:state.reserveProduct,productPrice:state.reserveProduct?59:0,status:"confirmado",createdAt:new Date().toISOString()};
  const all=getBookings();all.push(booking);saveBookings(all);
  $("#success-message").textContent=`Obrigado, ${booking.name.split(" ")[0]}. Já colocamos você na agenda.`;
  $("#success-summary").innerHTML=`<strong>${booking.service}</strong><br>${fmtDate(booking.date)}, às <strong>${booking.time}</strong>${booking.productReserved?"<br>Óleo para Barba reservado · retirar e pagar na loja":""}<br>Walter Barbearia`;
  $("#booking-form").hidden=true;$(".booking-success").hidden=false;$(".booking-progress span").style.width="100%";
}
function openAdmin(){
  const dialog=$("#admin-dialog");dialog.showModal();
  if(sessionStorage.getItem("walter-admin")==="ok") showDashboard();
}
function showDashboard(){
  $(".admin-login").hidden=true;$(".admin-dashboard").hidden=false;
  if(!$("#admin-date").value)$("#admin-date").value=localDate(new Date());
  renderAgenda();
}
function renderAgenda(){
  const date=$("#admin-date").value;
  const all=getBookings().filter(b=>b.date===date&&b.status!=="cancelado").sort((a,b)=>a.time.localeCompare(b.time));
  const clients=all.filter(b=>!b.blocked);
  $("#stat-count").textContent=clients.length;
  $("#stat-revenue").textContent=money(clients.reduce((sum,b)=>sum+(b.price||0)+(b.productPrice||0),0));
  const now=new Date();const today=localDate(now);const current=`${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const next=clients.find(b=>date>today||(date===today&&b.time>=current));
  $("#stat-next").textContent=next?`${next.time} · ${next.name.split(" ")[0]}`:"—";
  $("#agenda-list").innerHTML=all.length?all.map(b=>`<article class="agenda-item ${b.blocked?"blocked":""}"><strong>${b.time}</strong><div><strong>${b.blocked?"Horário bloqueado":b.name}</strong><small>${b.blocked?b.reason:`${b.service} · ${b.duration} min • ${b.phone}${b.productReserved?"<br>Óleo reservado para retirada na loja":""}`}</small></div><button type="button" data-cancel="${b.id}" aria-label="Cancelar">Cancelar</button></article>`).join(""):'<div class="empty-state">Nenhum horário marcado nesta data.</div>';
}
function blockTime(){
  const date=$("#admin-date").value;if(!date)return;
  const time=prompt("Qual horário deseja bloquear? Exemplo: 14:30");if(!/^\d{2}:\d{2}$/.test(time||""))return;
  if(getBookings().some(b=>b.date===date&&b.time===time&&b.status!=="cancelado")){toast("Este horário já está ocupado.");return}
  const reason=prompt("Motivo do bloqueio:","Compromisso pessoal")||"Indisponível";
  const all=getBookings();all.push({id:Date.now().toString(),date,time,blocked:true,reason,status:"confirmado"});saveBookings(all);renderAgenda();toast("Horário bloqueado.");
}

renderServiceOptions();
const today=new Date();today.setDate(today.getDate()+1);
$("#booking-date").min=localDate(today);
$("#booking-date").value=localDate(today);state.date=$("#booking-date").value;
$("#service-options").addEventListener("click",e=>{const option=e.target.closest(".service-option");if(option)selectService(+option.dataset.index)});
$$(".next-step").forEach((btn,i)=>btn.addEventListener("click",()=>setStep(i+2)));
$$(".back-step").forEach((btn,i)=>btn.addEventListener("click",()=>setStep(i+1)));
$("#booking-date").addEventListener("change",e=>{state.date=e.target.value;renderTimes()});
$("#time-grid").addEventListener("click",e=>{if(e.target.tagName!=="BUTTON")return;$$(".time-grid button").forEach(b=>b.classList.remove("selected"));e.target.classList.add("selected");state.time=e.target.textContent;$('[data-step="2"] .next-step').disabled=false});
$("#booking-form").addEventListener("submit",handleBooking);
$("#reserve-oil").addEventListener("change",e=>{state.reserveProduct=e.target.checked;renderSummary()});
$("#reserve-product").addEventListener("click",()=>{state.reserveProduct=true;$("#reserve-oil").checked=true;$("#agendar").scrollIntoView();toast("Óleo adicionado. Escolha um serviço e horário para retirar na loja.")});
$("#new-booking").addEventListener("click",resetBooking);
$$(".service-card button").forEach(btn=>btn.addEventListener("click",()=>{const name=btn.closest(".service-card").dataset.service;selectService(SERVICES.findIndex(s=>s.name===name));$("#agendar").scrollIntoView()}));
$$(".admin-open").forEach(btn=>btn.addEventListener("click",openAdmin));
$(".dialog-close").addEventListener("click",()=>$("#admin-dialog").close());
$("#login-form").addEventListener("submit",e=>{e.preventDefault();if($("#admin-password").value==="1234"){sessionStorage.setItem("walter-admin","ok");showDashboard()}else $(".login-error").textContent="Senha incorreta. Nesta demonstração, use 1234."});
$("#logout").addEventListener("click",()=>{sessionStorage.removeItem("walter-admin");$(".admin-dashboard").hidden=true;$(".admin-login").hidden=false;$("#admin-password").value=""});
$("#admin-date").addEventListener("change",renderAgenda);
$("#block-time").addEventListener("click",blockTime);
$("#agenda-list").addEventListener("click",e=>{const id=e.target.dataset.cancel;if(!id)return;if(confirm("Deseja realmente cancelar este horário?")){saveBookings(getBookings().map(b=>b.id===id?{...b,status:"cancelado"}:b));renderAgenda();toast("Agendamento cancelado.")}});
$("#client-phone").addEventListener("input",e=>{let v=e.target.value.replace(/\D/g,"").slice(0,11);if(v.length>6)v=`(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;else if(v.length>2)v=`(${v.slice(0,2)}) ${v.slice(2)}`;e.target.value=v});
