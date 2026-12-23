const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto");
try{process.loadEnvFile()}catch{}
const {PORT=3000,BREVO_API_KEY,SENDER_EMAIL,ADMIN_EMAILS=""}=process.env;
const DB_FILE=path.join(__dirname,"data.json");
const db=fs.existsSync(DB_FILE)?JSON.parse(fs.readFileSync(DB_FILE)):{users:{}};
const save=()=>fs.writeFileSync(DB_FILE,JSON.stringify(db,null,2));
const otps=new Map(),sessions=new Map();
const admins=ADMIN_EMAILS.toLowerCase().split(",").map(s=>s.trim()).filter(Boolean);
async function sendOtp(to,code){
  const r=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":BREVO_API_KEY,"content-type":"application/json"},body:JSON.stringify({sender:{name:"FarmWise",email:SENDER_EMAIL},to:[{email:to}],subject:"Your FarmWise OTP",textContent:`Your OTP is ${code}. It is valid for 5 minutes.`})});
  if(!r.ok)throw new Error("Brevo "+r.status+": "+await r.text());
}
const clean=(v,n=60)=>String(v||"").trim().slice(0,n);
const event=(email,e)=>{const u=db.users[email];u.events=[...u.events,{...e,at:Date.now()}].slice(-300);save()};

const routes={
  async "POST /api/send-otp"({email,mode,profile={}}){
    email=clean(email,100).toLowerCase();
    if(!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(email))return [400,"Enter a valid email address."];
    let pend=null;
    if(mode==="reg"){
      if(db.users[email])return [400,"This email is already registered. Select Log in."];
      pend={name:clean(profile.name),village:clean(profile.village),district:clean(profile.district),state:clean(profile.state,40)};
      if(Object.values(pend).some(v=>!v))return [400,"Fill in all your details."];
    }else if(!db.users[email])return [400,"This email is not registered. Select Register."];
    const old=otps.get(email);
    if(old&&Date.now()-old.sent<30000)return [429,"Wait 30 seconds before asking for a new OTP."];
    const code=String(crypto.randomInt(100000,1000000));
    otps.set(email,{code,pend,sent:Date.now(),tries:0});
    try{await sendOtp(email,code)}catch(e){otps.delete(email);throw e}
    return [200,{sent:true}];
  },
  "POST /api/verify"({email,otp}){
    email=clean(email,100).toLowerCase();
    const o=otps.get(email);
    if(!o||Date.now()-o.sent>300000||o.tries>=3)return [400,"OTP expired. Select Resend OTP."];
    if(clean(otp,6)!==o.code){o.tries++;return [400,"Wrong OTP."]}
    otps.delete(email);
    if(o.pend)db.users[email]={profile:o.pend,events:[]};
    event(email,{k:"login"});
    const token=crypto.randomBytes(24).toString("hex");
    sessions.set(token,{email,exp:Date.now()+86400000});
    return [200,{token,email,admin:admins.includes(email)}];
  },
  "GET /api/me"(_,email){return [200,{email,admin:admins.includes(email)}]},
  "POST /api/search"(b,email){
    event(email,{k:"search",soil:clean(b.soil,20),season:clean(b.season,10),rain:Number(b.rain)||0,water:clean(b.water,10),top:[].concat(b.top||[]).slice(0,3).map(t=>clean(t))});
    return [200,{}];
  },
  "GET /api/admin"(_,email){return admins.includes(email)?[200,db.users]:[403,"Not allowed."]}
};
const FILES={"/":["index.html","text/html"],"/style.css":["style.css","text/css"],"/script.js":["script.js","text/javascript"]};

http.createServer(async(req,res)=>{
  const send=(code,body,type="application/json")=>{res.writeHead(code,{"Content-Type":type+"; charset=utf-8"});res.end(body)};
  try{
    const url=req.url.split("?")[0];
    if(req.method==="GET"&&FILES[url])return send(200,fs.readFileSync(path.join(__dirname,"public",FILES[url][0])),FILES[url][1]);
    const key=req.method+" "+url,run=routes[key];
    if(!run)return send(404,'{"error":"Not found"}');
    let email;
    if(!/send-otp|verify/.test(url)){
      const s=sessions.get((req.headers.authorization||"").replace("Bearer ",""));
      if(!s||s.exp<Date.now()||!db.users[s.email])return send(401,'{"error":"Please log in again."}');
      email=s.email;
    }
    let raw="";
    for await(const c of req){raw+=c;if(raw.length>10000)return send(413,'{"error":"Too large"}')}
    const [code,out]=await run(raw?JSON.parse(raw):{},email);
    send(code,JSON.stringify(code<400?out:{error:out}));
  }catch(e){console.error(e);send(500,'{"error":"Server error. Try again."}')}
}).listen(PORT,()=>console.log("FarmWise running on http://localhost:"+PORT));
