export interface NewsArticle {
  id: string;
  headline: string;
  summary: string;
  content: string;
  category: "breaking" | "technology" | "business" | "world";
  timePosted: string;
  isPremium: boolean;
  linkedVideoId?: string;
}

export const NEWS_CONTENT: NewsArticle[] = [
  {
    id: "na-1",
    headline: "African Tech Startups Raised $3.2 Billion in 2025",
    summary: "Venture capital investment in African technology companies reached record highs last year, driven by fintech and healthtech innovations.",
    content: `The African technology ecosystem continued its remarkable growth trajectory in 2025, with startups across the continent raising a combined $3.2 billion in venture capital funding.

Nigeria, Kenya, South Africa, and Egypt accounted for over 75% of the total investment, but emerging tech hubs in Ghana, Rwanda, and Senegal showed the fastest year-over-year growth.

Fintech remained the dominant sector, attracting 42% of all funding. However, healthtech and edtech saw significant increases, reflecting a growing recognition that technology solutions tailored to African contexts can achieve both social impact and financial returns.

"What we're seeing is not a bubble," said one prominent venture capitalist based in Lagos. "This is the natural result of a continent with the youngest population on Earth, rapid urbanization, and a generation of entrepreneurs who understand their markets better than anyone."

The trend shows no signs of slowing. Early data from 2026 suggests that investment is accelerating, with several mega-rounds already announced in the first quarter.`,
    category: "technology",
    timePosted: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    isPremium: false,
  },
  {
    id: "na-2",
    headline: "UNESCO Recognizes Timbuktu Manuscripts as Digital Heritage",
    summary: "Thousands of ancient manuscripts from Timbuktu have been digitized and officially recognized as part of the world's digital cultural heritage.",
    content: `In a landmark decision, UNESCO has formally recognized the digitized Timbuktu manuscripts as part of the world's digital cultural heritage, ensuring their preservation and accessibility for future generations.

The collection, comprising over 700,000 manuscripts dating from the 13th to the 17th century, covers subjects ranging from astronomy and mathematics to jurisprudence, medicine, and poetry. They represent one of the most significant collections of pre-colonial African scholarship in existence.

The digitization effort, which began in earnest after the manuscripts were threatened during the 2012 conflict in northern Mali, involved teams of archivists, historians, and technologists from across Africa and around the world.

"These manuscripts prove what we have always known," said the lead archivist. "Africa has a written intellectual tradition that is as rich and varied as any in the world. The digital preservation ensures that this knowledge will never be lost again."`,
    category: "world",
    timePosted: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    isPremium: false,
  },
  {
    id: "na-3",
    headline: "Rwanda's Green Energy Grid Powers 95% of Households",
    summary: "Rwanda has achieved near-universal electricity coverage through a combination of solar, hydro, and geothermal energy sources.",
    content: `Rwanda announced this week that its national electricity grid, powered almost entirely by renewable energy sources, now reaches 95% of all households — a figure that places the small East African nation among the world's leaders in green energy adoption.

The achievement is the culmination of a decade-long strategy that prioritized distributed solar installations in rural areas alongside larger hydroelectric and geothermal projects.

"Energy access is not a luxury," said a government spokesperson. "It is the foundation of education, healthcare, and economic opportunity. We chose to build our energy future on renewable sources because it is both the right thing to do and the smart thing to do."

The Rwandan model is being studied by other African nations seeking to expand electricity access without increasing carbon emissions.`,
    category: "business",
    timePosted: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    isPremium: false,
  },
  {
    id: "na-4",
    headline: "Pan-African AI Ethics Framework Adopted by 35 Nations",
    summary: "A new continental framework for the ethical development and deployment of artificial intelligence has been adopted by 35 African Union member states.",
    content: `Thirty-five African Union member states have formally adopted a Pan-African Framework for AI Ethics, establishing guidelines for the responsible development, deployment, and governance of artificial intelligence technologies across the continent.

The framework, developed over two years of consultation with technologists, ethicists, policymakers, and civil society organizations, addresses issues including data sovereignty, algorithmic bias, labor displacement, and the preservation of linguistic and cultural diversity.

Key provisions include requirements for AI systems deployed in Africa to support local languages, prohibitions on the use of AI for mass surveillance without judicial oversight, and mandates for transparency in automated decision-making systems that affect citizens' rights.

"Africa must not be a passive consumer of AI technology," said one of the framework's authors. "We must be active participants in shaping how these tools are developed and deployed. This framework ensures that African values — community, dignity, justice — are embedded in the AI systems that will shape our future."`,
    category: "technology",
    timePosted: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    isPremium: true,
  },
  {
    id: "na-5",
    headline: "Ancient Benin Bronzes Return Home After Century Abroad",
    summary: "A major European museum has returned 150 Benin Bronzes to Nigeria, marking the largest single repatriation of African cultural artifacts.",
    content: `In a historic ceremony in Benin City, 150 Benin Bronzes were formally returned to Nigeria after more than a century in European museum collections. The bronzes, seized by British forces during the punitive expedition of 1897, are among the finest examples of African metalwork ever created.

The repatriation represents the largest single return of African cultural artifacts by any European institution and has been hailed as a turning point in the global conversation about cultural heritage and colonial-era acquisitions.

"These are not just objects," said the Nigerian Minister of Culture. "They are the physical memory of our civilization. Their return is an act of justice, and we receive them with gratitude and with the solemn commitment to preserve them for all humanity."

The bronzes will be housed in the new Edo Museum of West African Art, designed by a team led by renowned architect David Adjaye.`,
    category: "world",
    timePosted: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    isPremium: false,
  },
];
