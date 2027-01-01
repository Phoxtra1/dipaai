import { Navigate,Outlet,useLocation } from "react-router-dom";
import { isAuthenticated } from "@/services/authFrontendService";
/** Customer workspaces require a valid cached Appwrite session. */
export function ProtectedRoute(){const location=useLocation();if(!isAuthenticated())return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname)}`} replace state={{from:location}}/>;return <Outlet/>}