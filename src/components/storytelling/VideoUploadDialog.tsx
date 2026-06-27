import { useState } from "react";
import { Upload, Loader2, CheckCircle2, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  moderateContent,
  saveVideoSubmission,
  type VideoSubmission,
} from "@/services/submissionService";

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

const CATEGORIES = [
  { id: "history", label: "History" },
  { id: "philosophy", label: "Philosophy" },
  { id: "fiction", label: "Fiction" },
  { id: "narratives", label: "Narratives" },
  { id: "cartoons", label: "Cartoons" },
] as const;

export function VideoUploadDialog({ open, onClose, onSubmitted }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["id"]>("history");
  const [file, setFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  if (!open) return null;

  const reset = () => {
    setTitle("");
    setDescription("");
    setCategory("history");
    setFile(null);
    setThumbFile(null);
    setSubmitting(false);
    setReviewing(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please select a video file");
      return;
    }
    if (file.size > 200 * 1024 * 1024) {
      toast.error("Max video size is 200 MB for local upload");
      return;
    }

    setSubmitting(true);
    setReviewing(true);

    // 1. AI moderation pre-screen
    const verdict = await moderateContent("video", title, description, category);
    setReviewing(false);

    // 2. Create local object URL (acts as a self-hosted file for now)
    const videoUrl = URL.createObjectURL(file);
    const thumbnailUrl = thumbFile ? URL.createObjectURL(thumbFile) : undefined;

    const submission: VideoSubmission = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      category,
      videoUrl,
      thumbnailUrl,
      status: verdict.approved ? "approved" : "pending",
      aiTopicMatchScore: verdict.score,
      aiReviewNotes: verdict.notes,
      submittedBy: "You",
      createdAt: Date.now(),
    };

    saveVideoSubmission(submission);

    if (verdict.approved) {
      toast.success(`Approved by AI (${verdict.score}% on-topic) — your video is live.`);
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
            <Upload className="w-4 h-4 text-primary" />
            Upload a video to Storytelling
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-[11px] text-muted-foreground bg-muted/50 rounded-lg p-3 leading-relaxed">
            Submissions are pre-screened by Odeneho AI. Content must align with African
            history, philosophy, culture, science, storytelling, or education. Off-topic
            uploads are held for admin review.
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Title</Label>
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Rise of the Ashanti Empire"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Description</Label>
            <Textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of what your video covers."
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Category</Label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    category === c.id
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-foreground hover:bg-accent"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Video file (mp4 / webm, ≤ 200 MB)</Label>
            <Input
              required
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && (
              <p className="text-[10px] text-muted-foreground">
                {file.name} — {(file.size / 1024 / 1024).toFixed(1)} MB
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Thumbnail (optional)</Label>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setThumbFile(e.target.files?.[0] ?? null)}
            />
          </div>

          {reviewing && (
            <div className="flex items-center gap-2 text-xs text-primary bg-primary/10 rounded-lg p-2.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Odeneho AI is reviewing your submission…
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="gap-1.5">
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" /> Submit for review
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
