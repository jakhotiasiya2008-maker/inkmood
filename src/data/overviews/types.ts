export interface JourneyCharacter {
  id: string;
  name: string;
  intro: string;
  traits: [string, string, string];
  objects: string[];
  colors: string[];
  spoilerPct?: number;
}

export interface JourneyStoryStop {
  id: string;
  label: string;
  heading: string;
  body: string;
  marginNote: string;
}

export interface BookJourneyOverview {
  bookKeyMatch: string[]; // Open Library keys or lowercase title fragments
  title: string;
  author: string;
  firstPublished: string;
  genre: string;
  pages: number;
  storyStops: JourneyStoryStop[];
  moodItems: Array<{ label: string; color: string }>;
  characters: JourneyCharacter[];
}
