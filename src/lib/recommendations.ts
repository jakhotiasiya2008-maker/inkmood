import type { Book } from "./types";

export interface AuthorWorkRecommendation {
  title: string;
  author: string;
  year: number;
  note: string;
  buyUrl: string;
}

export interface SimilarBookRecommendation {
  title: string;
  author: string;
  reason: string;
  buyUrl: string;
}

const MORE_BY_AUTHOR: Record<string, AuthorWorkRecommendation[]> = {
  "susanna clarke": [
    {
      title: "Jonathan Strange & Mr Norrell",
      author: "Susanna Clarke",
      year: 2004,
      note: "Footnoted English magic, rival scholars & rain-slicked roads.",
      buyUrl: "https://bookshop.org/search?keywords=Jonathan+Strange+Mr+Norrell",
    },
    {
      title: "The Ladies of Grace Adieu",
      author: "Susanna Clarke",
      year: 2006,
      note: "Short fairy-tale vignettes with dry wit and twilight charm.",
      buyUrl: "https://bookshop.org/search?keywords=The+Ladies+of+Grace+Adieu",
    },
  ],
  "donna tartt": [
    {
      title: "The Little Friend",
      author: "Donna Tartt",
      year: 2002,
      note: "Hot southern summers, mystery, and haunting childhood memory.",
      buyUrl: "https://bookshop.org/search?keywords=The+Little+Friend+Donna+Tartt",
    },
    {
      title: "The Goldfinch",
      author: "Donna Tartt",
      year: 2013,
      note: "A stolen painting, grief, and lush late-night New York rooms.",
      buyUrl: "https://bookshop.org/search?keywords=The+Goldfinch+Donna+Tartt",
    },
  ],
  "madeline miller": [
    {
      title: "The Song of Achilles",
      author: "Madeline Miller",
      year: 2011,
      note: "Tender, devastating retelling of youth and destiny.",
      buyUrl: "https://bookshop.org/search?keywords=The+Song+of+Achilles",
    },
  ],
  "jane austen": [
    {
      title: "Persuasion",
      author: "Jane Austen",
      year: 1817,
      note: "Autumn second chances and one of literature’s finest letters.",
      buyUrl: "https://bookshop.org/search?keywords=Persuasion+Jane+Austen",
    },
    {
      title: "Emma",
      author: "Jane Austen",
      year: 1815,
      note: "Warm village comedy, matchmaking, and quiet realization.",
      buyUrl: "https://bookshop.org/search?keywords=Emma+Jane+Austen",
    },
  ],
  "travis baldree": [
    {
      title: "Bookshops & Bonedust",
      author: "Travis Baldree",
      year: 2023,
      note: "A cozy prequel full of seaside bookshops and gentle friendship.",
      buyUrl: "https://bookshop.org/search?keywords=Bookshops+and+Bonedust",
    },
  ],
  "toshikazu kawaguchi": [
    {
      title: "Tales from the Café",
      author: "Toshikazu Kawaguchi",
      year: 2020,
      note: "Four more warm cups of coffee and quiet second chances.",
      buyUrl: "https://bookshop.org/search?keywords=Tales+from+the+Cafe+Kawaguchi",
    },
  ],
};

const SIMILAR_BOOKS: Record<string, SimilarBookRecommendation[]> = {
  "piranesi": [
    {
      title: "The Starless Sea",
      author: "Erin Morgenstern",
      reason: "Dreamlike halls, secret underground libraries, and poetic wonder.",
      buyUrl: "https://bookshop.org/search?keywords=The+Starless+Sea",
    },
    {
      title: "Invisible Cities",
      author: "Italo Calvino",
      reason: "Luminous architectural imagination and calm, contemplative prose.",
      buyUrl: "https://bookshop.org/search?keywords=Invisible+Cities+Calvino",
    },
  ],
  "the secret history": [
    {
      title: "If We Were Villains",
      author: "M. L. Rio",
      reason: "Tight-knit conservatory friends, autumn campus mood & tragedy.",
      buyUrl: "https://bookshop.org/search?keywords=If+We+Were+Villains",
    },
    {
      title: "Brideshead Revisited",
      author: "Evelyn Waugh",
      reason: "Nostalgic Oxford evenings and bittersweet longing.",
      buyUrl: "https://bookshop.org/search?keywords=Brideshead+Revisited",
    },
  ],
  "legends & lattes": [
    {
      title: "The Spellshop",
      author: "Sarah Beth Durst",
      reason: "Cozy cottagecore baking, jam jars, and kind-hearted magic.",
      buyUrl: "https://bookshop.org/search?keywords=The+Spellshop+Sarah+Beth+Durst",
    },
    {
      title: "The House in the Cerulean Sea",
      author: "TJ Klune",
      reason: "Found-family warmth that feels like a blanket on a rainy night.",
      buyUrl: "https://bookshop.org/search?keywords=House+in+the+Cerulean+Sea",
    },
  ],
  "pride and prejudice": [
    {
      title: "North and South",
      author: "Elizabeth Gaskell",
      reason: "Sharp banter, slow-burn understanding, and emotional depth.",
      buyUrl: "https://bookshop.org/search?keywords=North+and+South+Gaskell",
    },
    {
      title: "The Blue Castle",
      author: "L. M. Montgomery",
      reason: "Quiet rebellion, lakeside cabins, and warm vintage romance.",
      buyUrl: "https://bookshop.org/search?keywords=The+Blue+Castle+Montgomery",
    },
  ],
  "circe": [
    {
      title: "Ariadne",
      author: "Jennifer Saint",
      reason: "Lyrical mythological retelling centered on fierce sisterhood.",
      buyUrl: "https://bookshop.org/search?keywords=Ariadne+Jennifer+Saint",
    },
    {
      title: "The Penelopiad",
      author: "Margaret Atwood",
      reason: "Wry, intimate perspective from an overlooked voice of legend.",
      buyUrl: "https://bookshop.org/search?keywords=The+Penelopiad",
    },
  ],
  "before the coffee gets cold": [
    {
      title: "Days at the Morisaki Bookshop",
      author: "Satoshi Yagisawa",
      reason: "Gentle Tokyo neighborhood calm and quiet healing among shelves.",
      buyUrl: "https://bookshop.org/search?keywords=Days+at+the+Morisaki+Bookshop",
    },
    {
      title: "What You Are Looking For Is in the Library",
      author: "Michiko Aoyama",
      reason: "Warm slice-of-life stories about finding your next chapter.",
      buyUrl: "https://bookshop.org/search?keywords=What+You+Are+Looking+For+Is+in+the+Library",
    },
  ],
};

export function getMoreByAuthor(
  book: Book,
  readBookTitles: Set<string>
): AuthorWorkRecommendation[] {
  const list = MORE_BY_AUTHOR[book.author.toLowerCase()] || [];
  return list.filter((rec) => !readBookTitles.has(rec.title.toLowerCase()));
}

export function getSimilarBooks(book: Book): SimilarBookRecommendation[] {
  return (
    SIMILAR_BOOKS[book.title.toLowerCase()] || [
      {
        title: "Days at the Morisaki Bookshop",
        author: "Satoshi Yagisawa",
        reason: "A calm, comforting read for rainy evenings in a quiet room.",
        buyUrl: "https://bookshop.org/search?keywords=Days+at+the+Morisaki+Bookshop",
      },
      {
        title: "The Starless Sea",
        author: "Erin Morgenstern",
        reason: "Rich atmosphere and a love letter to readers who keep quotes.",
        buyUrl: "https://bookshop.org/search?keywords=The+Starless+Sea",
      },
    ]
  );
}
