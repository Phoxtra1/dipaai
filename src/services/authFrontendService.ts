// Supabase Auth is the sole identity provider for Dipa.
import { supabase } from "@/integrations/supabase/client";
export interface User { id: string; email: string; name: string; }
export interface AuthResponse { user: User | null; token: string | null; error?: string; }
const AUTH_USER_KEY = "dipa_user";
function cacheUser(user: User | null) { if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user)); else localStorage.removeItem(AUTH_USER_KEY); }
function toUser(user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): User {
 const email=user.email??"",meta=user.user_metadata?.display_name??user.user_metadata?.full_name;
 return {id:user.id,email,name:typeof meta==="string"&&meta.trim()?meta:email.split("@")[0]||"Dipa user"};
}
export function getCurrentUser():User|null{try{const raw=localStorage.getItem(AUTH_USER_KEY);return raw?JSON.parse(raw) as User:null}catch{return null}}
export function clearAuth(){cacheUser(null)}
export function isAuthenticated(){return !!getCurrentUser()}
function authMessage(error:{message?:string;status?:number},fallback:string){
 const m=error.message??"";
 if(/invalid login credentials|invalid_credentials/i.test(m))return "Incorrect email or password.";
 if(/already registered|user already registered/i.test(m))return "An account with this email already exists. Please sign in.";
 if(/email not confirmed/i.test(m))return "Please confirm your email address before signing in.";
 if(/rate limit|too many requests/i.test(m)||error.status===429)return "Too many attempts. Please wait a moment and try again.";
 if(/failed to fetch|network/i.test(m))return "Can't reach Dipa right now. Check your connection and try again.";
 return m||fallback;
}
export async function refreshSession():Promise<User|null>{
 const {data:sessionData}=await supabase.auth.getSession();
 if(!sessionData.session){cacheUser(null);return null}
 const {data,error}=await supabase.auth.getUser();
 if(error){if(error.status===401||error.status===403){cacheUser(null);return null}return getCurrentUser()}
 if(!data.user){cacheUser(null);return null}
 const user=toUser(data.user);cacheUser(user);return user;
}
export async function login(email:string,password:string):Promise<AuthResponse>{
 const normalized=email.trim().toLowerCase();
 if(!normalized||!password)return {user:null,token:null,error:"Email and password are required."};
 const {data,error}=await supabase.auth.signInWithPassword({email:normalized,password});
 if(error)return {user:null,token:null,error:authMessage(error,"Sign-in failed.")};
 if(!data.user||!data.session)return {user:null,token:null,error:"Dipa could not establish your session. Please try again."};
 const user=toUser(data.user);cacheUser(user);return {user,token:data.session.access_token};
}
export async function register(name:string,email:string,password:string):Promise<AuthResponse>{
 const cleanName=name.trim(),normalized=email.trim().toLowerCase();
 if(!cleanName||!normalized||!password)return {user:null,token:null,error:"Name, email and password are required."};
 if(password.length<8)return {user:null,token:null,error:"Password must be at least 8 characters."};
 const {data,error}=await supabase.auth.signUp({email:normalized,password,options:{data:{display_name:cleanName},emailRedirectTo:`${window.location.origin}/auth`}});
 if(error)return {user:null,token:null,error:authMessage(error,"Could not create your account.")};
 if(!data.session||!data.user)return {user:null,token:null};
 const user=toUser(data.user);cacheUser(user);return {user,token:data.session.access_token};
}
export async function logout():Promise<void>{await supabase.auth.signOut().catch(()=>undefined);cacheUser(null)}
export async function fetchRoles(_userId:string):Promise<string[]>{
 const {data,error}=await supabase.functions.invoke("admin-authorize",{body:{}});
 if(error||!Array.isArray(data?.roles))return [];
 return data.roles.map((role:unknown)=>String(role));
}
