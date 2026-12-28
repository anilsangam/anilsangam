import {writeFile,mkdir,readFile} from 'node:fs/promises';
const dir=new URL('./',import.meta.url), cfg=JSON.parse(await readFile(new URL('config.json',dir)));
const token=process.env.GITHUB_TOKEN;
if(!token){console.log('Set GITHUB_TOKEN to fetch live data. Cards will say "Sample data".');process.exit(0)}
async function gql(query,variables){
  const r=await fetch('https://api.github.com/graphql',{method:'POST',headers:{authorization:`bearer ${token}`,'user-agent':'profile-cards'},body:JSON.stringify({query,variables})});
  const j=await r.json();
  if(j.errors)console.warn(j.errors.map(e=>e.message).join('; '));
  if(!r.ok||!j.data?.user)throw new Error(`GitHub request failed (${r.status})`);
  return j.data.user;
}
try{
  const login=cfg.user;
  const u=await gql(`query($login:String!){user(login:$login){followers{totalCount} pullRequests{totalCount} issues{totalCount} contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`,{login});
  let after=null,repos=[],total=0;
  do{
    const p=(await gql(`query($login:String!,$after:String){user(login:$login){repositories(first:100,after:$after,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false){totalCount pageInfo{hasNextPage endCursor} nodes{stargazerCount languages(first:100){edges{size node{name}}}}}}}`,{login,after})).repositories;
    repos.push(...p.nodes.filter(Boolean));total=p.totalCount;
    after=p.pageInfo.hasNextPage?p.pageInfo.endCursor:null;
  }while(after);
  const languages={};
  for(const r of repos)for(const e of r.languages?.edges??[])languages[e.node.name]=(languages[e.node.name]??0)+e.size;
  const c=u.contributionsCollection;
  const out={followers:u.followers?.totalCount??null,prs:u.pullRequests?.totalCount??null,issues:u.issues?.totalCount??null,commits:c?.totalCommitContributions??null,repos:total,stars:repos.reduce((a,r)=>a+r.stargazerCount,0),total:c?.contributionCalendar.totalContributions??null,days:c?.contributionCalendar.weeks.flatMap(w=>w.contributionDays)??[],languages};
  await mkdir(new URL('data/',dir),{recursive:true});
  await writeFile(new URL('data/github.json',dir),JSON.stringify(out,null,1));
  console.log('Saved profile/data/github.json');
}catch(e){console.warn(e.message,'- keeping previous data if any.')}
