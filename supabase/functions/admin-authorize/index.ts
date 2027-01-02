import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.98.0";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 try{
  const auth=req.headers.get("Authorization"),url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!auth?.startsWith("Bearer ")||!url||!anon||!service)return new Response(JSON.stringify({error:"Authentication service unavailable."}),{status:503,headers:{...cors,"Content-Type":"application/json"}});
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await userClient.auth.getUser();
  if(error||!data.user)return new Response(JSON.stringify({error:"Please sign in again."}),{status:401,headers:{...cors,"Content-Type":"application/json"}});
  const adminClient=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:rows,error:roleError}=await adminClient.from("user_roles").select("role").eq("user_id",data.user.id);
  if(roleError){console.error("role lookup failed",roleError);return new Response(JSON.stringify({error:"Could not verify administrator permissions."}),{status:503,headers:{...cors,"Content-Type":"application/json"}})}
  return new Response(JSON.stringify({roles:(rows||[]).map(r=>String(r.role))}),{headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
 }catch(e){console.error("admin authorization error",e);return new Response(JSON.stringify({error:"Could not verify account permissions."}),{status:500,headers:{...cors,"Content-Type":"application/json"}})}
});
