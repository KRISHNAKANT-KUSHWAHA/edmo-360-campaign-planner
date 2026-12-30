"use client";
import {useState} from "react";
import AuditLogDrawer,{type AuditLogEntry} from "../../components/planner/AuditLogDrawer";

export default function History({id}:{id:string}) {
  const [entries,setEntries]=useState<AuditLogEntry[]>([]);
  const [open,setOpen]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [more,setMore]=useState(false);
  async function load(older=false) {
    setOpen(true);setLoading(true);setError("");
    try {
      const lastId = entries.at(-1)?.id;
      const res=await fetch("/api/audit?id="+id+(older && lastId?"&before="+lastId:""));
      if(!res.ok) throw Error();
      const data=await res.json();
      setEntries(older?[...entries,...data.events]:data.events);
      setMore(data.more);
    } catch {setError("Could not load activity. Please reopen history.");}
    finally {setLoading(false);}
  }
  return <>
    <button className="mb-4 inline-flex min-h-10 items-center font-medium text-teal-800 underline underline-offset-4" onClick={()=>load()}>View activity history</button>
    <AuditLogDrawer open={open} entries={entries} loading={loading} error={error} hasMore={more} onLoadMore={()=>load(true)} onClose={()=>setOpen(false)}/>
  </>;
}
