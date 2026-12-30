import { plannerAccess } from "../../../auth";
import { db } from "../../../lib/db";
import { z } from "zod";

export async function GET(req:Request) {
  const access = await plannerAccess();
  if (access.status!==200) return new Response(null,{status:access.status});
  const params = new URL(req.url).searchParams;
  const briefId=params.get("id");
  const before=params.get("before");
  if (!z.uuid().safeParse(briefId).success || (before && !/^\d{1,18}$/.test(before)))
    return new Response(null,{status:400});
  const events=await db.auditLog.findMany({
    where:{briefId,...(before?{id:{lt:BigInt(before)}}:{})},
    orderBy:{id:"desc"},take:31,include:{actor:{select:{email:true,role:true}}}
  });
  return Response.json({events:events.slice(0,30).map(e=>({...e,id:String(e.id)})),more:events.length>30},
    {headers:{"Cache-Control":"private, no-store"}});
}
