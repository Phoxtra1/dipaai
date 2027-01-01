import { supabase } from "@/integrations/supabase/client";
export type AIProvider="dipa"|undefined;
export interface ChatMessage{id:string;role:"user"|"assistant";content:string;timestamp:number;provider?:AIProvider;imageUrl?:string}
const STORAGE_KEY="dipa_chat_history";
export function loadChatHistory():ChatMessage[]{try{const s=localStorage.getItem(STORAGE_KEY);return s?JSON.parse(s):[]}catch{return []}}
export function saveChatHistory(messages:ChatMessage[]){localStorage.setItem(STORAGE_KEY,JSON.stringify(messages))}
export function clearChatHistory(){localStorage.removeItem(STORAGE_KEY)}
const SUPABASE_URL=import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const DEFAULT_DIPA_MODEL="dipa";
async function sessionHeaders():Promise<Record<string,string>>{
 const {data,error}=await supabase.auth.getSession();
 if(error||!data.session?.access_token)throw new Error("Please sign in again to continue.");
 return {"Content-Type":"application/json",Authorization:`Bearer ${data.session.access_token}`,apikey:SUPABASE_PUBLISHABLE_KEY};
}
/** Customer AI requests are routed through the authenticated hosted service.
 * The browser never selects a provider, underlying model, plan or user identity.
 */
export async function sendMessage({messages,onDelta,onDone,appVersion,platform}:{
 messages:{role:"user"|"assistant";content:string}[];model?:string;
 onDelta:(text:string)=>void;onDone:(provider?:AIProvider)=>void;
 appVersion?:string;userPlan?:string;platform?:string;userId?:string;
}):Promise<void>{
 if(!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY)throw new Error("Dipa is not connected to its cloud service yet.");
 const headers=await sessionHeaders();
 const resp=await fetch(`${SUPABASE_URL}/functions/v1/chat`,{method:"POST",headers,body:JSON.stringify({messages,appVersion,platform})});
 if(!resp.ok){const payload=await resp.json().catch(()=>null);if(resp.status===401||resp.status===403)throw new Error("Your session has expired. Please sign in again.");if(resp.status===402)throw new Error("Your current usage allowance has been reached.");if(resp.status===429)throw new Error("Dipa is receiving too many requests. Please try again shortly.");throw new Error(payload?.error||"Dipa is temporarily unavailable. Please try again.")}
 const reader=resp.body?.getReader();if(!reader)throw new Error("Dipa did not return a response stream.");
 const decoder=new TextDecoder();let buffer="";
 while(true){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split("\n");buffer=lines.pop()||"";for(const line of lines){const t=line.trim();if(!t.startsWith("data: "))continue;const payload=t.slice(6);if(payload==="[DONE]")continue;try{const json=JSON.parse(payload),delta=json.choices?.[0]?.delta?.content;if(delta)onDelta(delta)}catch{/* malformed stream frame */}}}
 onDone("dipa");
}
export async function generateImage(prompt:string):Promise<string>{
 if(!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY)throw new Error("Dipa is not connected to its cloud service yet.");
 const headers=await sessionHeaders();
 const response=await fetch(`${SUPABASE_URL}/functions/v1/generate-image`,{method:"POST",headers,body:JSON.stringify({prompt})});
 if(!response.ok){const payload=await response.json().catch(()=>null);if(response.status===401||response.status===403)throw new Error("Your session has expired. Please sign in again.");throw new Error(payload?.error||"Image creation is temporarily unavailable.")}
 const data=await response.json();if(!data.imageUrl)throw new Error("Dipa could not create an image from that prompt.");return data.imageUrl;
}
