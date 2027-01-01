import { supabase } from "@/integrations/supabase/client";
export const APP_VERSION="2.0.0";
export interface BootstrapConfig{
 version:{latestVersion:string;minimumSupportedVersion:string;recommendedVersion:string;updateType:"none"|"recommended"|"required";blockAI:boolean};
 featureFlags:Record<string,boolean>;
 systemStatus:{operational:boolean;message:string;disabledFeatures:string[];estimatedRecovery?:string};
}
const CACHE_KEY="dipa_bootstrap",TTL=5*60*1000;
let cached:BootstrapConfig|null=null,lastFetch=0;
function platform(){return window.matchMedia?.("(display-mode: standalone)")?.matches?"pwa":"web"}
export async function fetchBootstrapConfig():Promise<BootstrapConfig>{
 if(cached&&Date.now()-lastFetch<TTL)return cached;
 try{
  const {data:session}=await supabase.auth.getSession(),token=session.session?.access_token;
  if(!token)throw new Error("No active session");
  const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const resp=await fetch(`${url}/functions/v1/system-bootstrap`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`,apikey:key},body:JSON.stringify({appVersion:APP_VERSION,platform:platform()})});
  if(!resp.ok)throw new Error("Bootstrap unavailable");
  const config=await resp.json() as BootstrapConfig;cached=config;lastFetch=Date.now();localStorage.setItem(CACHE_KEY,JSON.stringify(config));return config;
 }catch{
  try{const stored=localStorage.getItem(CACHE_KEY);if(stored)return JSON.parse(stored) as BootstrapConfig}catch{localStorage.removeItem(CACHE_KEY)}
  return {version:{latestVersion:APP_VERSION,minimumSupportedVersion:"1.0.0",recommendedVersion:APP_VERSION,updateType:"none",blockAI:false},featureFlags:{memory:false,fileUpload:false,webSearch:false,apiAccess:false,agentMode:false,imageGeneration:true},systemStatus:{operational:true,message:"Dipa services are available.",disabledFeatures:[]}};
 }
}
export function getCachedConfig(){return cached}
export function isFeatureEnabled(feature:string){return cached?.featureFlags[feature]??false}
