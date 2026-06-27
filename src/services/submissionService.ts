// ─── Submission Service ───
// Local-first submission queue for user uploads (videos & live streams).
// Mirrors the database schema in `video_submissions` / `live_stream_requests`
// so we can swap to the real backend once auth is wired up.

const VIDEO_KEY = "odeneho_video_submissions";
const LIVE_KEY = "odeneho_live_submissions";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface VideoSubmission {
  id: string;
  title: string;
  description: string;
  category: "history" | "philosophy" | "fiction" | "narratives" | "cartoons";
  videoUrl: string;       // object URL or remote URL
  thumbnailUrl?: string;
  durationSeconds?: number;
  status: SubmissionStatus;
  aiTopicMatchScore?: number;
  aiReviewNotes?: string;
  submittedBy: string;    // display name / email
  createdAt: number;
}

export interface LiveSubmission {
  id: string;
  title: string;
  description: string;
  category: string;
  host: string;
  platform: "YouTube Live" | "Twitch" | "Facebook Live" | "Other";
  embedUrl: string;       // external stream URL
  scheduledAt?: string;
  status: SubmissionStatus;
  aiReviewNotes?: string;
  createdAt: number;
}

/* ---------- helpers ---------- */

function read<T>(key: string): T[] {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, list: T[]) {
  localStorage.setItem(key, JSON.stringify(list));
}

/* ---------- video submissions ---------- */

export function listVideoSubmissions(): VideoSubmission[] {
  return read<VideoSubmission>(VIDEO_KEY);
}

export function listApprovedVideos(): VideoSubmission[] {
  return listVideoSubmissions().filter((v) => v.status === "approved");
}

export function saveVideoSubmission(s: VideoSubmission) {
  const all = listVideoSubmissions();
  const idx = all.findIndex((x) => x.id === s.id);
  if (idx >= 0) all[idx] = s;
  else all.unshift(s);
  write(VIDEO_KEY, all);
}

export function deleteVideoSubmission(id: string) {
  write(
    VIDEO_KEY,
    listVideoSubmissions().filter((v) => v.id !== id),
  );
}

/* ---------- live submissions ---------- */

export function listLiveSubmissions(): LiveSubmission[] {
  return read<LiveSubmission>(LIVE_KEY);
}

export function listApprovedLive(): LiveSubmission[] {
  return listLiveSubmissions().filter((s) => s.status === "approved");
}

export function saveLiveSubmission(s: LiveSubmission) {
  const all = listLiveSubmissions();
  const idx = all.findIndex((x) => x.id === s.id);
  if (idx >= 0) all[idx] = s;
  else all.unshift(s);
  write(LIVE_KEY, all);
}

export function deleteLiveSubmission(id: string) {
  write(
    LIVE_KEY,
    listLiveSubmissions().filter((s) => s.id !== id),
  );
}

/* ---------- AI moderation ----------
 * Calls the `moderate-content` edge function which uses Odeneho's curated
 * topic policy (African history, philosophy, culture, science, storytelling,
 * music, narratives, education). Returns a score 0-100 and verdict.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export interface ModerationResult {
  approved: boolean;
  score: number; // 0-100 topic-match confidence
  notes: string;
}

export async function moderateContent(
  kind: "video" | "live",
  title: string,
  description: string,
  category: string,
): Promise<ModerationResult> {
  try {
    const resp = await fetch(`${SUPABASE_URL}/functions/v1/moderate-content`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ kind, title, description, category }),
    });
    if (!resp.ok) throw new Error(`Moderation failed (${resp.status})`);
    return (await resp.json()) as ModerationResult;
  } catch (e) {
    // Permissive fallback: mark pending with a note so admin can review.
    return {
      approved: false,
      score: 0,
      notes:
        "AI moderation unavailable — submission queued for manual admin review. " +
        (e instanceof Error ? e.message : ""),
    };
  }
}
