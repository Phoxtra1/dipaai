import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";

export default function AccessDeniedPage() {
  const navigate = useNavigate();
  return <div className="min-h-dvh flex items-center justify-center p-6 bg-background"><div className="max-w-md text-center"><ShieldAlert className="w-10 h-10 text-destructive mx-auto mb-4" /><h1 className="text-2xl font-semibold mb-2">Access Denied</h1><p className="text-sm text-muted-foreground mb-6">This administration area is restricted to authorised administrators.</p><Button className="rounded-lg" onClick={() => navigate("/")}>Return to Dipa</Button></div></div>;
}
