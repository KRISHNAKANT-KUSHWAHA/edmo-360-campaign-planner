import "dotenv/config";
import assert from "node:assert/strict";
const origin = process.argv.includes("--merged") ? "http://127.0.0.1:3201" : "http://127.0.0.1:3199";
for (const [name, role, expected] of [["advisor","ADMISSIONS",403],["marketing","MARKETING",200]]) {
  const jar = new Map();
  async function request(path, init={}) {
    const res = await fetch(origin+path, {
      ...init, redirect:"manual",
      headers:{origin,cookie:[...jar.values()].join("; "),...init.headers}
    });
    for (const raw of res.headers.getSetCookie()) jar.set(raw.split("=")[0],raw.split(";")[0]);
    return res;
  }
  assert.equal((await request("/api/briefs")).status,401);
  const {csrfToken} = await (await request("/api/auth/csrf")).json();
  await request("/api/auth/callback/credentials",{
    method:"POST",body:new URLSearchParams({csrfToken,email:name+"@example.edu",password:process.env[role+"_PASSWORD"]})
  });
  const res=await request("/api/briefs");
  console.log(role,"GET",res.status);
  assert.equal(res.status,expected);
  const flow = await request("/api/flow",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
  assert.equal(flow.status,expected===403?403:422);
  for(const method of ["POST","PATCH"]) {
    const attempt=await request("/api/briefs",{method,headers:{"Content-Type":"application/json"},body:"{}"});
    assert.equal(attempt.status,expected===403?403:422);
  }
  const page=await request("/planner");
  assert.equal(page.status,200);
  const html=await page.text();
  assert.ok(html.includes(expected===403?"Access denied":"Campaign Overview"));
  assert.equal(html.includes("Open campaign planner chat assistant"),expected===200);
  console.log(role,"page and write checks passed");
  if(expected===403) {
    assert.equal((await request("/api/audit")).status,403);
    continue;
  }
  if (!process.argv.includes("--simulate")) continue;
  async function send(path, payload, status=200, method="POST") {
    const response=await request("/api/"+path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    console.log(payload.action||method,response.status);
    if (response.status!==status && response.status===422) console.log((await response.clone().json()).error);
    assert.equal(response.status,status);
    return response.json();
  }
  let b=await send("briefs",{title:"Demo · Online MBA webinar",eventType:"Webinar",program:"Online MBA",
    startsAt:new Date(Date.now()+30*86400000).toISOString(),timeZone:"America/New_York",audience:"Prospective students",
    registrationGoal:100,paidBudgetCents:400000},201);
  const base=()=>({id:b.id,version:b.version});
  b=await send("briefs",{...base(),options:b.plan.options.map(({channel,budgetCents})=>({channel,budgetCents,selected:channel==="GOOGLE_SEARCH"}))},200,"PATCH");
  b=await send("flow",{...base(),action:"generate"});
  assert.equal(b.plan.assets.length,3);
  await send("flow",{...base(),action:"launch",confirmed:true},422);
  const assetId=b.plan.assets.find(a=>a.kind==="AD").id;
  b=await send("flow",{...base(),action:"edit",assetId,content:{headline:"Guaranteed admission",description:"Register today"}});
  await send("flow",{...base(),action:"approve",assetId},422);
  b=await send("flow",{...base(),action:"regenerate",assetId});
  for(const a of b.plan.assets) b=await send("flow",{...base(),action:"approve",assetId:a.id});
  b=await send("flow",{...base(),action:"launch",confirmed:true});
  assert.equal(b.plan.status,"LAUNCHED");
  await send("flow",{...base(),action:"launch",confirmed:true},409);
  const audit=await (await request("/api/audit?id="+b.id)).json();
  assert.equal(audit.events[0].action,"LAUNCHED");
  console.log("Verified audit events",audit.events.length);
}
