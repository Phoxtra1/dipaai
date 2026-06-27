import { useState } from "react";
import { Radio, Loader2, X, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  moderateContent,
  saveLiveSubmission,
  type LiveSubmission,
} from "@/services/submissionService";

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

const PLATFORMS: LiveSubmission["platform"][] = [
  "YouTube Live",
  "Twitch",
  "Facebook Live",
  "Other",
];

export function GoLiveDialog({ open, onClose, onSubmitted }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [host, setHost] = useState("");
  const [platform, setPlatform] = useState<LiveSubmission["platform"]>("YouTube Live");
  const [embedUrl, setEmbedUrl] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [category, setCategory] = useState("Discussion");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const reset = () => {
    setTitle("");
    setDescription("");
    setHost("");
    setPlatform("YouTube Live");
    setEmbedUrl("");
    setScheduledAt("");
    setCategory("Discussion");
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      new URL(embedUrl);
    } catch {
      toast.error("Please paste a valid stream URL");
      return;
    }
    setSubmitting(true);

    const verdict = await moderateContent("live", title, description, category);

    const submission: LiveSubmission = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      category,
      host: host.trim() || "You",
      platform,
      embedUrl: embedUrl.trim(),
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      status: verdict.approved ? "approved" : "pending",
      aiReviewNotes: verdict.notes,
      createdAt: Date.now(),
    };

    saveLiveSubmission(submission);

    if (verdict.approved) {
      toast.success("Approved — your stream is now listed on Live.");
    } else {
      toast.message("Submitted for admin review", { description: verdict.notes });
    }

    setSubmitting(false);
    reset();
    onSubmitted();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Radio className="w-4 h-4 text-destructive" />
            Go live on Odeneho
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex gap-2 text-[11px] text-muted-foreground bg-muted/50 rounded-lg p-3 leading-relaxed">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
            <div>
              Start your stream on YouTube, Twitch, or Facebook Live with your own
              software (OBS, StreamYard, mobile app), then paste the public stream
              URL below. Odeneho AI screens the topic — approved streams are listed
              instantly; others are held for admin review.
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Stream title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Ubuntu in Modern Leadership" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">What's the stream about?</Label>
            <Textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Host name</Label>
              <Input value={host} onChange={(e) => setHost(e.target.value)} placeholder="Your name" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="History, Philosophy…" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Streaming platform</Label>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setPlatform(p)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    platform === p
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-foreground hover:bg-accent"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Stream URL</Label>
            <Input
              required
              type="url"
              value={embedUrl}
              onChange={(e) => setEmbedUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=… or https://twitch.tv/yourchannel"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Scheduled start (optional)</Label>
            <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
            <p className="text-[10px] text-muted-foreground">Leave blank if you're going live now.</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting} className="gap-1.5">
              {submitting ? (<><Loader2 className="w-3.5 h-3.5 animate-spin" /> Reviewing</>) : (<>Submit for approval</>)}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
