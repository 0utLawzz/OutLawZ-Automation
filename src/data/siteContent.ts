export type ProjectCategory = 'Web Development' | 'Workflow Automation' | 'AI Operations';

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  summary: string;
  deliverables: string[];
  outcome: string;
  featured?: boolean;
}

export interface PortfolioProject {
  id: string;
  title: string;
  client: string;
  category: ProjectCategory;
  year: string;
  image: string;
  imageAlt: string;
  metric: string;
  summary: string;
  beforeState: string;
  afterState: string;
  architectureSteps: string[];
  deliverables: string[];
  demoNodes: {
    label: string;
    detail: string;
    latency: string;
  }[];
}

export interface ProcessStep {
  number: string;
  title: string;
  duration: string;
  summary: string;
  clientInput: string;
  deliverable: string;
}

export const SITE_CONFIG = {
  brandName: 'OutLawZ',
  fullBrandName: 'OutLawZ Automation',
  motto: 'Be The Name',
  pillars: 'Innovate · Automate · Grow',
  email: 'net2outlawzz@gmail.com',
  whatsappNumber: '923325195959',
  whatsappDisplay: '+92 332 5195959',
  whatsappDefaultMessage:
    'Hello OutLawZ Automation, I would like to discuss a web, workflow automation, or AI project.',
  responseTime: 'Within 1 business day',
  socials: [
    { label: 'GitHub', handle: '@0utLawzz', href: 'https://github.com/0utLawzz' },
    { label: 'Facebook', handle: '/outlawzautomation', href: 'https://facebook.com/outlawzautomation' },
    { label: 'YouTube', handle: 'OutLawZ Automation', href: 'https://youtube.com/@outlawzautomation' },
    { label: 'X', handle: '@0utLawzz', href: 'https://x.com/0utLawzz' },
  ],
};

export const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Portfolio', href: '#portfolio' },
  { label: 'Our Process', href: '#process' },
  { label: 'Contact', href: '#contact' },
] as const;

export const HERO_CONTENT = {
  eyebrow: 'Be The Name · Innovate · Automate · Grow',
  headline: 'Turn Ideas Into Intelligent Digital Solutions.',
  supportingText:
    'OutLawZ Automation helps businesses simplify operations through web solutions, workflow automation and AI-powered technology.',
  primaryCta: 'Explore Our Services',
  secondaryCta: 'Discuss Your Project',
  heroImage: '/src/assets/images/hero_outlawz_studio_1796946319169.jpg',
  heroImageAlt:
    'OutLawZ Automation engineering studio with ultrawide monitor displaying automated workflow architecture',
  highlights: [
    { label: 'Manual Work Reduced', value: '18+ hrs/wk', detail: 'Per automated team' },
    { label: 'Delivery Cadence', value: '2–6 Weeks', detail: 'From blueprint to release' },
    { label: 'System Reliability', value: '99.9%', detail: 'Monitored production pipelines' },
    { label: 'Code Ownership', value: '100% Yours', detail: 'Clean architecture & handover' },
  ],
};

export const ABOUT_CONTENT = {
  kicker: 'About OutLawZ Automation',
  headline: 'Engineering built to remove friction and scale daily operations.',
  paragraphs: [
    'OutLawZ Automation is an information technology partner focused on simplifying how modern businesses operate. Whether a company needs a high-speed web presence, custom Python scripting, Google Apps Script workflows, or applied AI operations, we replace fragmented manual tasks with cohesive software.',
    'Every solution is built mobile-first, cleanly documented, and structured so your team can maintain and extend it without vendor lock-in.',
  ],
  image: '/src/assets/images/about_engineering_team_1796946319119.jpg',
  imageAlt:
    'OutLawZ Automation engineers reviewing system architecture diagrams on a large display',
  capabilities: [
    {
      title: 'Web Solutions & Dashboards',
      description: 'Responsive websites, operational dashboards, and client portals tuned for speed and SEO.',
    },
    {
      title: 'Python & Apps Script Automation',
      description: 'Custom scripts, data parsers, and Google Workspace automations that eliminate repetitive work.',
    },
    {
      title: 'AI Tools & Operations',
      description: 'Practical AI pipelines for document extraction, inquiry routing, and structured drafting.',
    },
    {
      title: 'Technical Support & Data Ops',
      description: 'Dependable virtual technical assistance, data hygiene, and ongoing system maintenance.',
    },
  ],
};

export const SERVICES_LIST: ServiceItem[] = [
  {
    id: 'web-development',
    number: '01',
    title: 'Web Development (Sites, Dashboards & Portals)',
    summary:
      'High-speed company websites, interactive portfolios, and operational dashboards engineered mobile-first with clean technical SEO.',
    deliverables: [
      'Responsive React, TypeScript & modern web apps',
      'Custom client portals & executive metrics dashboards',
      'Technical SEO, schema markup & Core Web Vitals tuning',
    ],
    outcome: 'Fast-loading digital storefronts and internal portals that convert and perform on any screen.',
    featured: true,
  },
  {
    id: 'workflow-automation',
    number: '02',
    title: 'Workflow Automation (Apps Script & APIs)',
    summary:
      'Connect Google Workspace, CRMs, spreadsheets, WhatsApp, and billing tools into automated pipelines that run reliably in the background.',
    deliverables: [
      'Google Apps Script & Workspace process automation',
      'REST API & webhook integrations between SaaS tools',
      'Automated lead capture, alerts & invoice triggers',
    ],
    outcome: 'Zero manual copy-pasting across departments and instant visibility on key events.',
    featured: true,
  },
  {
    id: 'python-automation',
    number: '03',
    title: 'Python Automation & Custom Scripting',
    summary:
      'Purpose-built Python scripts and scheduled backend jobs for heavy data processing, report generation, and multi-source synchronization.',
    deliverables: [
      'Automated CSV, Excel & PDF processing pipelines',
      'Scheduled data extraction & ledger reconciliation scripts',
      'Custom CLI & lightweight internal micro-tools',
    ],
    outcome: 'Hours of weekly spreadsheet manipulation condensed into seconds of verified execution.',
  },
  {
    id: 'ai-operations',
    number: '04',
    title: 'AI Tools & AI Operations',
    summary:
      'Practical AI systems integrated directly into daily business workflows—from smart ticket triage to structured knowledge retrieval.',
    deliverables: [
      'AI inquiry classification & response drafting',
      'Automated document parsing & structured summaries',
      'Custom internal assistants grounded in company docs',
    ],
    outcome: 'Faster turnaround times with clear human approval checkpoints.',
  },
  {
    id: 'data-virtual-assistant',
    number: '05',
    title: 'Data Entry & Virtual Assistant Services',
    summary:
      'Structured operational support for catalog management, CRM hygiene, spreadsheet standardization, and recurring administrative workflows.',
    deliverables: [
      'Structured database entry & catalog formatting',
      'CRM cleanup, deduplication & validation',
      'Scheduled reporting & back-office coordination',
    ],
    outcome: 'Clean, dependable business records ready for automation and executive reporting.',
  },
  {
    id: 'it-support',
    number: '06',
    title: 'IT Support & Technical Assistance',
    summary:
      'Responsive troubleshooting, website maintenance, hosting upkeep, and direct technical guidance so your systems stay healthy year-round.',
    deliverables: [
      'Ongoing site updates, backups & uptime checks',
      'Tool configuration, email DNS & workspace setup',
      'Direct support channel via WhatsApp and email',
    ],
    outcome: 'Dependable technical backup without the overhead of an in-house IT team.',
  },
];

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'route-dispatch-engine',
    title: 'Automated Logistics Dispatch & Fleet Portal',
    client: 'Meridian Freight Group',
    category: 'Workflow Automation',
    year: '2026',
    image: '/src/assets/images/portfolio_logistics_automation_1796946319303.jpg',
    imageAlt: 'Laptop and tablet displaying automated logistics dispatch and fleet tracking dashboard',
    metric: '94% faster dispatch assignment across 1,400+ weekly orders',
    summary:
      'Replaced manual spreadsheet routing with an automated dispatch web portal and API pipeline that assigns carriers, verifies delivery windows, and sends live WhatsApp updates.',
    beforeState:
      'Coordinators spent 4 hours every morning copying order CSVs between email, carrier portals, and driver group chats.',
    afterState:
      'Incoming orders are validated automatically, assigned to optimal routes in seconds, and tracked from one operations dashboard.',
    architectureSteps: [
      'Order Webhook Ingestion',
      'Zone & Capacity Rule Engine',
      'Carrier Label Generation',
      'WhatsApp Driver Notification',
    ],
    deliverables: [
      'Dispatch Control Dashboard',
      'Automated Carrier Routing Engine',
      'Driver WhatsApp Alert Pipeline',
    ],
    demoNodes: [
      { label: '01. Order Received', detail: 'Validates SKU weights, postcode & SLA window', latency: '120ms' },
      { label: '02. Route Matched', detail: 'Selects lowest-cost carrier within cutoff time', latency: '240ms' },
      { label: '03. Dispatch Confirmed', detail: 'Logs tracking ID and notifies customer & driver', latency: '180ms' },
    ],
  },
  {
    id: 'ai-support-triage',
    title: 'AI Inquiry Triage & Knowledge Router',
    client: 'Vanguard Technical Services',
    category: 'AI Operations',
    year: '2026',
    image: '/src/assets/images/portfolio_ai_support_triage_1796946321006.jpg',
    imageAlt: 'Desktop monitor showing AI document triage and intelligent ticket classification interface',
    metric: '68% reduction in first-response turnaround within 60 days',
    summary:
      'Built an AI classification and draft-preparation system that reads incoming customer emails and PDF attachments, categorizes urgency, and routes tickets to specialists.',
    beforeState:
      'Support leads manually read hundreds of daily emails and PDF attachments before forwarding them to technical teams.',
    afterState:
      'Incoming inquiries are structured, tagged by urgency, matched with service history, and queued with ready-to-review draft replies.',
    architectureSteps: [
      'Email & PDF Attachment Parser',
      'AI Intent & Urgency Classifier',
      'Knowledge Base Context Lookup',
      'Specialist Queue Assignment',
    ],
    deliverables: [
      'AI Classification Pipeline',
      'Human-Review Draft Queue',
      'SLA Escalation Triggers',
    ],
    demoNodes: [
      { label: '01. Attachment Parsed', detail: 'Extracts invoice number, asset ID & issue summary', latency: '450ms' },
      { label: '02. Urgency Scored', detail: 'Routes critical outages directly to on-call lead', latency: '310ms' },
      { label: '03. Draft Prepared', detail: 'Generates grounded response citing warranty terms', latency: '620ms' },
    ],
  },
  {
    id: 'b2b-ordering-portal',
    title: 'Mobile-First B2B Wholesale Ordering Platform',
    client: 'Northline Supply Co.',
    category: 'Web Development',
    year: '2025',
    image: '/src/assets/images/portfolio_commerce_web_platform_1796946320521.jpg',
    imageAlt: 'Studio display showcasing a fast B2B wholesale ordering and inventory web portal',
    metric: '+112% online self-serve reorders in 4 months',
    summary:
      'Engineered a lightweight, mobile-first wholesale catalog and instant reorder portal synchronized directly with warehouse stock levels and account pricing tiers.',
    beforeState:
      'Trade buyers had to call or message sales reps to verify stock availability and repeat past orders.',
    afterState:
      'Buyers log in from any mobile device, view live contract pricing, reorder previous carts in two taps, and receive instant digital invoices.',
    architectureSteps: [
      'Mobile-First Web Storefront',
      'Contract Tier Pricing Engine',
      'Live Warehouse Inventory Sync',
      'Instant PDF Invoice Trigger',
    ],
    deliverables: [
      'Custom B2B Web Portal',
      'Real-Time Inventory API Sync',
      'SEO-Optimized Public Catalog',
    ],
    demoNodes: [
      { label: '01. Buyer Authenticated', detail: 'Loads custom price list and net-30 credit limit', latency: '95ms' },
      { label: '02. Stock Verified', detail: 'Checks live warehouse bin counts before checkout', latency: '140ms' },
      { label: '03. Order Synced', detail: 'Pushes pick-list to ERP and emails confirmation', latency: '210ms' },
    ],
  },
  {
    id: 'finance-reconciliation-hub',
    title: 'Python Invoice Matching & Reconciliation Hub',
    client: 'Harborview Holdings',
    category: 'Workflow Automation',
    year: '2025',
    image: '/src/assets/images/portfolio_finance_reconciliation_1796946320981.jpg',
    imageAlt: 'Workspace monitor displaying automated invoice matching and financial workflow pipeline',
    metric: '22 hours/week saved for the finance operations team',
    summary:
      'Built a Python extraction and Apps Script reconciliation hub that matches supplier PDF invoices against purchase orders and bank settlement records automatically.',
    beforeState:
      'Accountants cross-checked hundreds of line items across PDFs, email threads, and spreadsheets every Friday.',
    afterState:
      '91% of invoices reconcile automatically upon arrival; mismatched items are highlighted side-by-side for one-click resolution.',
    architectureSteps: [
      'Inbox Invoice Capture',
      'Python Line-Item OCR & PO Match',
      'Discrepancy Exception Queue',
      'Accounting Ledger Sync',
    ],
    deliverables: [
      'Python PDF Extraction Service',
      '3-Way PO Matching Rules',
      'Finance Approval Dashboard',
    ],
    demoNodes: [
      { label: '01. Invoice Captured', detail: 'Reads vendor, tax ID, line totals & due date', latency: '390ms' },
      { label: '02. PO Cross-Checked', detail: 'Verifies unit prices against approved POs', latency: '150ms' },
      { label: '03. Ledger Queued', detail: 'Marks clean matches ready for scheduled payout', latency: '110ms' },
    ],
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    title: 'Discovery & Operational Audit',
    duration: 'Week 1',
    summary:
      'We map your existing tools, manual bottlenecks, and goals in a focused working session so we prioritize the highest-return workflows first.',
    clientInput: '45-minute walkthrough of current tasks & tools',
    deliverable: 'Clear scope summary, ROI priorities & fixed milestone plan',
  },
  {
    number: '02',
    title: 'System Architecture & Blueprint',
    duration: 'Week 1–2',
    summary:
      'Before writing production code, we design the interface wireframes, API/script flows, and error safeguards so edge cases are covered.',
    clientInput: 'Feedback on UI direction & operational rules',
    deliverable: 'Approved layout, integration diagram & data structure',
  },
  {
    number: '03',
    title: 'Iterative Build & Testing',
    duration: 'Week 2–5',
    summary:
      'We build your web application, Python/Apps Script workflows, or AI tools in weekly testable increments—giving your team early hands-on access.',
    clientInput: 'Weekly 15-minute staging review',
    deliverable: 'Production web app, tested automations & failure alerts',
  },
  {
    number: '04',
    title: 'Launch, Handover & Support',
    duration: 'Week 5–6+',
    summary:
      'We deploy cleanly, walk your team through concise playbooks, and provide responsive maintenance and IT assistance whenever you need it.',
    clientInput: 'Team onboarding session',
    deliverable: 'Live system, documentation & ongoing support access',
  },
];
