export interface LiveStream {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  status: "live" | "upcoming" | "past";
  scheduledAt?: string;
  host: string;
  viewers?: number;
  platform?: string;
  embedUrl?: string;
}

export const LIVE_CONTENT: LiveStream[] = [
  {
    id: "ls-1",
    title: "The Philosophy of African Kingship",
    description: "An in-depth session exploring governance systems in pre-colonial Africa.",
    thumbnail: "",
    status: "upcoming",
    scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    host: "O. A. Phoxman",
    platform: "YouTube Live",
  },
  {
    id: "ls-2",
    title: "Storytelling Night: Tales from the Ashanti",
    description: "An evening of Anansi stories and their moral lessons for today.",
    thumbnail: "",
    status: "upcoming",
    scheduledAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    host: "O. A. Phoxman",
    platform: "Facebook Live",
  },
  {
    id: "ls-3",
    title: "The Science of Ancient Egypt",
    description: "A recorded session on engineering, medicine, and astronomy in ancient Kemet.",
    thumbnail: "",
    status: "past",
    host: "O. A. Phoxman",
    viewers: 342,
    platform: "YouTube",
  },
  {
    id: "ls-4",
    title: "Oral Tradition in the Digital Age",
    description: "How modern tools can preserve and amplify the voice of the griot.",
    thumbnail: "",
    status: "past",
    host: "O. A. Phoxman",
    viewers: 218,
    platform: "Twitch",
  },
];
