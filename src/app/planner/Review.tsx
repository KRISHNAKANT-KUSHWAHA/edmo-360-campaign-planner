"use client";
import { useState } from "react";
import type { Asset } from "@prisma/client";
import { problem } from "../../lib/assets";
import { estimate, totals, type Option } from "../../lib/forecast";
import AssetReviewCard,{type AssetContent} from "../../components/planner/AssetReviewCard";
import LaunchConfirmationModal from "../../components/planner/LaunchConfirmationModal";
import { assetName } from "../../lib/chat";

function toCard(a:Asset):AssetContent {
  const c=a.content as Record<string,string>;
  if(a.kind==="AD") return {headline:c.headline,description:c.description};
  if(a.kind==="LANDING_PAGE") return {heading:c.heading,body:c.body,cta:c.callToAction};
  return {title:c.title,fields:[
    {key:"email",type:"email",label:c.emailLabel,required:true},
    {key:"emailConsent",type:"checkbox",label:c.consentLabel,required:false,defaultChecked:false}
  ]};
}
function fromCard(c:AssetContent) {
  if ("cta" in c) return {heading:c.heading,body:c.body,callToAction:c.cta};
  if ("fields" in c) return {title:c.title,emailLabel:c.fields[0].label,consentLabel:c.fields[1].label};
  return c;
}

export default function Review({title,plan,run,busy,setDirty}:{
  title:string; plan:{assets:Asset[];status:string;options:Option[]};
  run:(action:string, data?:object)=>Promise<void>; busy:boolean;setDirty:(v:boolean)=>void;
}) {
  const [editing,setEditing]=useState("");
  const [modal,setModal]=useState(false);
  const live=plan.status==="LAUNCHED";
  const count=plan.assets.filter(a=>a.approvedAt).length;
  const selected=plan.options.filter(o=>o.selected);
  const {spend,registrations}=totals(selected);
  const items=selected.map(o=>({label:o.channel.replace("_"," "),budgetCents:o.budgetCents,estimatedRegistrations:estimate(o),status:"Approved"}));
  return <section className="my-6">
    <div className="mb-6 rounded-xl bg-teal-950 p-6 text-white">
      <h2 className="text-xl font-bold">{live?"Simulated launch complete":count+" of "+plan.assets.length+" assets approved"}</h2>
      <p className="my-2">{items.map(i=>i.label).join(" · ")} · ${(spend/100).toFixed(2)} · {registrations} estimated registrations</p>
      {live?<p>No ads published or funds spent. The launched assets are listed below.</p>:
        <button disabled={busy||!!editing||count!==selected.length+2} className="rounded-lg bg-white px-4 py-2 font-semibold text-teal-950 disabled:opacity-50"
          onClick={()=>setModal(true)}>Review launch</button>}
    </div>
    <LaunchConfirmationModal open={modal} campaignTitle={title} items={items} totalBudgetCents={spend}
      totalEstimatedRegistrations={registrations} onCancel={()=>setModal(false)} onConfirmLaunch={()=>run("launch",{confirmed:true})}/>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      {[...plan.assets].sort((a,b)=>assetName(a).localeCompare(assetName(b))).map(a=>{
        const issue=problem(a,a.content as Record<string,string>);
        return <fieldset key={a.id} disabled={busy||!!editing&&editing!==a.id} className="min-w-0">
          <AssetReviewCard id={a.id} kind={a.kind} channel={a.channel} content={toCard(a)} revision={a.revision}
            approvedRevision={a.approvedRevision} approvedAt={a.approvedAt?new Date(a.approvedAt).toISOString():null}
            validationErrors={issue?[issue]:[]} readOnly={live}
            onDirty={id=>{setEditing(id);setDirty(Boolean(id));}}
            onSave={(assetId,c)=>run("edit",{assetId,content:fromCard(c)})}
            onRegenerate={assetId=>run("regenerate",{assetId})} onApprove={assetId=>run("approve",{assetId})}/>
        </fieldset>;
      })}
    </div>
  </section>;
}
