import {parseChatIntent} from "../components/chat/chatIntentParser";
import type {Asset} from "@prisma/client";
import {fields,problem} from "./assets";
import {totals,type Option} from "./forecast";

export type ChatContext={title:string;plan:{status:string;options:Option[];assets:Asset[]}};
export type Proposal={summary:string;action:string;data:Record<string,unknown>};
export const sample="Plan a webinar for the Online MBA on Jan 14 with $4,000";
const names={GOOGLE_SEARCH:"Google",META:"Meta",LINKEDIN:"LinkedIn",RETARGETING:"Retargeting"};
const dollars=(n:number)=>"$"+(n/100).toFixed(2);
export const assetName=(a:Asset)=>a.channel?names[a.channel]+" ad":a.kind==="LANDING_PAGE"?"landing page":"registration form";
function money(s:string) {
  const match=s.match(/\$\s*([\d,]+(?:\.\d{1,2})?)(?![\d.])/);
  if (!match || !/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(match[1])) throw Error("Use a USD amount such as $4,000.");
  return Math.round(Number(match[1].replaceAll(",",""))*100);
}
export function propose(s:string,b?:ChatContext,now=new Date()):Proposal {
  s=s.trim();
  const intent=parseChatIntent(s,now,Intl.DateTimeFormat().resolvedOptions().timeZone);
  if(intent.type==="CREATE_BRIEF") return {action:"create",summary:intent.summary,data:{...intent.brief}};
  if(intent.type==="UNKNOWN" && /^(plan|create|schedule|organize)/i.test(s)) throw Error(intent.summary);
  if (!b?.plan) throw Error("Start with “"+sample+"”.");
  const {options,assets,status}=b.plan;
  if(status==="LAUNCHED") throw Error("This campaign is locked. Start a new plan.");
  const selected=options.filter(o=>o.selected);
  const summary=b.title+" · "+selected.map(o=>names[o.channel]).join(", ")+" · "+dollars(totals(options).spend);
  if (status==="PROPOSED") {
    if (intent.type==="APPROVE_PLAN") {
      if (!selected.length) throw Error("Select channels first.");
      return {action:"generate",summary:"Approve and lock "+summary+"? Generate all drafts.",data:{}};
    }
    if (!/^(select|choose|add|remove|deselect|set|use)\b/i.test(s)) throw Error("Try “select all”, “set Google to $500” or “approve plan”.");
    const rows=options.filter(o=>new RegExp("\\b(all|"+names[o.channel]+")\\b","i").test(s));
    if (!rows.length || (s.includes("$") && rows.length>1)) throw Error("Name one channel per budget change.");
    const edits=options.map(o=>({channel:o.channel,selected:rows.includes(o)? !/^(remove|deselect)/i.test(s):o.selected,
      budgetCents:rows.includes(o)&&s.includes("$")?money(s):o.budgetCents}));
    return {action:"options",summary:"Save selection · "+(edits.filter(o=>o.selected).map(o=>names[o.channel]+" "+dollars(o.budgetCents)).join(", ")||"None"),data:{options:edits}};
  }
  if (intent.type==="LAUNCH_CAMPAIGN") {
    if (!assets.length || assets.some(a=>a.approvedRevision!==a.revision)) throw Error("Approve every draft first.");
    return {action:"launch",summary:"Simulate launch and lock "+summary+"?",data:{confirmed:true}};
  }
  const action=intent.type==="APPROVE_ASSET"?"approve":intent.type==="REGENERATE_ASSET"?"regenerate":/^edit\b/i.test(s)?"edit":undefined;
  const target=s.split(/:|=/)[0].replace(/facebook|instagram/gi,"Meta").replace(/\bretarget\b/gi,"Retargeting");
  const found=assets.filter(a=>new RegExp("\\b"+(a.channel?names[a.channel]:a.kind==="LANDING_PAGE"?"landing":"form")+"\\b","i").test(target));
  if (!action || found.length!==1) throw Error("Name one draft, e.g. “approve landing page”, “regenerate form” or “edit Google headline: Explore MBA”.");
  const a=found[0],content=a.content as Record<string,string>;
  const data={assetId:a.id};
  if (action==="edit") {
    const key=fields[a.kind].find(k=>target.toLowerCase().replaceAll(" ","").endsWith(k.toLowerCase()));
    const text=s.match(/[:=]\s*(.+)/)?.[1];
    if (!key||!text) throw Error("Specify field and text, e.g. “edit landing heading: Meet our team”.");
    return {action,summary:"Change "+assetName(a)+" "+key+" to "+text,data:{...data,content:{...content,[key]:text}}};
  }
  if(action==="approve"){
    if(a.approvedAt) throw Error("Already approved.");
    const issue=problem(a,content);
    if(issue) throw Error(issue);
  }
  return {action,summary:action==="approve"?"Approve "+assetName(a)+" v"+a.revision+"? "+Object.values(content).join(" · "):"Replace "+assetName(a)+" and reset approval?",data};
}
