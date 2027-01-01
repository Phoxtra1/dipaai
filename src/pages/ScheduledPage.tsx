import { useState } from "react";
import { Clock, Plus, Trash2 } from "lucide-react";
import { DipaAppShell } from "@/components/DipaAppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  listScheduledTasks,
  createScheduledTask,
  toggleScheduledTask,
  deleteScheduledTask,
  type ScheduledTask,
} from "@/services/workspaceService";
import { toast } from "sonner";

export default function ScheduledPage() {
  const [items, setItems] = useState<ScheduledTask[]>(listScheduledTasks);
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [cadence, setCadence] = useState<ScheduledTask["cadence"]>("daily");
  const [time, setTime] = useState("09:00");

  const handleAdd = () => {
    if (!title.trim() || !prompt.trim()) {
      toast.error("Please add a title and prompt");
      return;
    }
    setItems(createScheduledTask({ title: title.trim(), prompt: prompt.trim(), cadence, time }));
    setTitle("");
    setPrompt("");
    toast.success("Scheduled task created");
  };

  return (
    <DipaAppShell headerLeft={<span className="text-sm font-semibold">Scheduled</span>}>
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Scheduled</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Set up recurring briefings, reminders, and automated prompts for Dipa.
            </p>
          </div>

          <div className="rounded-2xl bg-card shadow-sm p-5 space-y-3">
            <div className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              New scheduled prompt
            </div>
            <div className="grid sm:grid-cols-[1fr_140px_110px] gap-2.5">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Morning market briefing"
                className="rounded-xl bg-background"
              />
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as ScheduledTask["cadence"])}
                className="rounded-xl bg-muted/60 px-3 text-sm outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="once">Once</option>
              </select>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="rounded-xl bg-background"
              />
            </div>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="What should Dipa run on schedule?"
              className="rounded-xl bg-background min-h-[80px]"
            />
            <div className="flex justify-end">
              <Button className="rounded-xl" onClick={handleAdd}>
                <Plus className="w-4 h-4 mr-1.5" />
                Add schedule
              </Button>
            </div>
          </div>

          <div className="space-y-2.5">
            {items.length === 0 ? (
              <div className="rounded-2xl bg-card/60 p-10 text-center text-sm text-muted-foreground">
                No scheduled prompts yet.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 rounded-2xl bg-card shadow-sm p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{item.title}</span>
                      <span className="text-[10px] font-medium uppercase px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                        {item.cadence} · {item.time}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{item.prompt}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={item.enabled}
                      onCheckedChange={() => setItems(toggleScheduledTask(item.id))}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        setItems(deleteScheduledTask(item.id));
                        toast.success("Schedule removed");
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </DipaAppShell>
  );
}
