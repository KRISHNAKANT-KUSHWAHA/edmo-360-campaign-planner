import { plannerAccess, signOut } from "../../auth";
import { redirect } from "next/navigation";
import { db } from "../../lib/db";
import Workspace from "./Workspace";

export default async function Planner() {
  const access = await plannerAccess();
  if (access.status === 401) redirect("/");
  const briefs = access.status === 200 ? await db.campaignBrief.findMany({
    orderBy: { createdAt: "desc" }, include: { plan: { include: { options: true, assets: true } } }
  }) : [];
  return <main className="mx-auto max-w-7xl px-4 pb-24 pt-4 sm:px-8">
    <form className="mb-3 flex justify-end" action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
      <button className="float-right text-teal-800">Sign out</button>
    </form>
    {access.status === 403 && <h1 className="mb-6 text-3xl font-bold">Access denied</h1>}
    {access.status === 403 ? "Only Marketing can access this planner." :
      <Workspace initial={briefs}/>}
  </main>;
}

