const SOILS=["Clay","Loam","Sandy","Black","Red","Alluvial"];
const SEASONS=["Kharif","Rabi","Zaid"];
const WATERS=["Low","Moderate","High"];
// soils: good fits; rain: [min,max] mm ideal; water: needs (1 low,2 mod,3 high)
const CROPS=[
 {n:"Rice",soil:["Clay","Alluvial","Loam"],s:["Kharif"],r:[1000,2500],w:3,note:"Needs standing water for much of its growth."},
 {n:"Wheat",soil:["Loam","Alluvial","Clay"],s:["Rabi"],r:[400,900],w:2,note:"Cool weather crop; one to three irrigations help yield."},
 {n:"Maize",soil:["Loam","Alluvial","Red"],s:["Kharif","Zaid"],r:[500,1100],w:2,note:"Needs good drainage; sensitive to waterlogging."},
 {n:"Cotton",soil:["Black","Alluvial","Loam"],s:["Kharif"],r:[600,1200],w:2,note:"Thrives in deep black soil with warm days."},
 {n:"Sugarcane",soil:["Loam","Black","Alluvial"],s:["Kharif","Zaid"],r:[1100,2000],w:3,note:"Long-duration crop with heavy water demand."},
 {n:"Millets (bajra, jowar)",soil:["Sandy","Red","Black","Loam"],s:["Kharif"],r:[250,700],w:1,note:"Very drought tolerant; suits poor soils."},
 {n:"Groundnut",soil:["Sandy","Red","Loam"],s:["Kharif","Zaid"],r:[500,1000],w:1,note:"Prefers loose, well-drained soil for pod development."},
 {n:"Chickpea",soil:["Black","Loam","Sandy"],s:["Rabi"],r:[300,800],w:1,note:"Grows on residual moisture; avoid waterlogging."},
 {n:"Mustard",soil:["Loam","Alluvial","Sandy"],s:["Rabi"],r:[250,750],w:1,note:"Hardy winter oilseed needing little water."},
 {n:"Soybean",soil:["Black","Loam","Red"],s:["Kharif"],r:[600,1200],w:2,note:"Fixes nitrogen and improves the next crop."},
 {n:"Potato",soil:["Loam","Sandy","Alluvial"],s:["Rabi"],r:[500,900],w:2,note:"Needs loose soil and regular, light irrigation."},
 {n:"Watermelon",soil:["Sandy","Loam"],s:["Zaid"],r:[300,800],w:2,note:"Loves heat and sandy soil; water at root zone."},
 {n:"Cucumber and gourds",soil:["Loam","Sandy","Alluvial"],s:["Zaid","Kharif"],r:[400,1000],w:2,note:"Fast summer vegetables with steady moisture needs."},
 {n:"Pulses (moong, urad)",soil:["Loam","Red","Black","Sandy"],s:["Kharif","Zaid"],r:[400,900],w:1,note:"Short-duration and low input; improves soil nitrogen."},
 {n:"Tea",soil:["Loam","Red"],s:["Kharif"],r:[1500,2500],w:3,note:"Needs acidic, well-drained soil and humid climate."}
];
// recommended N, P2O5, K2O (kg/ha) and pH range, same order as CROPS
const NPK=[[100,50,50],[120,60,40],[120,60,40],[100,50,50],[250,100,120],[60,30,30],[20,40,40],[20,50,20],[80,40,40],[25,60,40],[150,80,100],[80,40,40],[80,40,40],[20,40,20],[100,50,100]];
const PH=[[5.5,7],[6,7.5],[5.8,7.5],[6,8],[6,7.5],[5.5,8],[6,7],[6,8],[6,7.5],[6,7.5],[5,6.5],[6,7],[6,7],[6,7.5],[4.5,5.5]];
const num=id=>{const v=document.getElementById(id).value;return v===""?null:+v};
function advice(i){
  const soil=[num("sn"),num("sp"),num("sk")],lim=[[280,560],[10,25],[110,280]];
  const [n,p,k]=NPK[i].map((d,j)=>{const v=soil[j];return d*(v===null?1:v<lim[j][0]?1.25:v>lim[j][1]?0.75:1)});
  const dap=p/0.46,kg=[["Urea",Math.max(0,n-dap*0.18)/0.46],["DAP",dap],["MOP",k/0.6]];
  let t="Fertilizer per acre: "+kg.map(([a,v])=>a+" "+Math.round(v/2.471)+" kg").join(", ")+". Apply DAP and MOP at sowing; split urea into 2–3 doses.";
  if(soil.includes(null))t+=" Standard dose used for any missing soil value.";
  const h=num("sph");
  if(h!==null&&h<PH[i][0])t+=" Soil is too acidic for this crop: ask about liming.";
  if(h!==null&&h>PH[i][1])t+=" Soil is too alkaline for this crop: add organic manure and ask whether gypsum is needed.";
  return t;
}
function chips(id,list,name,def){
  document.getElementById(id).innerHTML=list.map((v,i)=>
   `<input type="radio" name="${name}" id="${name}${i}" value="${v}" ${v===def?'checked':''}><label for="${name}${i}">${v}</label>`).join("");
}
chips("soil",SOILS,"soil","Loam");chips("season",SEASONS,"season","Kharif");chips("water",WATERS,"water","Moderate");
const rain=document.getElementById("rain"),rv=document.getElementById("rv");
rain.oninput=()=>rv.textContent=rain.value;
const val=n=>document.querySelector(`input[name=${n}]:checked`).value;

function score(c,soil,season,mm,wlvl){
  let p=0,why=[],flags=[];
  if(c.soil[0]===soil){p+=30;why.push("ideal soil")}
  else if(c.soil.includes(soil)){p+=20;why.push("suitable soil")}
  else{flags.push(soil.toLowerCase()+" soil is not a good match")}
  if(c.s.includes(season)){p+=30;why.push("right season")}
  else{flags.push("grown mainly in "+c.s.join("/"))}
  const [lo,hi]=c.r;
  if(mm>=lo&&mm<=hi){p+=25;why.push("rainfall in range")}
  else{const d=mm<lo?lo-mm:mm-hi,span=hi-lo;p+=Math.max(0,25-25*d/span);
    flags.push(mm<lo?"rainfall is low for it":"rainfall is higher than it likes")}
  const have=WATERS.indexOf(wlvl)+1;
  if(have>=c.w){p+=15;why.push("enough water")}
  else{p+=have===c.w-1?6:0;flags.push("needs more water than you have")}
  return {p:Math.round(p),why,flags};
}
document.getElementById("f").onsubmit=e=>{
  e.preventDefault();
  const soil=val("soil"),season=val("season"),w=val("water"),mm=+rain.value;
  const ranked=CROPS.map((c,i)=>{const r=score(c,soil,season,mm,w),h=num("sph");
    if(h!==null){if(h>=PH[i][0]&&h<=PH[i][1])r.why.push("pH in range");else{r.p=Math.max(0,r.p-15);r.flags.push("soil pH is outside its range")}}
    return {c,i,...r}}).sort((a,b)=>b.p-a.p).filter(x=>x.p>=45).slice(0,6);
  logSearch(soil,season,mm,w,ranked);
  const out=document.getElementById("results");
  if(!ranked.length){out.innerHTML=`<h2>No strong match</h2><p class="empty">Try a different season or check your water and rainfall values. Millets and pulses cope with the widest range of conditions.</p>`;return}
  out.innerHTML=`<h2>Best crops for ${soil.toLowerCase()} soil in ${season}</h2><p class="empty">${mm} mm rainfall, ${w.toLowerCase()} water availability.</p>`+
   ranked.map((x,i)=>`<article class="crop ${i===0?'top':''}"><h3>${x.c.n}</h3><div class="score">${x.p}%</div>
    <div class="bar"><i style="width:${x.p}%"></i></div>
    <p>${x.c.note}</p>
    <p class="why">Fits: ${x.why.join(", ")||"limited fit"}.</p>
    ${x.flags.length?`<p class="flag">Watch for: ${x.flags.join("; ")}.</p>`:""}<p class="adv"><b>Advice.</b> ${advice(x.i)}</p></article>`).join("");
  out.scrollIntoView({behavior:"smooth",block:"start"});
};
const $=id=>document.getElementById(id);
const MO=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
// [sow start, sow end, harvest start, harvest end] as month index, same order as CROPS
const CAL=[[5,6,9,10],[10,11,2,3],[5,6,8,9],[4,5,10,0],[1,2,11,0],[5,6,8,9],[5,6,9,9],[9,10,1,2],[9,9,1,2],[5,6,8,9],[9,10,0,1],[1,2,4,5],[1,2,3,4],[5,6,8,9],[5,6,2,10]];
const inR=(m,a,b)=>a<=b?m>=a&&m<=b:m>=a||m<=b;
function renderCal(){
 const f=$("cs").value,now=new Date().getMonth();
 let h=`<thead><tr><th>Crop</th>${MO.map((m,i)=>`<th class="${i===now?'now':''}">${m}</th>`).join("")}</tr></thead><tbody>`;
 CROPS.forEach((c,i)=>{
  if(f!=="All"&&!c.s.includes(f))return;
  const [a,b,x,y]=CAL[i],gs=(b+1)%12,ge=(x+11)%12;
  h+=`<tr><th scope="row">${c.n}</th>`+MO.map((_,m)=>{
   let k="",t="";
   if(inR(m,a,b)){k="s";t="Sow"}
   else if(inR(m,x,y)){k="h";t="Harvest"}
   else if(gs!==x&&inR(m,gs,ge)){k="g";t="Growing"}
   return `<td class="${k}">${t?`<span class="sr">${t}</span>`:""}</td>`;
  }).join("")+"</tr>";
 });
 $("cal").innerHTML=h+"</tbody>";
}
$("cs").onchange=renderCal;
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{
 document.querySelectorAll(".tabs button").forEach(x=>x.setAttribute("aria-selected",String(x===b)));
 ["rec","cal","pest","wx","adm"].forEach(t=>$("tab-"+t).hidden=b.dataset.t!==t);
});
// Login through the back end
let mode="login",email="",token="",cool=0,curUser="",USERS={},SEL="";
async function api(path,body){
  const r=await fetch("/api/"+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:body&&JSON.stringify(body)});
  const d=await r.json();
  if(!r.ok)throw new Error(d.error);
  return d;
}
function showApp(u){curUser=u.email;$("login").hidden=true;$("app").hidden=false;$("who").textContent=u.email;$("admtab").hidden=!u.admin;if(u.admin)loadAdmin();renderCal()}
function setMode(m){
  mode=m;document.querySelectorAll("#modes button").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.m===m)));
  $("regf").hidden=m!=="reg";$("s1b").textContent=m==="reg"?"Register and send OTP":"Send OTP";$("s2b").textContent=m==="reg"?"Verify and register":"Verify and log in";$("lerr").textContent="";
}
document.querySelectorAll("#modes button").forEach(b=>b.onclick=()=>setMode(b.dataset.m));
function startCool(){let s=30;const b=$("resend");b.disabled=true;clearInterval(cool);
  cool=setInterval(()=>{s--;b.textContent=s>0?`Resend OTP in ${s}s`:"Resend OTP";if(s<=0){clearInterval(cool);b.disabled=false}},1000)}
async function sendOtp(){
  email=$("ph").value.trim().toLowerCase();
  const v=id=>$(id).value.trim();
  try{
    const d=await api("send-otp",{email,mode,profile:{name:v("nm"),village:v("vl"),district:v("ds"),state:v("st")}});
    $("step1").hidden=true;$("step2").hidden=false;$("phs").textContent=email;$("otp").value="";$("lerr").textContent="";
    $("demo").textContent=d.sent?"We emailed you a 6-digit OTP.":"Email is not set up. The OTP is printed in the server terminal.";
    startCool();
  }catch(e){$("lerr").textContent=e.message}
}
$("lf").onsubmit=async e=>{
  e.preventDefault();
  if($("step2").hidden)return sendOtp();
  try{
    const u=await api("verify",{email,otp:$("otp").value.trim()});
    token=u.token;localStorage.setItem("fw_token",token);showApp(u);
  }catch(x){$("lerr").textContent=x.message}
};
$("resend").onclick=sendOtp;
$("chg").onclick=()=>{clearInterval(cool);$("step2").hidden=true;$("step1").hidden=false;$("lerr").textContent=""};
$("out").onclick=()=>{localStorage.removeItem("fw_token");location.reload()};

// Pest and disease check
CROPS.forEach(c=>$("pc").add(new Option(c.n)));
const GUIDE=[
  [/yellow/,"Yellowing may be nitrogen shortage, waterlogging or a virus. Check drainage."],
  [/spot|blight|rust/,"Spots may be a fungal or bacterial disease. Remove badly affected leaves and keep foliage dry."],
  [/hole|chew|eaten|caterpillar/,"Holes suggest caterpillars or beetles. Hand-pick them and consider pheromone traps."],
  [/curl|sticky|aphid|whitefl/,"Curling or sticky leaves suggest sap-sucking insects. Check leaf undersides; neem spray can help."],
  [/powder|white|mould|mold/,"White powder or mould suggests a fungus. Improve air flow."],
  [/wilt|droop|rot/,"Wilting or rot may be root disease or water stress. Check roots and drainage."]
];
$("dg").onclick=()=>{
  const t=$("sym").value.toLowerCase(),m=GUIDE.filter(g=>g[0].test(t)).map(g=>g[1]);
  $("dx").textContent=t?(m.join("\n\n")||"No match. Show a sample to your agriculture officer."):"Describe what you see.";
};
// Weather alerts from entered forecast values
$("wb").onclick=()=>{
  const hi=num("wmax"),lo=num("wmin"),r=num("wr"),h=num("wh"),w=num("ww"),a=[];
  if([hi,lo,r,h,w].every(v=>v===null)){$("wo").textContent="Enter at least one forecast value.";return}
  if(hi!==null&&hi>=40)a.push("Heat: irrigate in the morning or evening and mulch the soil.");
  if(lo!==null&&lo<=5)a.push("Cold or frost risk: give a light irrigation in the evening.");
  if(r!==null&&r>=60)a.push("Heavy rain: clear drainage channels and delay fertilizer and spraying.");
  if(h!==null&&h>=80)a.push("High humidity: check crops for fungal disease.");
  if(w!==null&&w>=20)a.push("Windy: avoid spraying and support tall crops.");
  $("wo").innerHTML=a.length?"<ul>"+a.map(t=>"<li class=\"flag\">"+t+"</li>").join("")+"</ul>":"<p>No alerts for the values entered.</p>";
};

// History and admin
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=t=>new Date(t).toLocaleString();
function logSearch(soil,season,mm,w,ranked){
  api("search",{soil,season,rain:mm,water:w,top:ranked.slice(0,3).map(x=>x.c.n)}).catch(()=>{});
}
async function loadAdmin(){
  try{USERS=await api("admin");renderAdm()}catch(e){$("admsum").textContent=e.message}
}
function renderAdm(){
  const list=Object.entries(USERS);
  $("admsum").textContent=list.length+" registered users.";
  $("adm").innerHTML="<thead><tr><th>Name</th><th>Email</th><th>Place</th><th>Events</th></tr></thead><tbody>"+list.map(([m,u])=>`<tr data-p="${esc(m)}"><td>${esc(u.profile.name)}</td><td>${esc(m)}</td><td>${esc([u.profile.village,u.profile.district,u.profile.state].join(", "))}</td><td>${u.events.length}</td></tr>`).join("")+"</tbody>";
  $("hist").innerHTML=USERS[SEL]?"<ul>"+USERS[SEL].events.slice().reverse().map(e=>`<li>${fmt(e.at)}: ${e.k==="login"?"Logged in":esc(`Searched ${e.soil}, ${e.season}: ${e.top.join(", ")}`)}</li>`).join("")+"</ul>":"";
}
document.querySelector('[data-t="adm"]').addEventListener("click",loadAdmin);
$("adm").onclick=e=>{const r=e.target.closest("tr[data-p]");if(r){SEL=r.dataset.p;renderAdm()}};

token=localStorage.getItem("fw_token")||"";
if(token)api("me").then(showApp).catch(()=>localStorage.removeItem("fw_token"));
