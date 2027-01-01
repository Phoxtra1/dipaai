import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.98.0";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const envPrefix=(env:string)=>env==="production"?"live":env==="staging"?"stg":"dev";
function newSecret(env:string){const bytes=crypto.getRandomValues(new Uint8Array(24));const hex=Array.from(bytes).map(b=>b.toString(16).padStart(2,"0")).join("").slice(0,40);return `dipa_sk_${envPrefix(env)}_${hex}`}
async function hash(secret:string){const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,"0")).join("")}
function mask(secret:string){return `${secret.slice(0,12)}…${secret.slice(-4)}`}
serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed."},405);
 try{
  const auth=req.headers.get("Authorization"),url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!auth?.startsWith("Bearer ")||!url||!anon||!service)return json({error:"Please sign in to continue."},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:authData,error:authError}=await userClient.auth.getUser();
  if(authError||!authData.user)return json({error:"Your session is invalid or has expired."},401);
  const userId=authData.user.id,db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const body=await req.json(),action=String(body.action||"");
  if(action==="list"){
   const {data,error}=await db.from("api_keys").select("*").eq("user_id",userId).order("created_at",{ascending:false}).limit(100);
   if(error)throw error;return json({keys:data||[]});
  }
  if(action==="create"){
   const env=["development","staging","production"].includes(body.env)?body.env:"development";
   const secret=newSecret(env),name=String(body.name||"Untitled key").trim().slice(0,120)||"Untitled key";
   const {data,error}=await db.from("api_keys").insert({user_id:userId,name,env,key_prefix:secret.slice(0,16),key_hash:await hash(secret),masked_key:mask(secret),status:"active",monthly_budget_credits:0,model_whitelist:[],rate_limit_per_min:0}).select("*").single();
   if(error)throw error;return json({key:data,secret});
  }
  if(action==="revoke"||action==="delete"){
   const id=String(body.id||"");if(!id)return json({error:"API key ID is required."},400);
   const result=action==="revoke"
    ?await db.from("api_keys").update({status:"revoked",revoked_at:new Date().toISOString()}).eq("id",id).eq("user_id",userId)
    :await db.from("api_keys").delete().eq("id",id).eq("user_id",userId);
   if(result.error)throw result.error;return json({success:true});
  }
  if(action==="rotate"){
   const id=String(body.id||"");const {data:current,error:readError}=await db.from("api_keys").select("env").eq("id",id).eq("user_id",userId).single();
   if(readError||!current)return json({error:"API key not found."},404);
   const secret=newSecret(current.env),{data,error}=await db.from("api_keys").update({key_prefix:secret.slice(0,16),key_hash:await hash(secret),masked_key:mask(secret),status:"active",revoked_at:null,rotated_at:new Date().toISOString()}).eq("id",id).eq("user_id",userId).select("*").single();
   if(error)throw error;return json({key:data,secret});
  }
  if(action==="get-config"){
   const {data,error}=await db.from("api_keys").select("monthly_budget_credits,model_whitelist,rate_limit_per_min").eq("id",String(body.id||"")).eq("user_id",userId).single();
   if(error)throw error;return json({config:{monthlyBudgetCredits:Number(data.monthly_budget_credits)||0,modelWhitelist:data.model_whitelist||[],rateLimitPerMin:Number(data.rate_limit_per_min)||0}});
  }
  if(action==="set-config"){
   const cfg=body.config||{},id=String(body.id||"");
   const {error}=await db.from("api_keys").update({monthly_budget_credits:Math.max(0,Number(cfg.monthlyBudgetCredits)||0),model_whitelist:Array.isArray(cfg.modelWhitelist)?cfg.modelWhitelist:[],rate_limit_per_min:Math.max(0,Math.round(Number(cfg.rateLimitPerMin)||0))}).eq("id",id).eq("user_id",userId);
   if(error)throw error;return json({success:true});
  }
  if(action==="get-usage"){
   const month=String(body.month||new Date().toISOString().slice(0,7)),match=month.match(/^(\d{4})-(\d{2})$/);
   if(!match)return json({error:"Invalid usage month."},400);
   const start=`${match[1]}-${match[2]}-01T00:00:00.000Z`,end=new Date(Date.UTC(Number(match[1]),Number(match[2]),1)).toISOString();
   let query=db.from("usage_events").select("api_key_id,model,total_tokens,credits,created_at").eq("user_id",userId).gte("created_at",start).lt("created_at",end).limit(1000);
   if(body.keyId)query=query.eq("api_key_id",String(body.keyId));
   const {data,error}=await query;if(error)throw error;return json({usage:data||[]});
  }
  if(action==="record-usage"){
   const keyId=body.keyId?String(body.keyId):null;
   if(keyId){const {data:key,error}=await db.from("api_keys").select("id").eq("id",keyId).eq("user_id",userId).maybeSingle();if(error||!key)return json({error:"API key not found."},404)}
   const tokens=Math.max(0,Math.round(Number(body.tokens)||0));
   const {error}=await db.from("usage_events").insert({api_key_id:keyId,user_id:userId,model:String(body.model||"unknown"),prompt_tokens:Math.max(0,Math.round(Number(body.promptTokens)||0)),completion_tokens:tokens,total_tokens:Math.max(tokens,Math.round(Number(body.totalTokens)||tokens)),credits:Math.max(0,Number(body.credits)||tokens/1000),status_code:Math.round(Number(body.statusCode)||200),streamed:Boolean(body.streamed)});
   if(error)throw error;return json({success:true});
  }
  return json({error:"Unknown API key action."},400);
 }catch(error){console.error("API key manager error",error);return json({error:"The API key operation could not be completed."},500)}
});
