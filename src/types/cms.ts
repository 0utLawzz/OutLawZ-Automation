export type BlockType =
  | 'hero'
  | 'text_image'
  | 'services_grid'
  | 'portfolio_grid'
  | 'project_showcase'
  | 'statistics'
  | 'process_steps'
  | 'testimonials'
  | 'cta'
  | 'contact'
  | 'custom_embed';

export type BlockBackground = 'obsidian' | 'charcoal' | 'burgundy' | 'offwhite';

export type PageStatus = 'draft' | 'published';
export type PageVisibility = 'public' | 'unlisted' | 'hidden';

export type InquiryStatus =
  | 'New'
  | 'Reviewing'
  | 'Contacted'
  | 'Quoted'
  | 'In Progress'
  | 'Completed'
  | 'Rejected';

export const INQUIRY_STATUSES: InquiryStatus[] = [
  'New',
  'Reviewing',
  'Contacted',
  'Quoted',
  'In Progress',
  'Completed',
  'Rejected',
];

export const INQUIRY_SERVICE_CATEGORIES = [
  'Website Development',
  'Web Application Development',
  'Business Automation',
  'AI Integration',
  'Python Automation',
  'Google Sheets / Apps Script',
  'API Integration',
  'Existing Project Improvement / Remix',
  'Maintenance and Technical Support',
  'Other / Custom Project',
] as const;

export const BUDGET_RANGES = [
  'Under $1,000',
  '$1,000 – $3,000',
  '$3,000 – $7,500',
  '$7,500 – $15,000',
  '$15,000+',
  'To Be Discussed',
] as const;

export const TIMELINE_OPTIONS = [
  'Immediate (1–2 weeks)',
  'Standard (3–6 weeks)',
  'Quarter Planning (1–3 months)',
  'Flexible / Ongoing Retainer',
] as const;

export interface SocialLink {
  label: string;
  handle: string;
  href: string;
}

export interface SiteSettings {
  brandName: string;
  fullBrandName: string;
  tagline: string;
  motto: string;
  email: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  whatsappDefaultMessage: string;
  responseTime: string;
  githubUsername: string;
  logoUrl: string;
  bannerUrl: string;
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string;
  socials: SocialLink[];
  soundEffectsEnabled: boolean;
  updatedAt?: unknown;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  location: 'header' | 'footer';
  order: number;
  visible: boolean;
  openInNewTab: boolean;
  updatedAt?: unknown;
}

export interface GlobalBlock {
  id: string;
  key: 'navbar' | 'footer' | 'cta';
  title: string;
  enabled: boolean;
  headline: string;
  subtext: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  updatedAt?: unknown;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  navLabel: string;
  status: PageStatus;
  visibility: PageVisibility;
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string;
  isSystemPage: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PageBlock {
  id: string;
  type: BlockType;
  order: number;
  enabled: boolean;
  title: string;
  background: BlockBackground;
  layout: string;
  content: Record<string, unknown>;
  updatedAt?: unknown;
}

export interface MediaAsset {
  id: string;
  title: string;
  filename: string;
  altText: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  folder: string;
  source: 'upload' | 'brand' | 'external';
  uploadedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectRecord {
  id: string;
  title: string;
  slug: string;
  source: 'github' | 'custom';
  githubRepoName: string;
  githubFullName: string;
  githubUrl: string;
  liveUrl: string;
  description: string;
  customDescription: string;
  imageUrl: string;
  category: string;
  language: string;
  stars: number;
  forks: number;
  latestCommitMessage: string;
  latestCommitSha: string;
  latestCommitDate: string;
  metric: string;
  beforeState: string;
  afterState: string;
  deliverables: string[];
  featured: boolean;
  published: boolean;
  sortOrder: number;
  lastSyncedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectIntegration {
  id: string;
  projectId: string;
  name: string;
  provider: string;
  endpointUrl: string;
  authHeaderType: 'none' | 'bearer_env' | 'api_key_env';
  envKeyName: string;
  webhookEnabled: boolean;
  status: 'active' | 'error' | 'paused';
  lastCheckedAt: string;
  lastResponseCode: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GithubSyncLog {
  id: string;
  username: string;
  status: 'connected' | 'error' | 'disconnected';
  reposFetched: number;
  message: string;
  checkedBy: string;
  checkedAt?: unknown;
}

export interface InquiryRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
  serviceCategory: string;
  requestType: 'new_project' | 'remix_improvement';
  relatedProjectId: string;
  relatedProjectTitle: string;
  referenceUrl: string;
  budget: string;
  timeline: string;
  description: string;
  attachmentUrl: string;
  attachmentName: string;
  status: InquiryStatus;
  assignedTo: string;
  quotationAmount: string;
  quotationSummary: string;
  followUpDate: string;
  emailNotificationSent: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquiryNote {
  id: string;
  authorUid: string;
  authorEmail: string;
  type: 'note' | 'contact_history' | 'quote';
  body: string;
  createdAt?: unknown;
}

export interface InquiryFollowup {
  id: string;
  dueDate: string;
  note: string;
  completed: boolean;
  createdBy: string;
  createdAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}
