import { ArrowRight, FileCheck2, FolderOpen, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import dipaIcon from "@/assets/dipa-icon.png";

export function WelcomeCover({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-border px-6 py-5">
        <div className="flex items-center gap-3"><img src={dipaIcon} alt="" className="size-9 object-contain" /><span className="text-lg font-semibold">Dipa</span></div>
        <span className="text-xs text-muted-foreground">Operational Truth · Inspection</span>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-12 sm:py-20">
        <img src={dipaIcon} alt="Dipa" className="mb-8 size-20 object-contain" />
        <p className="mb-4 text-xs font-semibold text-primary">AMINEVA ECOSYSTEM</p>
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">Dipa<br /><span className="text-muted-foreground">Operational Truth</span></h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground">Establish what happened. Keep the evidence connected. Separate what is known from what still needs to be verified.</p>
        <Button size="lg" onClick={onEnter} className="mt-8">Enter workspace <ArrowRight className="size-4" /></Button>
        <div className="mt-6 max-w-xl border-l-2 border-primary pl-4 text-xs leading-6 text-muted-foreground">Sign-in is temporarily paused. This is a shared, public inspection workspace—not private account storage. Do not enter confidential or personal information.</div>
        <div className="mt-12 grid gap-8 border-t border-border pt-8 sm:grid-cols-3">
          {[{ icon: FolderOpen, title: "Investigations", text: "A clear question and a defined scope." }, { icon: FileCheck2, title: "Evidence", text: "Sources, records and their context." }, { icon: ShieldCheck, title: "Findings", text: "Supported conclusions and unresolved gaps." }].map(({ icon: Icon, title, text }) => <div key={title}><Icon className="mb-3 size-5 text-primary" /><h2 className="text-sm font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p></div>)}
        </div>
      </main>
    </div>
  );
}