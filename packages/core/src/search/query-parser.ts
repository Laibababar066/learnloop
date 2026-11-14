/**
 * Search Query Parser
 *
 * Splits a raw search string into structured tokens:
 * - universityTokens: matched university aliases (NUST, FAST, "nu", etc.)
 * - courseTokens: matched course aliases (DSA, OS, DB, "data structures", etc.)
 * - freeTextTokens: remaining unmatched words
 *
 * Used by the search service to weight results by category.
 */

/** Known university aliases → shortName mappings (case-insensitive) */
const UNIVERSITY_ALIASES: Record<string, string> = {
  // FAST-NUCES
  fast: 'FAST-NUCES',
  nuces: 'FAST-NUCES',
  'fast-nu': 'FAST-NUCES',
  'fast-nuces': 'FAST-NUCES',
  nu: 'FAST-NUCES',
  // NUST
  nust: 'NUST',
  seecs: 'NUST',
  smme: 'NUST',
  // GIKI
  giki: 'GIKI',
  gik: 'GIKI',
  // COMSATS
  comsats: 'COMSATS',
  cui: 'COMSATS',
  // LUMS
  lums: 'LUMS',
  sse: 'LUMS',
  // UET
  uet: 'UET Lahore',
  uetl: 'UET Lahore',
  // IBA
  iba: 'IBA Karachi',
  // ITU
  itu: 'ITU',
};

/** Known course aliases → canonical course name mappings (case-insensitive) */
const COURSE_ALIASES: Record<string, string> = {
  // Data Structures
  dsa: 'Data Structures and Algorithms',
  'data structures': 'Data Structures and Algorithms',
  'data structure': 'Data Structures and Algorithms',
  algo: 'Data Structures and Algorithms',
  algorithms: 'Data Structures and Algorithms',
  // Operating Systems
  os: 'Operating Systems',
  'operating system': 'Operating Systems',
  'operating systems': 'Operating Systems',
  // Database
  db: 'Database Systems',
  dbms: 'Database Systems',
  databases: 'Database Systems',
  database: 'Database Systems',
  sql: 'Database Systems',
  // OOP
  oop: 'Object Oriented Programming',
  'object oriented': 'Object Oriented Programming',
  // Programming Fundamentals
  pf: 'Programming Fundamentals',
  programming: 'Programming Fundamentals',
  // Computer Networks
  cn: 'Computer Networks',
  networks: 'Computer Networks',
  networking: 'Computer Networks',
  // Discrete Math
  dm: 'Discrete Mathematics',
  'discrete math': 'Discrete Mathematics',
  // Assembly
  coal: 'Computer Architecture & Assembly',
  assembly: 'Computer Architecture & Assembly',
  // Automata
  toa: 'Theory of Automata',
  automata: 'Theory of Automata',
  // Software Engineering
  se: 'Software Engineering',
  // AI
  ai: 'Artificial Intelligence',
  // Machine Learning
  ml: 'Machine Learning',
  // Web
  'web dev': 'Web Technologies',
  'web tech': 'Web Technologies',
  'full stack': 'Web Technologies',
  // Calculus
  calculus: 'Calculus & Analytical Geometry',
  calc: 'Calculus & Analytical Geometry',
  // Linear Algebra
  la: 'Linear Algebra',
  'linear algebra': 'Linear Algebra',
  // Stats
  stats: 'Probability & Statistics',
  statistics: 'Probability & Statistics',
  probability: 'Probability & Statistics',
  // DLD
  dld: 'Digital Logic Design',
  'logic design': 'Digital Logic Design',
  // HCI
  hci: 'Human Computer Interaction',
  // Compilers
  cc: 'Compiler Construction',
  compilers: 'Compiler Construction',
  // Python (maps to PF or ML contextually, but we match it broadly)
  python: 'Programming Fundamentals',
  // Security
  infosec: 'Information Security',
  'cyber security': 'Information Security',
  security: 'Information Security',
  // Cloud
  cloud: 'Cloud Computing',
  'distributed systems': 'Cloud Computing',
  // Mobile
  'mobile dev': 'Mobile Application Development',
  android: 'Mobile Application Development',
  flutter: 'Mobile Application Development',
  // Numerical
  'numerical analysis': 'Numerical Computing',
};

export interface ParsedQuery {
  /** Matched university shortNames */
  universityTokens: string[];
  /** Matched canonical course names */
  courseTokens: string[];
  /** Remaining free-text tokens for full-text search */
  freeTextTokens: string[];
  /** Original raw query */
  raw: string;
}

/**
 * Parse a raw search query into structured tokens.
 *
 * Strategy:
 * 1. Normalize to lowercase, split into words
 * 2. Try multi-word matches first (e.g., "data structures", "operating systems")
 * 3. Then single-word matches for remaining tokens
 * 4. Anything unmatched becomes free text
 */
export function parseSearchQuery(raw: string): ParsedQuery {
  const result: ParsedQuery = {
    universityTokens: [],
    courseTokens: [],
    freeTextTokens: [],
    raw: raw.trim(),
  };

  if (!result.raw) return result;

  const normalized = result.raw.toLowerCase();
  const words = normalized.split(/\s+/).filter(Boolean);

  // Track which word indices have been consumed
  const consumed = new Set<number>();

  // Pass 1: Try two-word combinations
  for (let i = 0; i < words.length - 1; i++) {
    const twoWord = `${words[i]} ${words[i + 1]}`;

    if (COURSE_ALIASES[twoWord]) {
      const courseName = COURSE_ALIASES[twoWord]!;
      if (!result.courseTokens.includes(courseName)) {
        result.courseTokens.push(courseName);
      }
      consumed.add(i);
      consumed.add(i + 1);
    }
  }

  // Pass 2: Try three-word combinations (e.g., "data structures algorithms")
  for (let i = 0; i < words.length - 2; i++) {
    if (consumed.has(i) || consumed.has(i + 1) || consumed.has(i + 2)) continue;
    const threeWord = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;

    if (COURSE_ALIASES[threeWord]) {
      const courseName = COURSE_ALIASES[threeWord]!;
      if (!result.courseTokens.includes(courseName)) {
        result.courseTokens.push(courseName);
      }
      consumed.add(i);
      consumed.add(i + 1);
      consumed.add(i + 2);
    }
  }

  // Pass 3: Single-word matches for remaining tokens
  for (let i = 0; i < words.length; i++) {
    if (consumed.has(i)) continue;
    const word = words[i]!;

    const cleanWord = word.replace(/^[^\w]+|[^\w]+$/g, '');

    // Check university aliases
    const matchedUni =
      UNIVERSITY_ALIASES[word] || (cleanWord ? UNIVERSITY_ALIASES[cleanWord] : undefined);
    if (matchedUni) {
      if (!result.universityTokens.includes(matchedUni)) {
        result.universityTokens.push(matchedUni);
      }
      consumed.add(i);
      continue;
    }

    // Check course aliases
    const matchedCourse =
      COURSE_ALIASES[word] || (cleanWord ? COURSE_ALIASES[cleanWord] : undefined);
    if (matchedCourse) {
      if (!result.courseTokens.includes(matchedCourse)) {
        result.courseTokens.push(matchedCourse);
      }
      consumed.add(i);
      continue;
    }
  }

  // Pass 4: Remaining unconsumed words → free text
  for (let i = 0; i < words.length; i++) {
    if (!consumed.has(i)) {
      result.freeTextTokens.push(words[i]!);
    }
  }

  return result;
}

/** Get the canonical university shortName for an alias, or null */
export function resolveUniversityAlias(alias: string): string | null {
  return UNIVERSITY_ALIASES[alias.toLowerCase()] ?? null;
}

/** Get the canonical course name for an alias, or null */
export function resolveCourseAlias(alias: string): string | null {
  return COURSE_ALIASES[alias.toLowerCase()] ?? null;
}
