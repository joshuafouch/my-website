export type BlogImage = {
  url: string;
  name: string;
  folder: 'covers' | 'inline' | 'portraits' | 'professional' | 'personal';
};

export type Post = {
  title: string;
  slug: string;
  description: string;
  date: string;
  categories: string[];
  image: string;
  published: boolean;
};

export type Project = {
  title: string;
  slug: string;
  description: string;
  date: string;
  image: string;
  /** Longer writeup shown in the opened project card. */
  details?: string;
  sourceUrl?: string;
  tags?: string[];
  /** What kind of project it is ("full-stack", "research"): a free list like tags. */
  types?: string[];
  /** Extra pictures shown in the project details, after the cover. */
  images?: string[];
  published: boolean;
};

/** A tag (or project type) used before, offered as you type. */
export type TagSuggestion = {
  value: string;
  /** How many posts or projects use it, drafts included. */
  count: number;
};
