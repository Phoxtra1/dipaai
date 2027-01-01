import { supabase } from "@/integrations/supabase/client";
export const AVAILABLE_MODELS=["di-v1.1","di-v1.2","di-v2.0","di-v3.0-agent"] as const;
export type DiModel=(typeof AVAILABLE_MODELS)[number];
export interface KeyConfig{monthlyBudgetCredits:number;modelWhitelist:DiModel[];rateLimitPerMin:number}
export interface UsageRecord{keyId:string;model:DiModel;requests:number;tokens:number;credits:number;month:string}
const DEFAULT:KeyConfig={monthlyBudgetCredits:0,modelWhitelist:[],rateLimitPerMin:0};
export function currentMonth(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`}
export async function getKeyConfig(id:string):Promise<KeyConfig>{const {data,error}=await supabase.from("api_keys").select("monthly_budget_credits,model_whitelist,rate_limit_per_min").eq("id",id).single();if(error||!data)return {...DEFAULT};return {monthlyBudgetCredits:Number(data.monthly_budget_credits)||0,modelWhitelist:(data.model_whitelist||[]) as DiModel[],rateLimitPerMin:Number(data.rate_limit_per_min)||0}}
export async function setKeyConfig(id:string,cfg:KeyConfig){const {error}=await supabase.from("api_keys").update({monthly_budget_credits:cfg.monthlyBudgetCredits,model_whitelist:cfg.modelWhitelist,rate_limit_per_min:cfg.rateLimitPerMin}).eq("id",id);if(error)throw new Error("Could not save API key limits.")}
export async function getUsage(keyId?:string,month=currentMonth()):Promise<UsageRecord[]>{
 const [y,m]=month.split("-").map(Number),start=new Date(y,m-1,1).toISOString(),end=new Date(y,m,1).toISOString();
 let q=supabase.from("usage_events").select("api_key_id,model,total_tokens,credits,created_at").gte("created_at",start).lt("created_at",end).limit(1000);if(keyId)q=q.eq("api_key_id",keyId);
 const {data,error}=await q;if(error||!data)return [];const groups=new Map<string,UsageRecord>();
 for(const row of data){const id=row.api_key_id||"",k=`${id}|${row.model}`,v=groups.get(k)||{keyId:id,model:row.model as DiModel,requests:0,tokens:0,credits:0,month};v.requests++;v.tokens+=row.total_tokens||0;v.credits+=Number(row.credits)||0;groups.set(k,v)}return [...groups.values()]
}
export async function getMonthlySpend(id:string,month=currentMonth()){return (await getUsage(id,month)).reduce((s,r)=>s+r.credits,0)}
export async function recordUsage(o:{keyId:string;model:string;tokens:number;credits?:number;requests?:number;month?:string}){const {data}=await supabase.auth.getUser();if(!data.user)return;const tokens=Math.max(0,Math.round(o.tokens||0));await supabase.from("usage_events").insert({api_key_id:o.keyId,user_id:data.user.id,model:o.model,prompt_tokens:0,completion_tokens:tokens,total_tokens:tokens,credits:o.credits??tokens/1000,status_code:200})}
