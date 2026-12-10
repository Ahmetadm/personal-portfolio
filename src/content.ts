// All copy lives here so the site can be edited without touching components.
// Source: Ahmet Adem CV.

export const site = {
  name: 'Ahmet Adm',
  role: 'Software Engineer & *Problem* Solver',
  intro:
    'I solve problems with software — web platforms, mobile apps, AI tools and automations: whatever the problem actually needs.',
  year: new Date().getFullYear(),
  portrait: '/me.webp' as string | undefined,
  // A looping clip shown in place of the portrait (portraitVideo.poster doubles as the still)
  portraitVideo: { mp4: '/me-loop.mp4', webm: '/me-loop.webm', poster: '/me-loop.webp' } as
    | { mp4: string; webm?: string; poster: string }
    | undefined,
  // Test: play the portrait clip big and faint behind the hero. Set to false to switch off.
  heroVideo: true,
  contact: {
    email: 'ahmet.a.adem@gmail.com',
    linkedin: 'https://www.linkedin.com/in/ahmetadem',
  },
};

export const stack = ['Next.js / React', 'TypeScript', 'NestJS', 'Node.js', 'GraphQL', 'n8n Automation'];

export const approach = [
  { step: 'Trigger', title: 'A real problem', body: 'Every project starts with something that’s slow, manual or broken — not with a stack.' },
  { step: 'Understand', title: 'Map the system', body: 'People, data and tools: where things actually break and what a fix is worth.' },
  { step: 'Design', title: 'Architecture first', body: 'Choose the simplest shape that will still hold when the product grows.' },
  { step: 'Build', title: 'Web, mobile, backend', body: 'React and Next.js, NestJS and GraphQL, native iOS — whatever the problem needs.' },
  { step: 'Automate', title: 'Connect the tools', body: 'n8n workflows and integrations that move data between platforms on their own.' },
  { step: 'Ship', title: 'Measure & iterate', body: 'Release, watch how it’s used, and keep improving it with real feedback.' },
];

export type ShapeName =
  | 'hero'
  | 'identity'
  | 'aduvi'
  | 'lunex'
  | 'automation'
  | 'heroic'
  | 'pounce'
  | 'pabau'
  | 'experience'
  | 'lab'
  | 'contact'
  | 'helix'
  | 'galaxy'
  | 'cube'
  | 'wave';

export interface Project {
  id: string;
  shape: ShapeName;
  index: string;
  title: string;
  subtitle?: string;
  kicker: string;
  summary: string;
  listLabel: string;
  points: string[];
  tags: string[];
  note?: string;
  align: 'left' | 'right';
  kind: 'web' | 'mobile' | 'automation';
  /** e.g. '/projects/aduvi.jpg' — put the file in public/projects/ */
  image?: string;
  /** show the image as-is, without a device frame (for images that already contain mockups) */
  bare?: boolean;
  links?: { label: string; href: string }[];
  stats?: { value: string; label: string }[];
  flow?: string[];
}

export const projects: Project[] = [
  {
    id: 'aduvi',
    shape: 'aduvi',
    kind: 'web',
    index: '01',
    title: 'Aduvi',
    kicker: 'Business management platform',
    summary:
      'An all-in-one business management platform for leads, bookings, events, forms, automations and client communication — with AI built in.',
    listLabel: 'My contribution',
    points: [
      'Frontend development from the early stages, in React and TypeScript',
      'Form builder: the custom forms businesses design themselves',
      'Automation builder: businesses set up their own workflows',
      'AI integration: Aduvi’s clients can create automations, forms and proposals with AI',
      'Proposals: a drag-and-drop builder for multi-page documents, made with @dnd-kit and Tiptap — sortable rows and columns, rich-text and media, resizable and rotatable columns',
      'Real-time global styling for fonts and theme colours',
      'Stripe, Google Calendar and Google Maps integrations',
    ],
    tags: ['React', 'TypeScript', 'AI', '@dnd-kit', 'Tiptap', 'Stripe'],
    image: '/projects/aduvi.webp',
    links: [{ label: 'aduvi.com', href: 'https://aduvi.com/' }],
    note: 'Software Engineer at Technoperia · September 2023 — present',
    align: 'right',
  },
  {
    id: 'lunex',
    shape: 'lunex',
    kind: 'web',
    index: '02',
    title: 'LUNEX',
    subtitle: 'University Website Rebuild',
    kicker: 'Headless CMS website',
    summary:
      'A Next.js 16 and Storyblok rebuild of the website for a university in Luxembourg, connected to Classe and HubSpot through n8n.',
    listLabel: 'What I built',
    points: [
      'A design system of 30+ Storyblok section components',
      'Multilingual content in English, German and French with next-intl',
      'n8n automations that integrate Classe and HubSpot with the website',
      'Tailwind v4 design tokens and Storybook documentation',
      'Live-preview bridge and Figma-to-Storyblok authoring scripts',
      'Forms with React Hook Form and Zod',
    ],
    tags: ['Next.js 16', 'React 19', 'Storyblok', 'n8n', 'HubSpot'],
    image: '/projects/lunex.webp',
    links: [{ label: 'lunex.lu', href: 'https://lunex.lu/' }],
    flow: ['Website', 'n8n', 'Classe', 'HubSpot'],
    align: 'left',
  },
  {
    id: 'pabau',
    shape: 'pabau',
    kind: 'web',
    index: '03',
    title: 'Pabau',
    subtitle: 'Clinic Software',
    kicker: 'Clinic management platform',
    summary:
      'Business-critical software for clinics, where I implemented complete modules end to end — from NestJS services to React interfaces.',
    listLabel: 'What I built',
    points: [
      'Analytics modules and reporting systems',
      'Subscription-based features',
      'Modular, testable NestJS services with GraphQL and PostgreSQL',
      'Led and mentored a team of internship developers',
    ],
    tags: ['React', 'NestJS', 'GraphQL', 'PostgreSQL'],
    image: '/projects/pabau.webp',
    bare: true,
    links: [{ label: 'pabau.com', href: 'https://pabau.com/' }],
    note: 'Fullstack React Developer · 2019 — 2023',
    align: 'right',
  },
  {
    id: 'turbofolio',
    shape: 'cube',
    kind: 'web',
    index: '04',
    title: 'Turbofolio',
    subtitle: 'Portfolio Builder',
    kicker: 'My own product · SaaS',
    summary:
      'A no-code portfolio builder for developers and designers who want a fast, SEO-friendly portfolio without building one from scratch.',
    listLabel: 'What I built',
    points: [
      'A dashboard to add projects, skills and personal details',
      'Modern themes to customise how each portfolio looks',
      'SEO-optimised public pages, plus messages from visitors straight to the owner',
      'Paid plans with PayPal integration',
    ],
    tags: ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL', 'Tailwind'],
    image: '/projects/turbofolio.webp',
    links: [
      { label: 'turbofolio.dev', href: 'https://www.turbofolio.dev' },
      { label: 'Example portfolio', href: 'https://turbofolio.dev/ahmetadm' },
    ],
    align: 'left',
  },
  {
    id: 'heroic',
    shape: 'heroic',
    kind: 'mobile',
    index: '05',
    title: 'Heroic',
    subtitle: 'Progressive Overload',
    kicker: 'iOS app · Health & Fitness',
    summary:
      'An adaptive strength-training coach for iPhone that does the workout maths for you — and plans your meals.',
    listLabel: 'Features',
    points: [
      'Next week’s working weights calculated from this week’s logged reps',
      'Warm-up sets rounded to plate increments, automatic deloads when a lift stalls',
      'Estimated one-rep max, plus bodyweight and strength charts',
      'Personalized four-meal-a-day plan built from 24 recipes',
      'iCloud sync, offline use and Apple Health integration',
    ],
    tags: ['iOS', 'iCloud', 'Apple Health'],
    image: '/projects/heroic.webp',
    note: 'Structured, rule-based programming — not AI-generated.',
    links: [{ label: 'App Store', href: 'https://apps.apple.com/sa/app/heroic-progressive-overload/id6773124856' }],
    align: 'right',
  },
  {
    id: 'pounce',
    shape: 'pounce',
    kind: 'mobile',
    index: '06',
    title: 'Pounce',
    subtitle: 'Bounce Up',
    kicker: 'iOS game · Casual',
    summary:
      'A one-thumb slingshot climber: drag back, release, and launch a ball up an endless vertical shaft.',
    listLabel: 'Gameplay',
    points: [
      'Perfect landings raise a score multiplier up to x8',
      'Hazards that ramp up with height: crumbling pads, springboards, ice, see-saws',
      'Global leaderboard with country flags and weekly seasons',
      'Cloud save, 50+ ball skins and 5 themes',
    ],
    tags: ['iOS', 'macOS', 'visionOS', 'Game'],
    image: '/projects/pounce.webp',
    stats: [
      { value: '5K+', label: 'Downloads' },
      { value: '4.6★', label: 'App Store rating' },
    ],
    links: [{ label: 'App Store', href: 'https://apps.apple.com/tr/app/pounce-bounce-up/id6780636217' }],
    align: 'left',
  },
  {
    id: 'slips',
    shape: 'helix',
    kind: 'web',
    index: '07',
    title: 'Bank Slips',
    subtitle: 'AI Data Entry',
    kicker: 'AI document processing · Banking',
    summary:
      'A product for a bank that reads handwritten payment slips with AI, instead of operators deciphering the handwriting and typing every field into the bank’s software by hand.',
    listLabel: 'My role',
    points: [
      'Product manager: owned the product from the problem to delivery',
      'Worked closely with the client and the team to define what the bank needed — and made sure we delivered it',
      'Built with React on the frontend, a Python backend, Gemini on Google Vertex AI and Docker',
      'The result: operators review exceptions instead of retyping every slip',
    ],
    tags: ['React', 'Python', 'Vertex AI', 'Gemini', 'Docker'],
    flow: ['Scanned slip', 'Gemini · Vertex AI', 'Validation', 'Bank software'],
    note: 'Product Manager · client under NDA, the bank isn’t named',
    align: 'right',
  },
  {
    id: 'holzer',
    shape: 'automation',
    kind: 'web',
    index: '08',
    title: 'Holzer',
    subtitle: 'Druck und Medien',
    kicker: 'Internal client system · In progress',
    summary:
      'Rebuilding the internal system that Holzer Druck und Medien — a print and media house in Weiler im Allgäu, Germany — uses to work with its clients.',
    listLabel: 'What I’m building',
    points: [
      'A new platform replacing their existing internal client system',
      'NestJS and TypeORM on the backend, React on the frontend',
      'Containerised with Docker',
    ],
    tags: ['NestJS', 'TypeORM', 'React', 'Docker'],
    flow: ['React', 'NestJS API', 'TypeORM', 'Database'],
    note: 'Current project',
    align: 'left',
  },
];

export interface Role {
  index: string;
  period: string;
  company: string;
  role: string;
  body: string;
  tags: string[];
}

export const experience: Role[] = [
  {
    index: '01',
    period: '2023 — Present',
    company: 'Technoperia',
    role: 'Software Engineer',
    body:
      'Working on Aduvi, a business management platform: building a scalable, efficient frontend with a focus on performance and architecture. Built its form builder, automation builder and Proposals drag-and-drop document builder, and integrated AI so clients can create automations, forms and proposals with it.',
    tags: ['React', 'TypeScript', 'AI', '@dnd-kit', 'Tiptap'],
  },
  {
    index: '02',
    period: 'Lecturer',
    company: 'Brainster',
    role: 'Instructor & Mentor, Front-End',
    body:
      'Teaching HTML, CSS, JavaScript, React, Next.js and TypeScript through hands-on lessons and workshops, and mentoring teams at hackathons.',
    tags: ['React', 'Next.js', 'Teaching'],
  },
  {
    index: '03',
    period: '2022 — 2023',
    company: 'Steets',
    role: 'Frontend Developer',
    body:
      'Built user-friendly, scalable interfaces with Statamic CMS, Antlers, Storybook and Laravel.',
    tags: ['Statamic', 'Storybook', 'Laravel'],
  },
  {
    index: '04',
    period: '2019 — 2023',
    company: 'Pabau',
    role: 'Fullstack React Developer',
    body:
      'At Pabau Clinic Software, owned modules end-to-end with NestJS services and React interfaces: analytics, reporting and subscription features on GraphQL and PostgreSQL. Led and mentored the internship team.',
    tags: ['NestJS', 'GraphQL', 'PostgreSQL', 'Mentoring'],
  },
];

export const credentials = [
  {
    label: 'Education',
    items: [
      'MS, Computer Software Engineering — Faculty of Computer Science and Engineering, Skopje (ongoing)',
      'Bachelor of Computer Science — International Balkan University, Skopje',
    ],
  },
  {
    label: 'Certifications',
    items: ['Graph Developer — Associate', 'Foundational C# with Microsoft'],
  },
  {
    label: 'Languages',
    items: ['Turkish (mother tongue)', 'English', 'Macedonian', 'Albanian'],
  },
];

export const navItems = [
  { label: 'Identity', target: 'identity', index: '01' },
  { label: 'Work', target: 'work', index: '02' },
  { label: 'Experience', target: 'experience', index: '03' },
  { label: 'Playground', target: 'lab', index: '04' },
  { label: 'Contact', target: 'contact', index: '05' },
];
