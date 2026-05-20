export interface StoryVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  duration: string;
  category: "history" | "philosophy" | "fiction" | "narratives" | "cartoons";
  isPremium: boolean;
  videoUrl?: string;
  relatedIds?: string[];
}

export const STORYTELLING_CONTENT: StoryVideo[] = [
  {
    id: "sv-1",
    title: "The Fall of Great Zimbabwe",
    description: "A cinematic retelling of the rise and mysterious decline of one of Africa's greatest medieval cities.",
    thumbnail: "/storytelling/great-zimbabwe.jpg",
    duration: "12:34",
    category: "history",
    isPremium: false,
    videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  },
  {
    id: "sv-2",
    title: "Mansa Musa's Pilgrimage",
    description: "The legendary journey of the richest man in history across the Sahara to Mecca.",
    thumbnail: "/storytelling/mansa-musa.jpg",
    duration: "18:22",
    category: "history",
    isPremium: false,
    videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  },
  {
    id: "sv-3",
    title: "Ubuntu: I Am Because We Are",
    description: "A philosophical exploration of Ubuntu and its relevance in the modern world.",
    thumbnail: "/storytelling/ubuntu.jpg",
    duration: "9:45",
    category: "philosophy",
    isPremium: false,
    videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  },
  {
    id: "sv-4",
    title: "The Ethics of Maat",
    description: "Understanding the ancient Egyptian concept of cosmic order and its influence on moral philosophy.",
    thumbnail: "/storytelling/maat.jpg",
    duration: "14:10",
    category: "philosophy",
    isPremium: true,
  },
  {
    id: "sv-5",
    title: "The Last Griot",
    description: "A fictional tale of the last keeper of oral tradition in a world that has forgotten how to listen.",
    thumbnail: "/storytelling/last-griot.jpg",
    duration: "22:00",
    category: "fiction",
    isPremium: true,
  },
  {
    id: "sv-6",
    title: "Voices from the Sahel",
    description: "A narrative journey through the lives and stories of communities along the Sahel belt.",
    thumbnail: "/storytelling/sahel.jpg",
    duration: "16:50",
    category: "narratives",
    isPremium: false,
    videoUrl: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
  },
  {
    id: "sv-7",
    title: "The Sundiata Epic",
    description: "The founding story of the Mali Empire, told through dramatic narration and visuals.",
    thumbnail: "/storytelling/sundiata.jpg",
    duration: "25:30",
    category: "history",
    isPremium: false,
  },
  {
    id: "sv-8",
    title: "Sankofa: Reclaiming the Past",
    description: "A narrative on why looking back is essential to moving forward, rooted in Akan philosophy.",
    thumbnail: "/storytelling/sankofa.jpg",
    duration: "11:20",
    category: "narratives",
    isPremium: false,
  },
];

export function getVideosByCategory(cat: string) {
  return STORYTELLING_CONTENT.filter((v) => v.category === cat);
}
