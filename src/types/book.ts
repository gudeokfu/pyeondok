export type FormatCode = 'LARGE_PRINT' | 'EBOOK' | 'AUDIOBOOK';

export type AccessPriority = 1 | 2 | 3;

export interface ReadingRoute {
  linkId: number;
  editionId: number;
  formatCode: FormatCode;
  volumeLabel: string | null;
  isbn13: string | null;
  providerName: string;
  sourceUrl: string | null;
  accessType: string;
  checkedOn: string | null;
  priorityNo: AccessPriority;
  routeLabel: string;
}

export interface EditionInfo {
  editionId: number;
  formatCode: FormatCode;
  volumeLabel: string | null;
  isbn13: string | null;
  loanRank: number | null;
  loanCount: number | null;
  routes: ReadingRoute[];
}

export interface WorkSummary {
  workId: number;
  title: string;
  author: string;
  classNo: string | null;
  classNm: string | null;
  coverUrl: string | null;
  largePrintLoanCount: number;
  bestLoanRank: number | null;
  availableFormats: FormatCode[];
  providers: string[];
  hasLibraryEbookOrAudio: boolean;
  largePrintVolumeCount: number;
}

export interface WorkDetail extends WorkSummary {
  editionsByFormat: {
    LARGE_PRINT: EditionInfo[];
    EBOOK: EditionInfo[];
    AUDIOBOOK: EditionInfo[];
  };
}

export interface CatalogStats {
  totalWorks: number;
  largePrintWorks: number;
  ebookWorks: number;
  audiobookWorks: number;
  isSampleData: boolean;
  categories: { name: string; count: number }[];
  providers: string[];
}

export interface WorksQueryResponse {
  works: WorkSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isSampleData: boolean;
}

export interface HoldingLibrary {
  libCode: string | null;
  libName: string;
  address: string | null;
  tel: string | null;
  homepage: string | null;
}

export interface LibraryHoldingsResponse {
  isbn: string;
  region: string;
  pageNo: number;
  pageSize: number;
  numFound: number;
  libraries: HoldingLibrary[];
  cached: boolean;
}

export interface ReadingEnvironmentSettings {
  fontSize: number;
  letterSpacing: number;
  lineHeight: number;
  fontFamily: 'gothic' | 'myeongjo';
  backgroundTheme: 'white' | 'ivory' | 'black';
  highContrast: boolean;
  globalFontScale: 'normal' | 'large' | 'xlarge';
}
