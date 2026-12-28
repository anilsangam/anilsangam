import {readFile,writeFile,mkdir,rm,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import subset from 'subset-font';
import * as icons from 'simple-icons';
const at=p=>new URL(p,import.meta.url);
const C=JSON.parse(await readFile(at('config.json')));
let D=null;try{D=JSON.parse(await readFile(at('data/github.json')))}catch{}
const font=await readFile(at('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=(x,y,w,h,f,d,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}"${d==null?'':` class="a" style="animation-delay:${d.toFixed(2)}s"`} ${extra}/>`;
const T=(x,y,s,f,size=16,extra='')=>`<text x="${x}" y="${y}" fill="${f}" font-size="${size}" ${extra}>${esc(s)}</text>`;
const wrap=(s,n)=>s.split(' ').reduce((a,w)=>{const l=a.at(-1);if(l&&(l+' '+w).length<=n)a[a.length-1]+=' '+w;else a.push(w);return a},[]);
const lines=(x,y,arr,f,size=16,gap=24)=>arr.map((s,i)=>T(x,y+i*gap,s,f,size)).join('');
const GL='7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543'.split(' ');
function pixel(s,x,y,u,f){let o='';[...s.toUpperCase()].forEach((ch,i)=>{const g=GL[ch.charCodeAt(0)-65];if(g)for(let c=0;c<5;c++){const b=parseInt(g.substr(c*2,2),16);for(let r=0;r<7;r++)if(b>>r&1)o+=R(x+(i*6+c)*u,y+r*u,u-1,u-1,f,(i*6+c)*.025)}});return o}
const on=n=>C.show.includes(n.split('-')[0]);
async function save(name,w,h,draw){
  if(!on(name))return;
  for(const [mode,t] of Object.entries(C.themes)){
    const body=draw(t);
    const chars=[...new Set(body.replace(/<[^>]+>/g,'')+'&<>"\'')].join('');
    const f=(await subset(font,chars,{targetFormat:'woff2'})).toString('base64');
    const css=`@font-face{font-family:J;src:url(data:font/woff2;base64,${f}) format('woff2')}text{font-family:J,monospace}.a{animation:b ${C.seconds}s infinite}@keyframes b{0%{opacity:0}7%,86%{opacity:1}93%,100%{opacity:0}}@media(prefers-reduced-motion:reduce){.a{animation:none}}`;
    await writeFile(at(`cards/${name}-${mode}.svg`),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><style>${css}</style><rect x="2" y="2" width="${w-4}" height="${h-4}" fill="${t.bg}" stroke="${t.border}" stroke-width="4" stroke-dasharray="12 3"/>${body}</svg>`);
  }
}
await rm(at('cards/'),{recursive:true,force:true});await mkdir(at('cards/'),{recursive:true});

const N=68;
let px=null;
try{await access(at('assets/avatar.jpg'));const img=sharp(fileURLToPath(at('assets/avatar.jpg'))).rotate(),m=await img.metadata(),s=Math.round(Math.min(m.width,m.height)*.46);px=await img.extract({left:Math.max(0,Math.round((m.width-s)/2)),top:Math.max(0,Math.round(m.height*.05)),width:s,height:s}).resize(N,N,{fit:'cover'}).greyscale().normalise().raw().toBuffer()}catch(e){if(e.code!=='ENOENT')console.warn('Avatar skipped:',e.message)}
await save('header',1280,420,t=>{
  const shades=[t.s[4],'#7A0A10',t.s[3],'#F04A4E',t.s[2],t.s[1],t.s[0]];
  const g=px?N:40,step=340/g,sz=px?step*.86:7.5;
  let o='';
  for(let y=0;y<g;y++)for(let x=0;x<g;x++){
    const head=(x-19.5)**2+(y-14)**2<64, body=y>24&&(x-19.5)**2/196+(y-38)**2/190<1;
    const fill=px?shades[Math.min(6,Math.floor(px[(y*g+x)*px.length/(g*g)]/37))]:(head||body?t.s[3]:t.s[0]);
    o+=R(40+x*step,40+y*step,sz,sz,fill,(x+y)*(px?.012:.02));
  }
  const contact=[C.email,C.showPhone&&C.phone].filter(Boolean);
  return o+pixel(C.header,440,70,11,t.s[3])+T(440,200,C.title,t.text,30)+T(440,232,C.role,t.muted,17)+lines(440,285,contact,t.muted,16,26);
});
await save('about',1280,470,t=>{
  let o=T(40,48,'$ git log --about-me',t.s[3],20)+lines(40,80,wrap(C.summary,120),t.text,16);
  C.commits.forEach((c,i)=>{const y=200+i*66,h=createHash('sha1').update(c.msg).digest('hex').slice(0,7);
    if(i<C.commits.length-1)o+=R(46,y+4,4,54,t.s[1],i*.4+.2);
    o+=R(40,y-10,16,16,t.s[3],i*.4)+T(76,y+3,`${h}${i?'':' (HEAD -> main)'}${c.date?'  '+c.date:''}`,t.muted,14)+T(76,y+27,c.msg,t.text,17)});
  return o;
});
await save('career',1280,400,t=>{
  let o=T(40,48,'Education',t.s[3],22)+T(670,48,'Experience',t.s[3],22)+R(638,30,4,340,t.border);
  for(const [x,list] of [[40,C.education],[670,C.experience]])list.forEach((s,i)=>{if(s)o+=(i%3&&x===40?'':R(x,77+i*30,10,10,t.s[3],i*.15))+T(x+22,87+i*30,s,i?t.muted:t.text,14)});
  return o;
});
const rows=Math.ceil(C.skills.length/8);
await save('stack',1280,110+rows*130,t=>{
  let o=T(40,48,'Tech stack',t.s[3],22);
  C.skills.forEach(([name,slug],i)=>{const x=40+(i%8)*152,y=70+Math.floor(i/8)*130,ic=slug&&Object.values(icons).find(v=>v.slug===slug);
    o+=R(x,y,136,116,t.s[0],i*.08)+(ic?`<path transform="translate(${x+44} ${y+18}) scale(2)" fill="${t.text}" d="${ic.path}"/>`:T(x+68,y+56,name.replace(/[^A-Z]/g,'').slice(0,3)||name.slice(0,2),t.text,28,'text-anchor="middle"'))+T(x+68,y+100,name,t.text,13,'text-anchor="middle"')});
  return o+T(40,90+rows*130,C.soft,t.muted,15);
});
const flag=D?'':'Sample data';
await save('stats',630,400,t=>{
  const d=D??{commits:120,prs:12,issues:8,stars:5,repos:15};
  let o=T(30,44,'GitHub activity',t.s[3],20)+T(600,44,flag,t.muted,14,'text-anchor="end"');
  [['Commits (1y)','commits'],['PRs','prs'],['Issues','issues'],['Stars','stars'],['Repos','repos']].forEach(([l,k],i)=>{const v=d[k],n=v>0?Math.min(14,Math.ceil(Math.log2(v+1)*1.5)):0,x=45+i*118;
    for(let j=0;j<n;j++)o+=R(x,320-j*17,60,14,t.s[3],i*.2+j*.07);
    o+=T(x+30,355,v??'n/a',t.text,20,'text-anchor="middle"')+T(x+30,378,l,t.muted,12,'text-anchor="middle"')});
  return o;
});
await save('languages',630,400,t=>{
  const src=D?(D.languages??{}):{JavaScript:60,EJS:20,CSS:12,HTML:8};
  let e=Object.entries(src).sort((a,b)=>b[1]-a[1]);
  if(e.length>5)e=[...e.slice(0,4),['Other',e.slice(4).reduce((a,x)=>a+x[1],0)]];
  const sum=e.reduce((a,x)=>a+x[1],0);
  let o=T(30,44,'Languages',t.s[3],20)+T(600,44,flag,t.muted,14,'text-anchor="end"');
  if(!sum)return o+T(30,200,'No public language data yet.',t.muted);
  const q=e.map(x=>x[1]/sum*100),n=q.map(Math.floor);
  q.map((v,i)=>[v-n[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,100-n.reduce((a,b)=>a+b,0)).forEach(([,i])=>n[i]++);
  const col=[t.s[3],t.s[4],t.s[2],t.s[1],t.muted];let k=0;
  n.forEach((c,i)=>{for(let j=0;j<c;j++,k++)o+=R(30+(k%10)*31,70+Math.floor(k/10)*31,27,27,col[i],k*.02);
    o+=R(370,90+i*40,16,16,col[i])+T(396,104+i*40,`${e[i][0]} ${(q[i]).toFixed(1)}%`,t.text,15)});
  return o;
});
await save('streak',1280,300,t=>{
  const days=D?.days?.length?D.days:Array.from({length:365},(_,i)=>({date:new Date(Date.now()-(364-i)*864e5).toISOString().slice(0,10),contributionCount:(i*7)%11>7?(i%5):0}));
  let run=0,best=0,end=0;
  days.forEach((d,i)=>{run=d.contributionCount?run+1:0;if(run>best){best=run;end=i}});
  let j=days.length-1,cur=0;if(!days[j].contributionCount)j--;
  while(j>=0&&days[j--].contributionCount)cur++;
  const max=Math.max(1,...days.map(d=>d.contributionCount)),off=new Date(days[0].date).getUTCDay(),start=end-best+1;
  let o=T(40,48,'Contributions, past year',t.s[3],20)+T(1240,48,D?.days?.length?'':'Sample data',t.muted,14,'text-anchor="end"');
  days.forEach((d,i)=>{const p=i+off;o+=R(48+Math.floor(p/7)*22,70+(p%7)*22,18,18,t.s[d.contributionCount?Math.ceil(d.contributionCount/max*4):0],best&&i>=start&&i<=end?(i-start)*.12:null)});
  return o+T(40,265,`Total ${days.reduce((a,d)=>a+d.contributionCount,0)}   Current streak ${cur}d   Longest ${best}d${best?`  (${days[start].date} to ${days[end].date})`:''}`,t.text,17);
});
await save('projects-title',1280,80,t=>pixel('PROJECTS',40,22,5,t.s[3]));
const projects=C.projects.filter(p=>p.enabled);
for(const [i,p] of projects.entries())await save(`project-${i}`,630,330,t=>{
  let o='';for(let k=0;k<=i;k++)o+=R(30+k*22,24,16,16,t.s[4-(i%3)],k*.2);
  return o+T(30,80,p.name,t.text,24)+lines(30,116,wrap(p.desc,60),t.muted,15)+T(30,210,`Language: ${p.lang}`,t.s[3],15)+lines(30,238,wrap(p.tags,62),t.text,14,20)+T(30,292,p.live?`Live: ${p.live.replace('https://','')}`:'',t.muted,13)+T(30,312,p.repo?`Repo: ${p.repo.replace('https://github.com/','')}`:'',t.muted,13);
});
const social=[['GitHub',C.github],['LinkedIn',C.linkedin],['Email',C.email&&`mailto:${C.email}`],['Instagram',C.instagram],['Portfolio',C.portfolio],['X',C.x]].filter(x=>x[1]);
for(const [n,] of social)await save(`social-${n.toLowerCase()}`,300,72,t=>R(24,27,18,18,t.s[3],0)+T(60,43,n,t.text,20));
await save('footer',1280,150,t=>{let o=T(40,45,'$ git push origin main',t.text,20);for(let i=0;i<48;i++)o+=R(40+i*25,66,20,20,t.s[3],i*.06);return o+T(40,122,'Everything up-to-date',t.muted,18)});

const pic=(n,alt,w,url)=>{if(!on(n))return'';const s=`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" alt="${esc(alt)}" width="${w}"></picture>`;return url?`<a href="${esc(url)}">${s}</a>`:s};
const md=[
  pic('header',`${C.name}, ${C.title}, ${C.location}`,'100%'),
  pic('about',`About: ${C.summary}`,'100%'),
  pic('career',`${C.education.filter(Boolean).join('. ')}. ${C.experience.filter(Boolean).join('. ')}`,'100%'),
  pic('stack',`Skills: ${C.skills.map(s=>s[0]).join(', ')}. ${C.soft}`,'100%'),
  pic('stats','GitHub activity statistics','49%')+'\n'+pic('languages','Programming languages','49%'),
  pic('streak','Contribution graph and streaks','100%'),
  pic('projects-title','Projects','100%'),
  projects.map((p,i)=>pic(`project-${i}`,`${p.name}: ${p.desc}`,'49%',p.live||p.repo)).join('\n'),
  projects.filter(p=>p.live&&p.repo).map(p=>`<a href="${esc(p.repo)}">${esc(p.name)} repository</a>`).join(' | '),
  social.map(([n,u])=>pic(`social-${n.toLowerCase()}`,n,'23%',u)).join('\n'),
  pic('footer','git push origin main: Everything up-to-date','100%')
].filter(x=>x.trim()).map(x=>`<p align="center">\n${x}\n</p>`).join('\n');
await writeFile(at('../README.md'),md+'\n');
await writeFile(at('../preview/index.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile preview</title><style>body{max-width:1280px;margin:auto;padding:16px;background:#fff}body.d{background:#0d1117;color:#fff}p{margin:12px 0}img{max-width:100%}</style><button onclick="t()">Switch theme</button>\n${md.replace(/<source[^>]*>/g,'').replaceAll('src="profile/','src="../profile/')}\n<script>function t(){const d=document.body.classList.toggle('d');for(const i of document.images)i.src=i.src.replace(d?'-light.':'-dark.',d?'-dark.':'-light.')}</script>`);
console.log('Rendered cards, README.md, preview/index.html');
