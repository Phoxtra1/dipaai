import { supabase } from "@/integrations/supabase/client";
export const AVAILABLE_MODELS=["di-v1.1","di-v1.2","di-v2.0","di-v3.0-agent"] as const;
export type DiModel=(typeof AVAILABLE_MODELS)[number];
export interface KeyConfig{monthlyBudgetCredits:number;modelWhitelist:DiModel[];rateLimitPerMin:number}
export interface UsageRecord{keyId:string;model:DiModel;requests:number;tokens:number;credits:number;month:string}
type UsageEvent={api_key_id:string|null;model:string;total_tokens:number;credits:number;created_at:string};
const DEFAULT:KeyConfig={monthlyBudgetCredits:0,modelWhitelist:[],rateLimitPerMin:0};
async function invoke<T>(action:string,body:Record<string,unknown>={}):Promise<T>{
 const {data,error}=await supabase.functions.invoke("api-key-manager",{body:{action,...body}});
 if(error)throw new Error(error.message||"API key service is unavailable.");
 if(data?.error)throw new Error(data.error);
 return data as T;
}
export function currentMonth(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`}
export async function getKeyConfig(id:string):Promise<KeyConfig>{try{const d=await invoke<{config:KeyConfig}>("get-config",{id});return d.config as KeyConfig}catch{return {...DEFAULT}}}
export async function setKeyConfig(id:string,cfg:KeyConfig){await invoke<{success:boolean}>("set-config",{id,config:cfg})}
export async function getUsage(keyId?:string,month=currentMonth()):Promise<UsageRecord[]>{
 try{const d=await invoke<{usage:UsageEvent[]}>("get-usage",{keyId,month}),groups=new Map<string,UsageRecord>();
  for(const row of d.usage||[]){const id=row.api_key_id||"",k=`${id}|${row.model}`,v=groups.get(k)||{keyId:id,model:row.model as DiModel,requests:0,tokens:0,credits:0,month};v.requests++;v.tokens+=row.total_tokens||0;v.credits+=Number(row.credits)||0;groups.set(k,v)}
  return [...groups.values()];
 }catch{return []}
}
export async function getMonthlySpend(id:string,month=currentMonth()){return (await getUsage(id,month)).reduce((s,r)=>s+r.credits,0)}
export async function recordUsage(o:{keyId:string;model:string;tokens:number;credits?:number;requests?:number;month?:string}){try{await invoke<{success:boolean}>("record-usage",{keyId:o.keyId,model:o.model,tokens:o.tokens,credits:o.credits})}catch{/* metering must not interrupt a request */}}
