"use client";

import { useState } from "react";
import { CampaignDashboard } from "../../components/dashboard/CampaignDashboard";
import CampaignStepper from "../../components/ui/CampaignStepper";
import PlannerChatPanel from "../../components/chat/PlannerChatPanel";
import History from "./History";
import Review from "./Review";
import type { Asset } from "@prisma/client";
import BriefForm from "../../components/brief/BriefForm";
import { formatUsdFromCents as usd } from "../../components/brief/briefValidation";
import { estimate, totals, type Option } from "../../lib/forecast";

type Brief = {
  id: string; title: string; registrationGoal: number; paidBudgetCents: number;
  version: number; plan: { options: Option[]; status: string; assets: Asset[] } | null;
};
async function write(method: string, data: unknown): Promise<Brief> {
  const response = await fetch(method === "FLOW" ? "/api/flow" : "/api/briefs", {
    method: method === "FLOW" ? "POST" : method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
  });
  if (response.status === 401) throw Error("Sign in again to save.");
  if (!response.ok) throw Error((await response.json().catch(() => null))?.error || "Could not save. Please retry.");
  return response.json();
}

export default function Workspace({ initial }: { initial: Brief[] }) {
  const [briefs, setBriefs] = useState(initial);
  const [id, setId] = useState<string | null>(null);
  const brief = briefs.find(b => b.id === id);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [generating,setGenerating] = useState(false);
  const [message,setMessage] = useState("");
  async function run(action:string, extra = {}) {
    setBusy(true);
    setGenerating(action === "generate");
    setMessage("");
    try { saved(await write("FLOW",{id,version:brief.version,action,...extra})); }
    catch (e) { setMessage(e.message); throw e; }
    finally { setBusy(false); setGenerating(false); }
  }
  function saved(b: Brief) {
    setBriefs(old => [b, ...old.filter(item => item.id !== b.id)]);
    setId(b.id);
    setDirty(false);
  }
  return <>
    {id===null ? <CampaignDashboard campaigns={briefs} onCreateCampaign={()=>setId("")} onOpenCampaign={setId}/> :
    <button disabled={busy} className="mb-5 font-medium text-teal-800" onClick={()=>{
      if(dirty && !confirm("Discard your unsaved changes?")) return;
      setId(null);setDirty(false);setMessage("");
    }}>← Campaign overview</button>}
    {id!==null && briefs.length > 0 && <label className="mb-6 block text-sm font-medium">Campaign
      <select disabled={busy} value={id} onChange={e => {
        if (!dirty || confirm("Discard unsaved budget and selection changes?")) {
          setDirty(false); setMessage("");
          setId(e.target.value);
        }
      }} className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3">
        <option value="">+ Create new brief</option>
        {briefs.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
      </select>
    </label>}
    {brief && <History key={brief.id+brief.version} id={brief.id}/>}
    <PlannerChatPanel brief={brief} blocked={busy||dirty} execute={async ({action,data})=>{
      if(action!=="create" && action!=="options") return run(action,data);
      setBusy(true);setMessage("");
      try {saved(await write(action==="create"?"POST":"PATCH",action==="create"?data:{id,version:brief.version,...data}));}
      finally {setBusy(false);}
    }}/>
    {id!==null && <><CampaignStepper currentStep={!brief?.plan ? 1 : generating ? 3 : brief.plan.status === "PROPOSED" ? 2 : brief.plan.assets.every(a=>a.approvedAt) ? 5 : 4}/>
    {message && <p role="alert" className="my-4 text-rose-800">{message}</p>}
    {brief?.plan && brief.plan.status !== "PROPOSED" ?
      <Review title={brief.title} key={brief.id + brief.version} plan={brief.plan} busy={busy} run={run} setDirty={setDirty}/> :
    brief?.plan ? <><Options key={brief.id + brief.version} brief={brief} busy={busy} dirty={dirty}
      edit={() => setDirty(true)} save={async options => {
        setBusy(true);
        try { saved(await write("PATCH", { id, version: brief.version, options })); }
        finally { setBusy(false); }
      }}/>
      <button className="mt-4 rounded-lg bg-teal-900 p-3 text-white disabled:opacity-50 sm:ml-3"
        disabled={dirty || busy || !brief.plan.options.some(o=>o.selected)}
        onClick={()=>run("generate").catch(()=>{})}>{generating?"Generating drafts…":"Approve plan & generate drafts"}</button>
      </> : <BriefForm onSubmit={async data => {
        setBusy(true);
        try { saved(await write("POST", data)); window.scrollTo(0,0); }
        finally { setBusy(false); }
      }}/>}</>}
  </>;
}

type Edit = Pick<Option, "channel" | "budgetCents" | "selected">;
function Options({brief, busy, dirty, edit, save}: {
  brief: Brief; busy: boolean; dirty: boolean; edit: () => void; save: (options: Edit[]) => Promise<void>
}) {
  const [rows,setRows] = useState(() => brief.plan!.options.map(o => ({...o, dollars: (o.budgetCents/100).toFixed(2)})));
  const [error,setError] = useState("");
  const options = rows.map(row => ({ ...row, budgetCents: Math.round(Number(row.dollars)*100) }));
  const { spend, registrations } = totals(options);
  const over = spend > brief.paidBudgetCents;
  const invalid = options.some(o => !/^\d+(\.\d{1,2})?$/.test(o.dollars) || o.budgetCents > 2147483647 || (o.selected && !o.budgetCents));
  function update(i: number, patch: { selected?: boolean; dollars?: string }) {
    setRows(old => old.map((o,j) => i === j ? {...o,...patch} : o));
    setError("");
    edit();
  }
  return <section>
    <h2 className="mb-3 text-xl font-semibold">Recommended channels</h2>
    <div aria-live="polite" className="mb-5 rounded-xl bg-teal-950 p-5 text-white">
      {invalid ? "Enter valid USD amounts. Selected budgets must be positive." :
        <>{registrations} / {brief.registrationGoal} estimated registrations · {usd(spend)} of {usd(brief.paidBudgetCents)} selected
        {over && <p className="text-amber-200">Reduce spend by {usd(spend - brief.paidBudgetCents)}.</p>}</>}
    </div>
    <fieldset disabled={busy || brief.plan!.status !== "PROPOSED"} className="grid gap-4 md:grid-cols-2">
      {options.map((o,i) => <div key={o.channel} className={"rounded-xl border bg-white p-5 " + (o.selected ? "border-teal-600" : "border-slate-200")}>
        <label className="font-semibold"><input type="checkbox" checked={o.selected} className="mr-3 accent-teal-800"
          onChange={e => update(i,{selected:e.target.checked})}/>
          {{GOOGLE_SEARCH:"Google Search",LINKEDIN:"LinkedIn",META:"Meta",RETARGETING:"Retargeting"}[o.channel]}</label>
        <p className="mt-3 text-sm text-teal-800">{o.audience}</p>
        <p className="my-3 text-sm text-slate-600">{o.rationale}</p>
        <label className="text-sm">Budget (USD)
          <input inputMode="decimal" className="ml-2 w-32 rounded border border-slate-300 p-2" value={o.dollars}
            onChange={e => update(i,{dollars:e.target.value})}/></label>
        <p className="mt-3 text-sm">{invalid ? "—" : estimate(o)} registrations at {usd(o.costPerRegistrationCents)} each</p>
      </div>)}
    </fieldset>
    {error && <p role="alert" className="mt-3 text-rose-800">{error}</p>}
    <button disabled={!dirty || busy || invalid || over} className="mt-5 rounded-lg bg-teal-800 px-5 py-3 text-white disabled:opacity-60"
      onClick={() => save(options.map(({channel,budgetCents,selected}) => ({channel,budgetCents,selected})))
        .catch(err => setError(err.message))}>{busy ? "Saving…" : dirty ? "Save selections" : "Saved"}</button>
  </section>;
}
