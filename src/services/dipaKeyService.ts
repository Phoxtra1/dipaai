import { supabase } from "@/integrations/supabase/client";
export type KeyEnv="development"|"staging"|"production";
export type DipaApiKey={id:string;name:string;masked_key:string;created_at:string;last_used_at?:string|null;status:"active"|"revoked";env?:KeyEnv;revealed?:boolean;rotated_at?:string|null};
export const KEY_ENVS:KeyEnv[]=["development","staging","production"];
const SECRET_STORE="dipa_api_key_secrets";
function readSecrets():Record<string,string>{try{return JSON.parse(localStorage.getItem(SECRET_STORE)||"{}")}catch{return {}}}
function writeSecrets(v:Record<string,string>){localStorage.setItem(SECRET_STORE,JSON.stringify(v))}
function prefix(env:KeyEnv){return env==="production"?"live":env==="staging"?"stg":"dev"}
function randomSecret(env:KeyEnv="development"){const bytes=new Uint8Array(24);crypto.getRandomValues(bytes);const body=Array.from(bytes).map(b=>b.toString(16).padStart(2,"0")).join("").slice(0,40);return `dipa_sk_${prefix(env)}_${body}`}
async function hashSecret(secret:string){const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));return Array.from(new Uint8Array(d)).map(b=>b.toString(16).padStart(2,"0")).join("")}
function mask(secret:string){return `${secret.slice(0,12)}…${secret.slice(-4)}`}
type KeyRow={id:string;name:string;masked_key:string;created_at:string;last_used_at:string|null;status:string;env:string;rotated_at:string|null};
function toKey(r:KeyRow):DipaApiKey{return {id:r.id,name:r.name,masked_key:r.masked_key,created_at:r.created_at,last_used_at:r.last_used_at,status:r.status==="revoked"?"revoked":"active",env:r.env as KeyEnv,revealed:!!readSecrets()[r.id],rotated_at:r.rotated_at}}
export type KeySource="supabase";
async function userId(){const {data,error}=await supabase.auth.getUser();if(error||!data.user)throw new Error("Sign in to manage Dipa API keys.");return data.user.id}
export async function listKeys():Promise<{keys:DipaApiKey[];source:KeySource}>{const uid=await userId();const {data,error}=await supabase.from("api_keys").select("*").eq("user_id",uid).order("created_at",{ascending:false}).limit(100);if(error)throw new Error("Could not load your API keys.");return {keys:(data as KeyRow[]).map(toKey),source:"supabase"}}
export async function createKey(name:string,env:KeyEnv="development"):Promise<{key:DipaApiKey;secret:string;source:KeySource}>{
 const uid=await userId(),secret=randomSecret(env);
 const {data,error}=await supabase.from("api_keys").insert({user_id:uid,name:name.trim()||"Untitled key",env,key_prefix:secret.slice(0,16),key_hash:await hashSecret(secret),masked_key:mask(secret),status:"active",monthly_budget_credits:0,model_whitelist:[],rate_limit_per_min:0}).select("*").single();
 if(error||!data)throw new Error("Could not create your API key.");const secrets=readSecrets();secrets[data.id]=secret;writeSecrets(secrets);return {key:toKey(data as KeyRow),secret,source:"supabase"};
}
export async function revokeKey(id:string){const uid=await userId();const {error}=await supabase.from("api_keys").update({status:"revoked",revoked_at:new Date().toISOString()}).eq("id",id).eq("user_id",uid);if(error)throw new Error("Could not revoke this key.")}
export async function deleteKey(id:string){const uid=await userId();const {error}=await supabase.from("api_keys").delete().eq("id",id).eq("user_id",uid);if(error)throw new Error("Could not delete this key.");const secrets=readSecrets();delete secrets[id];writeSecrets(secrets)}
export function revealSecretOnce(id:string){const secrets=readSecrets(),secret=secrets[id];if(!secret)return null;delete secrets[id];writeSecrets(secrets);return secret}
export function canReveal(id:string){return !!readSecrets()[id]}
export async function rotateKey(id:string):Promise<{key:DipaApiKey;secret:string}|null>{
 try{const uid=await userId();const {data:current,error:readError}=await supabase.from("api_keys").select("env").eq("id",id).eq("user_id",uid).single();if(readError||!current)return null;const env=current.env as KeyEnv,secret=randomSecret(env);
 const {data,error}=await supabase.from("api_keys").update({key_prefix:secret.slice(0,16),key_hash:await hashSecret(secret),masked_key:mask(secret),status:"active",revoked_at:null,rotated_at:new Date().toISOString()}).eq("id",id).eq("user_id",uid).select("*").single();
 if(error||!data)return null;const secrets=readSecrets();secrets[id]=secret;writeSecrets(secrets);return {key:toKey(data as KeyRow),secret}
 }catch{return null}
}
