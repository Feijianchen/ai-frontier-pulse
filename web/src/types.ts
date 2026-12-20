export interface VendorNewsItem {
  id: string;
  vendor: string;
  title: string;
  change_type: string;
  date: string;
  summary: string;
  why_it_matters: string;
  source_url: string;
  source_label?: string;
  tags?: string[];
  verified_primary?: boolean;
  issue_date?: string;
  issue_number?: number;
}

export interface PaperItem {
  id: string;
  arxiv_id?: string;
  title: string;
  authors: string[];
  published_at?: string;
  domain: string;
  difficulty: string;
  reproducibility?: string;
  hf_upvotes?: number;
  core_intuition: string;
  prerequisites: string[];
  why_it_matters: string;
  paper_url: string;
  hf_url?: string;
  code_url?: string | null;
  blockbuster_reason?: string;
  is_official_tech_report?: boolean;
  issue_date?: string;
  issue_number?: number;
}

export interface GithubProjectItem {
  id: string;
  full_name: string;
  name: string;
  repo_url: string;
  stars?: number;
  forks?: number;
  language?: string;
  license?: string;
  pushed_at?: string;
  domain: string;
  summary: string;
  why_interesting: string;
  study_points: string[];
  issue_date?: string;
  issue_number?: number;
}

export interface LearningLabItem {
  id: string;
  curriculum_id: string;
  module_name: string;
  title: string;
  type: 'micro_lab' | 'mini_project' | string;
  difficulty: string;
  summary: string;
  concepts: string[];
  prerequisites?: string[];
  code_language?: string;
  runnable?: boolean;
  code_snippet: string;
  extension_tasks?: string[];
  code_verified?: boolean;
  verified_stdout?: string;
}

export interface IssueVerification {
  fact_check_passed: boolean;
  fact_check_notes: string;
  verified_at?: string;
  url_checks_passed?: number;
  url_checks_total?: number;
  github_verified_count?: number;
  papers_verified_count?: number;
  code_verified?: boolean;
  verifier_version?: string;
}

export interface IssueData {
  issue_number: number;
  date: string;
  title: string;
  summary: string;
  edition_type: string;
  reading_time_min: number;
  vendor_news: VendorNewsItem[];
  papers: PaperItem[];
  github_projects: GithubProjectItem[];
  learning_lab: LearningLabItem;
  verification: IssueVerification;
}

export interface IssueSummary {
  issue_number: number;
  date: string;
  title: string;
  summary: string;
  edition_type: string;
  reading_time_min: number;
  counts: {
    vendor_news: number;
    papers: number;
    github_projects: number;
    learning_lab: number;
  };
  verified: boolean;
  code_verified: boolean;
}

export interface SiteIndex {
  site_name: string;
  site_subtitle: string;
  repo_url: string;
  timezone: string;
  schedule_display: string;
  updated_at: string;
  latest_date: string | null;
  totals: {
    issues: number;
    vendor_news: number;
    papers: number;
    github_projects: number;
    labs_published: number;
    hot_labs_published?: number;
    curriculum_topics: number;
  };
  issues: IssueSummary[];
}

export interface VendorsIndex {
  updated_at: string;
  count: number;
  vendors: string[];
  change_types: string[];
  items: VendorNewsItem[];
}

export interface PapersIndex {
  updated_at: string;
  count: number;
  domains: string[];
  items: PaperItem[];
}

export interface ReposIndex {
  updated_at: string;
  count: number;
  domains: string[];
  items: GithubProjectItem[];
}

export interface CurriculumTopic {
  id: string;
  module_id: string;
  module_name: string;
  title: string;
  type: 'micro_lab' | 'mini_project' | string;
  difficulty: string;
  prerequisites: string[];
  learning_objectives: string[];
  published: boolean;
  published_info: {
    issue_date: string;
    issue_number: number;
    title: string;
    type: string;
    difficulty: string;
    code_verified: boolean;
    summary: string;
  } | null;
}

export interface CurriculumModule {
  id: string;
  name: string;
  summary: string;
  topics: CurriculumTopic[];
}

export interface HotLabItem {
  id: string;
  curriculum_id: string;
  module_name: string;
  title: string;
  type: string;
  difficulty: string;
  summary: string;
  concepts?: string[];
  issue_date: string;
  issue_number: number;
  code_verified: boolean;
}

export interface LearningIndex {
  updated_at: string;
  published_count: number;
  total_topics: number;
  hot_labs_count?: number;
  modules: CurriculumModule[];
  hot_labs?: HotLabItem[];
}

export interface SavedBookmark {
  id: string;
  kind: 'vendor' | 'paper' | 'repo' | 'lab';
  title: string;
  subtitle: string;
  url?: string;
  issue_date?: string;
  saved_at: string;
}

export interface UserState {
  readIds: string[];
  completedLabs: string[];
  bookmarks: SavedBookmark[];
  notes: Record<string, string>;
}
