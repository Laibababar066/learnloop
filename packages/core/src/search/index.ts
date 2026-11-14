export { searchResources, getRelatedResources } from './search-resources';
export type { ResourceSearchResult, SearchResourcesResult } from './search-resources';

export { searchTutors } from './search-tutors';
export type { TutorSearchResult, SearchTutorsResult } from './search-tutors';

export { getSuggestions } from './suggestions';
export type { Suggestion } from './suggestions';

export { parseSearchQuery, resolveUniversityAlias, resolveCourseAlias } from './query-parser';
export type { ParsedQuery } from './query-parser';

export {
  searchQuerySchema,
  suggestionQuerySchema,
  resourceIdSchema,
  searchParamsToObject,
  MAX_QUERY_LENGTH,
  SEARCH_TABS,
  PRICE_FILTERS,
} from './search-schemas';
export type { SearchQuery, SuggestionQuery, SearchTab, PriceFilter } from './search-schemas';
