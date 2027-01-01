import { supabase } from "@/integrations/supabase/client";
export type KeyEnv="development"|"staging"|"production";
export type DipaApiKey={id:string;name:string;masked_key:string;created_at:string;last_used_at?:string|null;status:"active"|"revoked";env?:KeyEnv;revealed?:boolean;rotated_at?:string|null};
export const KEY_ENVS:KeyEnv[]=["development","staging","production"];
const SECRET_STORE="dipa_api_key_secrets";
function readSecrets():Record<string,string>{try{return JSON.parse(localStorage.getItem(SECRET_STORE)||"{}")}catch{return {}}}
function writeSecrets(v:Record<string,string>){localStorage.setItem(SECRET_STORE,JSON.stringify(v))}
type KeyRow={id:string;name:string;masked_key:string;created_at:string;last_used_at:string|null;status:string;env:string;rotated_at:string|null};
function toKey(r:KeyRow):DipaApiKey{return {id:r.id,name:r.name,masked_key:r.masked_key,created_at:r.created_at,last_used_at:r.last_used_at,status:r.status==="revoked"?"revoked":"active",env:r.env as KeyEnv,revealed:!!readSecrets()[r.id],rotated_at:r.rotated_at}}
async function invoke<T>(action:string,body:Record<string,unknown>={}):Promise<T>{
 const {data,error}=await supabase.functions.invoke("api-key-manager",{body:{action,...body}});
 if(error)throw new Error(error.message||"API key service is unavailable.");
 if(data?.error)throw new Error(data.error);
 return data as T;
}
export type KeySource="supabase";
export async function listKeys():Promise<{keys:DipaApiKey[];source:KeySource}>{const data=await invoke<{keys:KeyRow[]}>("list");return {keys:(data.keys||[]).map((r:KeyRow)=>toKey(r)),source:"supabase"}}
export async function createKey(name:string,env:KeyEnv="development"):Promise<{key:DipaApiKey;secret:string;source:KeySource}>{
 const data=await invoke<{key:KeyRow;secret:string}>("create",{name,env}),secrets=readSecrets();secrets[data.key.id]=data.secret;writeSecrets(secrets);
 return {key:toKey(data.key as KeyRow),secret:data.secret,source:"supabase"};
}
export async function revokeKey(id:string){await invoke<{success:boolean}>("revoke",{id})}
export async function deleteKey(id:string){await invoke<{success:boolean}>("delete",{id});const secrets=readSecrets();delete secrets[id];writeSecrets(secrets)}
export function revealSecretOnce(id:string){const secrets=readSecrets(),secret=secrets[id];if(!secret)return null;delete secrets[id];writeSecrets(secrets);return secret}
export function canReveal(id:string){return !!readSecrets()[id]}
export async function rotateKey(id:string):Promise<{key:DipaApiKey;secret:string}|null>{
 try{const data=await invoke<{key:KeyRow;secret:string}>("rotate",{id}),secrets=readSecrets();secrets[id]=data.secret;writeSecrets(secrets);return {key:toKey(data.key as KeyRow),secret:data.secret}}catch{return null}
}
