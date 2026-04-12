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
      "A groundbreaking exploration of African intellectual heritage, innovation, and the untold stories of a continent's brilliance.",
    category: "books",
    isPremium: false,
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
        isFree: true,
        content: `The architectural and engineering marvels of ancient Africa stand as silent testimony to the genius of their creators. From the Great Zimbabwe to the rock-hewn churches of Lalibela, these structures challenge the persistent myth that Africa lacked technological sophistication before European contact.

Great Zimbabwe, built between the 11th and 15th centuries, was a city of stone that housed over 18,000 people. Its walls, constructed without mortar, rose to heights of 11 meters and stretched for 250 meters. The precision of the stonework — each granite block carefully shaped and fitted — speaks to an engineering tradition that was both advanced and uniquely African.

In Ethiopia, the churches of Lalibela were carved directly from solid rock in the 12th century. These eleven monolithic structures, connected by tunnels and trenches, represent one of the most remarkable feats of architecture in human history. Each church was carved from the top down, requiring its builders to envision the entire structure before removing a single piece of stone.

The pyramids of Meroë in present-day Sudan, though smaller than their Egyptian counterparts, number over 200 — more than Egypt itself. Built by the Kushite kingdom between 300 BCE and 350 CE, they demonstrate a continuous tradition of monumental architecture that lasted nearly seven centuries.

These builders did not work in isolation. They developed sophisticated mathematical systems, understood principles of structural engineering, and created urban planning systems that provided water, sanitation, and defense. Their legacy is written in stone — literally — for all the world to see.`,
      },
      {
        id: "tab-ch4",
        title: "Chapter 4: The Philosophers",
        isFree: true,
        content: `African philosophical traditions are among the oldest in human history, yet they remain the least studied in Western academic circles. This is not because they lack depth or sophistication, but because they were transmitted through systems — oral tradition, proverb, ritual — that Western scholarship has historically dismissed.

Ubuntu — "I am because we are" — is perhaps the most widely known African philosophical concept. But it is far more than a simple statement of community. It is a complete ethical framework that places the collective at the center of moral reasoning. In Ubuntu philosophy, a person's humanity is defined by their relationships with others. To be truly human is to recognize the humanity in every other person.

Maat, the ancient Egyptian concept of cosmic order, predates Greek philosophy by millennia. Maat encompasses truth, justice, balance, and harmony — not as abstract ideals, but as lived principles that governed every aspect of society, from the pharaoh's court to the farmer's field.

The philosophical traditions of the Akan people — particularly the concept of Sankofa — offer a theory of knowledge that is both practical and profound. Knowledge is not simply accumulated; it must be actively retrieved, reexamined, and applied. The past is not a dead repository but a living resource.

These traditions are not derivative of Western thought. They are parallel systems, equally valid, equally sophisticated, and in many cases, older. The task before us is not to prove their worth — that is self-evident — but to ensure they are studied, preserved, and integrated into the global philosophical canon.`,
      },
      {
        id: "tab-ch5",
        title: "Chapter 5: The Innovators",
        isFree: true,
        content: `From ancient metallurgy to modern technology, African innovation has shaped the world in ways that are rarely acknowledged. This chapter chronicles that legacy — from the first toolmakers to the digital pioneers of the 21st century.

The Haya people of Tanzania developed a process for producing carbon steel nearly 2,000 years ago — centuries before the technique was "discovered" in Europe. Their furnaces, which could reach temperatures exceeding 1,800°C, produced steel of a quality that would not be matched in the West until the industrial revolution.

The Ishango bone, discovered in the Democratic Republic of Congo and dating to approximately 20,000 years ago, is one of the earliest known mathematical artifacts. Its series of notches suggests an understanding of prime numbers and a lunar calendar — mathematical concepts that Western scholars have traditionally attributed to much later civilizations.

In medicine, ancient Egyptians performed surgery, set broken bones, and developed pharmacological treatments using hundreds of natural compounds. The Edwin Smith Papyrus, dating to approximately 1600 BCE, is the earliest known surgical treatise and describes procedures that are recognizable to modern physicians.

Today, Africa's innovators continue this tradition. From M-Pesa's mobile banking revolution in Kenya to the tech hubs of Lagos, Nairobi, and Cape Town, African entrepreneurs are solving problems that the rest of the world has yet to address. They are not catching up — they are leading.`,
      },
    ],
  },
  {
    id: "children-of-the-sun",
    title: "Children of the Sun",
    author: "O. A. Phoxman",
    coverImage: "/library/children-of-the-sun-cover.jpg",
    description:
      "A vivid narrative exploring the lives, dreams, and resilience of young Africans across generations — from ancient kingdoms to the modern diaspora.",
    category: "books",
    isPremium: false,
    tags: ["Africa", "Youth", "Resilience", "Culture"],
    chapters: [
      {
        id: "cots-ch1",
        title: "Chapter 1: Born of Light",
        isFree: true,
        content: `In every village, in every city, in every corner of the continent, children are born into light. Not the pale light of fluorescent bulbs, but the golden, unfiltered light of the African sun — a light that has witnessed the rise and fall of empires, the birth of languages, and the first steps of humanity itself.

This book is about those children. Not as statistics or case studies, but as human beings — each one carrying within them the accumulated wisdom of ten thousand generations.

Consider the child born in Accra who speaks three languages before she enters school. Consider the boy in Addis Ababa who can navigate a smartphone and a cattle herd with equal facility. Consider the girl in Lagos who codes websites by day and braids hair by evening, earning money for her university tuition.

These are not exceptional children. They are ordinary children doing extraordinary things because their circumstances demand it. They are resourceful not by choice but by necessity, creative not as a luxury but as a survival strategy.

The sun that rises over Africa each morning does not discriminate. It shines on the rich and the poor, the urban and the rural, the hopeful and the despairing. And in its light, children grow — shaped by their environment but never defined by it.`,
      },
      {
        id: "cots-ch2",
        title: "Chapter 2: The Weight of Names",
        isFree: true,
        content: `In many African cultures, a name is not merely a label. It is a prophecy, a prayer, a piece of history wrapped in syllables and spoken into existence.

Among the Yoruba, children are named on the seventh or ninth day after birth, in a ceremony called "Isomoloruko." The name chosen reflects the circumstances of the birth, the hopes of the parents, and the spiritual forces believed to govern the child's destiny. "Ayodele" means "joy has come home." "Oluwaseun" means "God has done something." Each name is a sentence, a story, a declaration.

The Akan people of Ghana name children after the day of the week on which they were born. A boy born on Friday is "Kofi." A girl born on Monday is "Adwoa." But the day-name is just the beginning. Additional names — family names, praise names, circumstantial names — are added throughout life, creating a linguistic biography that tells the story of a person's journey.

In South Africa, the Zulu tradition of naming is equally profound. "Nkosazana" means "princess." "Sibusiso" means "blessing." "Thulani" means "be quiet" — often given to a child whose birth brought peace to a troubled household.

These naming traditions are not relics of the past. They are living practices, carried into cities and across oceans by diaspora communities who understand that to name a child is to give them roots — even when the soil is far away.`,
      },
    ],
  },
  {
    id: "whispers-of-the-baobab",
    title: "Whispers of the Baobab",
    author: "O. A. Phoxman",
    coverImage: "/library/whispers-of-the-baobab-cover.jpg",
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
    id: "the-drumbeat-within",
    title: "The Drumbeat Within",
    author: "O. A. Phoxman",
    coverImage: "/library/the-drumbeat-within-cover.jpg",
    description:
      "Poems that pulse with rhythm, exploring identity, ancestry, and the inner voice that connects us to who we truly are.",
    category: "poetry",
    isPremium: false,
    tags: ["Poetry", "Identity", "Rhythm", "Ancestry"],
    chapters: [
      {
        id: "tdw-p1",
        title: "I. The First Beat",
        isFree: true,
        content: `Before you had a name,
you had a rhythm.

Your mother's heartbeat —
the first drum you ever heard —
taught you the tempo of belonging.

Boom. Boom. Boom.

It said: you are here.
It said: you are wanted.
It said: you are the continuation
of a song that started
before time learned to count.

Every culture has a drum.
Every drum has a language.
Every language has a truth
that words alone cannot carry.

So when the world gets loud
and your thoughts scatter
like seeds in the wind —

close your eyes.
Place your hand on your chest.
Listen.

The drum is still playing.`,
      },
      {
        id: "tdw-p2",
        title: "II. Ancestor's Whisper",
        isFree: true,
        content: `They speak in the creak of floorboards,
in the taste of a meal you didn't learn to cook
but somehow know by heart.

They speak in the way your hands move
when you are not thinking —
the gesture your grandmother made,
the tilt of your father's head
when he was listening.

You carry them in your blood,
in your bones,
in the spaces between your thoughts
where memory becomes instinct.

Do not mourn the ancestors.
They are not gone.
They are the reason your feet
know how to dance
without being taught.`,
      },
      {
        id: "tdw-p3",
        title: "III. Roots and Wings",
        isFree: true,
        content: `They told me: choose.
Roots or wings.
Stay or go.
Be grounded or be free.

But the baobab has roots
that drink from underground rivers
AND branches that touch the sky.

The eagle builds its nest
on the highest cliff
AND returns to it every evening.

I refuse the false choice.

I will dig deep
and fly far.
I will honor where I come from
and explore where I have never been.

I am not roots or wings.
I am a tree
that learned to fly.`,
      },
    ],
  },
  {
    id: "the-digital-griot",
    title: "The Digital Griot",
    author: "O. A. Phoxman",
    coverImage: "/library/the-digital-griot-cover.jpg",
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
  {
    id: "echoes-of-tomorrow",
    title: "Echoes of Tomorrow",
    author: "O. A. Phoxman",
    coverImage: "/library/echoes-of-tomorrow-cover.jpg",
    description:
      "An essay on Afrofuturism, examining how African creators are imagining and building the future on their own terms.",
    category: "essays",
    isPremium: false,
    tags: ["Afrofuturism", "Technology", "Art", "Vision"],
    chapters: [
      {
        id: "eot-1",
        title: "Imagining Forward",
        isFree: true,
        content: `For too long, the future has been imagined without Africa. Science fiction films depict gleaming cities on distant planets, but rarely do those cities look like Lagos or Nairobi. Technology conferences celebrate innovation, but the innovations of African engineers are treated as footnotes rather than headlines.

Afrofuturism changes this. It is not simply a genre or an aesthetic — it is a declaration: Africa has a future, and Africans will define it.

The movement draws on a rich tradition. Ancient African civilizations built structures that modern engineers still struggle to explain. African astronomers mapped celestial bodies millennia before the telescope was invented. African philosophers developed ethical frameworks that contemporary thinkers are only now beginning to appreciate.

Afrofuturism takes these historical truths and projects them forward. What does a city designed by African architects look like? What does an economy built on African principles of communal ownership look like? What does technology designed to preserve African languages and traditions look like?

These are not idle questions. Across the continent, creators are answering them. In Lagos, filmmakers are producing science fiction that reimagines Nigerian mythology in futuristic settings. In Nairobi, tech entrepreneurs are building platforms that connect rural artisans with global markets. In Johannesburg, visual artists are creating works that blend traditional Zulu beadwork patterns with digital animation.

The future is not a place we arrive at. It is a place we build. And Africa is building.`,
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
