export interface CastCharacter {
  id: string;
  name: string;
  role: string;
  description: string;
  line: string;
  image: string;
  secondaryImage?: string;
}

export const SUMMER_OVERVIEW_TEXT =
  "Some summers change everything. Veer is almost sixteen, with more questions than friends. He feels as if everyone else received a manual for growing up, except him. Then comes a camp in the pines, people who refuse to leave him alone, late-night messages and a knock on a rainy night. Moving from loneliness to friendship and love, The Summer of Seventeen follows the messy business of losing yourself and finding who you are. It is for anyone who is still figuring things out.";

export const SUMMER_FACTS = [
  { label: "Author", value: "Vedant Baviskar" },
  { label: "Genre", value: "Coming-of-age / Young Adult" },
  { label: "Format", value: "Paperback" },
  { label: "Pages", value: "110 pages" },
  { label: "Language", value: "English" },
  { label: "Price", value: "MRP ₹299" },
  { label: "ISBN", value: "9789334640229" },
] as const;

export const SUMMER_CAST: CastCharacter[] = [
  {
    id: "veer",
    name: "Veer",
    role: "The Narrator",
    description: "Almost sixteen. More questions than friends.",
    line: "“Who wrote the rules?”",
    image: "/summer/cast/veer.jpg",
  },
  {
    id: "max",
    name: "Max",
    role: "The Alarm Clock",
    description: "His dog, and his alarm clock.",
    line: "“Bedsheets are not safe.”",
    image: "/summer/cast/max.jpg",
  },
  {
    id: "dad",
    name: "Dad",
    role: "Midnight Call",
    description: "Far away, but always calls at midnight.",
    line: "“Wait for it.”",
    image: "/summer/cast/dad.jpg",
  },
  {
    id: "mom",
    name: "Mom",
    role: "Home Base",
    description: "Makes the cake, the pancakes and the decisions.",
    line: "“You're going to camp.”",
    image: "/summer/cast/mom.jpg",
  },
  {
    id: "dr-lavanya",
    name: "Dr. Lavanya",
    role: "The Quiet Room",
    description: "The therapist who asks better questions.",
    line: "“Who told you happiness has a timetable?”",
    image: "/summer/cast/dr-lavanya.jpg",
  },
  {
    id: "aneesa",
    name: "Aneesa",
    role: "Next Door",
    description: "The neighbour with an opinion on everything.",
    line: "“Open the door.”",
    image: "/summer/cast/aneesa.jpg",
  },
  {
    id: "steve",
    name: "Steve",
    role: "The Spark",
    description: "Loud, and impossible to refuse.",
    line: "“BROOOOO.”",
    image: "/summer/cast/steve.jpg",
  },
  {
    id: "noah-jimmy",
    name: "Noah and Jimmy",
    role: "Camp Company",
    description: "One argues, one quietly notices.",
    line: "“Camp comes with company.”",
    image: "/summer/cast/noah.jpg",
    secondaryImage: "/summer/cast/jimmy.jpg",
  },
  {
    id: "vidya",
    name: "Vidya",
    role: "An Ordinary Thursday",
    description: "A late entry on an ordinary Thursday.",
    line: "“Do you have an extra pen?”",
    image: "/summer/cast/vidya.jpg",
  },
];

export const SUMMER_QUOTES: Array<{ text: string; tag: string }> = [
  {
    text: "“I am turning sixteen tomorrow.”",
    tag: "11:58 P.M. · Dark Bedroom",
  },
  {
    text: "“Who made this Blueprint?”",
    tag: "I · The Blueprint",
  },
  {
    text: "What is Earth without Art? Just a Rock.",
    tag: "III · The Life Within Art",
  },
  {
    text: "“Maybe love wasn't always the person who made you feel like you were living in a film.”",
    tag: "The Paperback Edition",
  },
  {
    text: "“For anyone who is still figuring it out, or has forgotten that nobody ever did.”",
    tag: "Stepping Into Something New",
  },
  {
    text: "A story that stays with you, long after the summer ends.",
    tag: "About the Book",
  },
];

export const HANDBOOK_RULES_PRIMARY = [
  {
    num: "01",
    text: "“Everybody else looks like they read the manual. They didn't. They're just better at squinting.”",
    filedUnder: "High school hallways & midnight ceiling-staring.",
  },
  {
    num: "02",
    text: "“If your dog sits next to you without asking what's wrong, you are legally required to share half your biscuit.”",
    filedUnder: "Unconditional alliances.",
  },
  {
    num: "03",
    text: "“Three friends will always agree on where to eat only after 45 minutes of saying 'I'm fine with anything.'”",
    filedUnder: "Camp logistics.",
  },
  {
    num: "04",
    text: "“Never trust a quiet phone at 11:58 p.m. If it's going to ring, it waits until you're almost asleep.”",
    filedUnder: "Fathers & time zones.",
  },
] as const;

export const HANDBOOK_RULES_EXTRA = [
  {
    num: "05",
    text: "“Nothing good or sensible happens after 2:30 a.m. — except the conversations you remember ten years later.”",
    filedUnder: "Rain on the porch.",
  },
  {
    num: "06",
    text: "“Being sixteen is mostly pretending you meant to trip on that step.”",
    filedUnder: "Dignity management.",
  },
  {
    num: "07",
    text: "“When someone becomes your entire world, remember to check if they still know where the door is.”",
    filedUnder: "First love footnotes.",
  },
  {
    num: "08",
    text: "“Silence isn't awkward once you stop trying to fill it with things you don't mean.”",
    filedUnder: "The Summer of Seventeen.",
  },
] as const;

export const SUMMER_PLAYLIST = {
  title: "Veer's Playlist",
  subtitle:
    "Late-night drives, pine-camp stillness, and rain on the glass. Press play on Spotify below.",
  trackNum: "01",
  trackTitle: "THE GREATEST",
  artist: "Billie Eilish",
  spotifyEmbedSrc:
    "https://open.spotify.com/embed/track/6TGd66r0nlPaYm3KIoI7ET?utm_source=generator&theme=0",
  vinylImage: "/summer/vinyl-disc.png",
} as const;

export const EXCERPT_PAGE_40 = [
  "Then I heard it.",
  "A knock.",
  "I paused the movie.",
  "Another one. This time, louder.",
  "I looked towards the door. The sound came again, followed by a brief silence. The rain continued outside, tapping against the glass. For a moment, I wondered whether the knocking had actually happened or whether my imagination had borrowed it from the movie.",
  "Then it happened again.",
  "My heartbeat had begun to follow the rhythm. I checked the time.",
  "2:57 a.m.",
  "Wonderful.",
  "I slowly got up, trying to convince myself that it was probably nothing. Perhaps a branch had fallen against the door. Perhaps the wind had moved something outside. Perhaps—",
  "“Veer.”",
  "I froze.",
  "I knew that voice.",
  "“Veer, open the door.”",
  "Aneesa.",
  "I walked towards the entrance and looked through the peephole. She was standing outside, her hair damp, one hand holding her phone and the other wrapped around herself. Her expression was difficult to read.",
  "I opened the door.",
  "“What are you doing here?”",
  "“Hello to you too.”",
];

export const EXCERPT_PAGE_41 = [
  "“It’s three in the morning.”",
  "“I know how clocks work, Veer.”",
  "I stepped aside. She walked in, leaving a few drops of rain on the floor. I closed the door and looked at her again.",
  "“Are you okay?”",
  "She didn’t answer immediately. Instead, she looked towards the television, where a frozen frame of a woman standing in a dark hallway was still staring at us.",
  "“You’re watching horror movies?”",
  "“Not anymore. Apparently, the horror has arrived in person.”",
  "She gave me a look.",
  "“Very funny.”",
  "“I try.”",
  "For a few seconds, neither of us said anything. I went to the kitchen and came back with a glass of water. She took it, holding it between both hands.",
  "“Did something happen?” I asked.",
  "“Can I just sit here for a while?”",
  "“Of course.”",
  "I didn’t ask again.",
  "We sat in the living room. The television continued playing silently, its light moving across the walls. Outside, the rain had grown heavier. Aneesa stared at the glass in her hands.",
  "“I think I’m tired,” she said.",
  "“Well, it’s three in the morning. That’s generally when people are tired.”",
  "She almost smiled.",
  "“Not that kind of tired.”",
  "I looked at her. There was something different about her that night. Aneesa was usually prepared for everything. She had an answer for almost every question, an opinion about almost every subject and an irritating ability to make people feel they hadn’t studied enough, even when they had. She was the kind of person who made a timetable and probably felt personally offended when someone didn’t follow one.",
  "But tonight she looked like someone who had misplaced the instructions to her own life.",
  "“I don’t know what I’m doing anymore,” she said.",
];

export const SUMMER_AUTHOR = {
  name: "Vedant Baviskar",
  tagline:
    "A dreamer, a storyteller, and a believer in the magic of second chances.",
  photo: "/summer/author-silhouette.jpg",
  bio: [
    "Vedant Baviskar is the author of The Summer of Seventeen, his debut novel.",
    "He has been writing since he was five, long before he knew it was something people did on purpose. He started because he wanted to express himself and didn’t have anyone to tell, so he gave his feelings to pen and paper instead. This book began when he was fourteen, and it took until the summer in its title to finish it.",
    "Vedant is the founder and CEO of Vesa Studios, a digital brand agency in Pune, and a member of Google Developer Groups (GDG) on Campus. He studies at the School of Mechatronics, Symbiosis Skills and Professional University.",
    "He believes most problems look smaller after a good conversation, a long walk or a decent pizza.",
    "Veer, the narrator of this book, is fictional. The two are very much different people, and Vedant would like that on record. (Veer overthinks. Vedant is merely thoughtful.)",
  ],
  instagram: "https://instagram.com/this.is_vedant_12",
  linkedin: "https://linkedin.com/in/vedant-baviskar",
  goodreads:
    "https://www.goodreads.com/book/show/259356141-the-summer-of-seventeen",
  website: "https://the-summer-of-seventeen.vercel.app/",
} as const;

export const SUMMER_COMMUNITY_PROMPTS = [
  {
    id: "prompt-blueprint",
    author: "Shelf Mate",
    question: "Who made your blueprint?",
    detail:
      "In Chapter I, Veer wonders who set the rules, the punishments, the sequence, and the manner. Who shaped yours — and which rule are you still unlearning?",
    spoilerNote: "Themes from Chapter I (early in the book).",
    isSpoiler: false,
  },
  {
    id: "prompt-character",
    author: "Shelf Mate",
    question: "Which character feels like you?",
    detail:
      "Veer, Aneesa, Steve, Dr. Lavanya, Noah and Jimmy, or Vidya — who feels closest to your own seventeen?",
    spoilerNote: "Contains late-entry character mention (Vidya) & Aneesa's 2:57 a.m. moment.",
    isSpoiler: true,
  },
] as const;
