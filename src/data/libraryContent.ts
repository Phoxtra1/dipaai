export interface BookChapter {
  id: string;
  title: string;
  content: string;
  audioUrl?: string;
  isFree: boolean;
}

export interface LibraryItem {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  description: string;
  category: "books" | "poetry" | "essays" | "audio";
  isPremium: boolean;
  chapters: BookChapter[];
  tags: string[];
}

export const LIBRARY_CONTENT: LibraryItem[] = [
  {
    id: "the-african-brain",
    title: "The African Brain",
    author: "O. A. Phoxman",
    coverImage: "/library/the-african-brain-cover.png",
    description:
      "A groundbreaking exploration of African intellectual heritage, innovation, and the untold stories of a continent's brilliance. This book challenges conventional narratives and illuminates the profound contributions of African thinkers throughout history.",
    category: "books",
    isPremium: true,
    tags: ["Africa", "History", "Philosophy", "Innovation"],
    chapters: [
      {
        id: "tab-ch1",
        title: "Chapter 1: The Awakening",
        isFree: true,
        content: `The African continent has long been the cradle of human civilization. From the banks of the Nile to the shores of the Niger, great minds have risen — thinkers, builders, philosophers — whose ideas shaped the very foundations of modern knowledge.

Yet history, as written by others, has often cast a shadow over these achievements. This book is an attempt to turn on the lights.

We begin not with dates and wars, but with an idea: that intelligence is universal, and that Africa's contribution to human thought is not marginal — it is foundational. The pyramids of Egypt, the manuscripts of Timbuktu, the mathematical systems of the Yoruba, the astronomical knowledge of the Dogon — these are not myths. They are evidence.

The awakening is not something that needs to happen to Africa. It is something the world must undergo — an awakening to the truth of Africa's intellectual legacy.

In the pages that follow, we will trace the threads of innovation, philosophy, science, and art that connect ancient African civilizations to the modern world. We will meet the men and women whose brilliance was suppressed, whose inventions were claimed by others, and whose stories deserve to be told.

This is not just a book about history. It is a book about identity. It is a mirror held up to a continent, so that its children — wherever they may be — can see their own reflection in the story of human progress.`,
      },
      {
        id: "tab-ch2",
        title: "Chapter 2: Roots of Knowledge",
        isFree: true,
        content: `Long before the Greek philosophers walked the marble halls of Athens, African scholars were mapping the stars, codifying laws, and developing systems of writing that would influence civilizations across the Mediterranean.

The Library of Alexandria, often celebrated as a wonder of the ancient world, drew its earliest scholars from the indigenous traditions of Kemet — what the Greeks called Egypt. Thales, Pythagoras, and Plato all studied under African masters, yet their teachers remain unnamed in most Western textbooks.

In West Africa, the oral tradition preserved knowledge with an accuracy that rivaled any written system. Griots — the keepers of history — could recite genealogies spanning centuries, complete with political treaties, boundary agreements, and philosophical debates.

The Akan people of Ghana developed a system of proverbs so sophisticated that it functioned as both a legal code and a philosophical framework. "Se wo were fi na wosankofa a yenkyi" — it is not taboo to go back and fetch what you forgot. This single proverb encapsulates an entire epistemology: the idea that progress requires reflection, that the future is built on the lessons of the past.

Knowledge in Africa was never isolated. Trade routes carried ideas alongside gold and salt. The trans-Saharan network connected Timbuktu to Cairo, Marrakech to Mombasa. Along these routes traveled not just merchants, but mathematicians, astronomers, and physicians.`,
      },
      {
        id: "tab-ch3",
        title: "Chapter 3: The Builders",
        isFree: false,
        content: `This chapter explores the architectural and engineering marvels of ancient Africa — from the Great Zimbabwe to the rock-hewn churches of Lalibela. These structures challenge the persistent myth that Africa lacked technological sophistication before European contact.

[Full content available to premium subscribers]`,
      },
      {
        id: "tab-ch4",
        title: "Chapter 4: The Philosophers",
        isFree: false,
        content: `An examination of African philosophical traditions — Ubuntu, Maat, and the ethical frameworks that governed societies for millennia. This chapter argues that African philosophy is not derivative of Western thought, but a parallel and equally valid tradition.

[Full content available to premium subscribers]`,
      },
      {
        id: "tab-ch5",
        title: "Chapter 5: The Innovators",
        isFree: false,
        content: `From ancient metallurgy to modern technology, this chapter chronicles African innovation across the ages. It covers the Haya people's steel-smelting techniques, the Ishango bone's mathematical significance, and contemporary African tech pioneers.

[Full content available to premium subscribers]`,
      },
    ],
  },
  {
    id: "whispers-of-the-baobab",
    title: "Whispers of the Baobab",
    author: "O. A. Phoxman",
    coverImage: "",
    description:
      "A collection of poems inspired by the rhythms, colors, and spirit of the African landscape. Each poem is a meditation on belonging, resilience, and the enduring power of nature.",
    category: "poetry",
    isPremium: false,
    tags: ["Poetry", "Nature", "Africa", "Spirit"],
    chapters: [
      {
        id: "wob-p1",
        title: "I. The Baobab Speaks",
        isFree: true,
        content: `I have stood here longer than your memory,
longer than the roads that cut through my roots,
longer than the borders drawn in ink
by hands that never touched this soil.

My trunk holds the conversations of centuries —
the laughter of children who climbed my arms,
the prayers of women who leaned against my bark,
the silence of men who sat beneath my shade
and decided the fate of nations.

I do not bend to the wind.
I have learned that storms pass,
that droughts end,
that fire, too, is a season.

You call me ancient.
I call myself patient.

You see a tree.
I see a witness.`,
      },
      {
        id: "wob-p2",
        title: "II. Red Earth",
        isFree: true,
        content: `This earth is red
because it remembers.

Every footstep pressed into it
leaves a story —
the farmer walking to the field before dawn,
the child running to the river,
the elder moving slowly toward the evening.

Red like the clay pots
shaped by hands that know
the curve of patience,
the weight of water,
the art of holding without breaking.

Red like the sunset
that paints the sky
in the same colors
it painted a thousand years ago —
unimpressed by our progress,
unchanged by our forgetting.

Walk gently here.
This ground is not dirt.
It is a diary.`,
      },
      {
        id: "wob-p3",
        title: "III. The River Knows",
        isFree: true,
        content: `The river does not argue with the rock.
It goes around, goes under, goes through.

It does not stop to explain itself.
It does not wait for permission.

It knows where it is going —
not because it has a map,
but because it has a memory.

Every drop that has ever fallen
joins the current,
becomes the river,
becomes the sea.

And the sea? The sea remembers everything.
Every river mouth,
every rainstorm,
every tear.

So when you feel lost,
follow the water.
It always knows the way home.`,
      },
    ],
  },
  {
    id: "the-digital-griot",
    title: "The Digital Griot",
    author: "O. A. Phoxman",
    coverImage: "",
    description:
      "An essay exploring how technology can serve as the modern griot — preserving African stories, languages, and knowledge systems in the digital age.",
    category: "essays",
    isPremium: false,
    tags: ["Technology", "Culture", "Oral Tradition", "Digital"],
    chapters: [
      {
        id: "tdg-1",
        title: "The Griot's New Voice",
        isFree: true,
        content: `For thousands of years, the griot has been the keeper of memory in West African societies. Part historian, part musician, part counselor — the griot's role was to ensure that the stories of a people were never lost.

But what happens when the griot's children move to cities? When the language shifts, when the audience scatters across continents, when the drumbeat is drowned out by notifications?

This is the challenge and the opportunity of the digital age: not to replace the griot, but to give the griot a new voice — louder, wider, immortal.

Technology, when wielded with cultural intention, can do what the griot always did: connect the past to the present, the individual to the community, the story to its meaning.

Consider the smartphone. In many African countries, it is the most common gateway to the internet. It is also, potentially, the most powerful storytelling device ever created. A single phone can record a grandmother's folktale, translate it into three languages, and share it with a diaspora spread across twelve countries — all before dinner.

The question is not whether technology can preserve culture. The question is whether we will choose to use it that way.`,
      },
    ],
  },
];

export function getItemsByCategory(category: string): LibraryItem[] {
  return LIBRARY_CONTENT.filter((item) => item.category === category);
}

export function getItemById(id: string): LibraryItem | undefined {
  return LIBRARY_CONTENT.find((item) => item.id === id);
}

export function getAllCategories(): string[] {
  return [...new Set(LIBRARY_CONTENT.map((item) => item.category))];
}
