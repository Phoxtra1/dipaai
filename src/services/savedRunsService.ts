/** Saved comparison runs are local until a dedicated Supabase table is provisioned. */
export interface SavedRunColumn{modelId:string;label:string;content:string;ms?:number;status:"done"|"error"|"streaming"|"idle";promptTokens:number;completionTokens:number;totalTokens:number;requestPayload:unknown;responseMeta:unknown}
export interface SavedRun{id:string;prompt:string;createdAt:number;columns:SavedRunColumn[]}
const KEY="dipa_saved_runs";
function write(runs:SavedRun[]){localStorage.setItem(KEY,JSON.stringify(runs.slice(0,100)))}
export function loadSavedRuns():SavedRun[]{try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return []}}
export function saveRun(run:SavedRun){const all=loadSavedRuns();all.unshift(run);write(all)}
export function deleteRun(id:string){write(loadSavedRuns().filter(r=>r.id!==id))}
export function getRun(id:string){return loadSavedRuns().find(r=>r.id===id)}
export async function syncSavedRuns(){return loadSavedRuns()}
export function estimateTokens(text:string){return text?Math.max(1,Math.ceil(text.length/4)):0}
