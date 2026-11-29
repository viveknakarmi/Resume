/**
 * chapters.ts
 *
 * Single Source of Truth for Vivek Anand Nakarmi's Career Quest.
 * Contains deep career history, signature technical projects,
 * categorized skills, education, and world landmark definitions.
 */

export interface CareerRole {
  id: string;
  year: string;
  yearNumber: number;
  role: string;
  company: string;
  location: string;
  periodText: string;
  summary: string;
  keyMetric: string;
  responsibilities: string[];
  techStack: string[];
  color: string;
}

export interface ProjectDossier {
  id: string;
  title: string;
  tagline: string;
  category: 'AI & Automation' | 'Data Engineering & BI' | 'Financial & Payroll Systems';
  era: string;
  metric: string;
  problem: string;
  solution: string;
  technologies: string[];
  keyOutcomes: string[];
  color: string;
}

export interface WorldLandmark {
  id: string;
  title: string;
  type: 'career' | 'project' | 'skills' | 'education' | 'hobbies' | 'achievements';
  x: number;
  y: number;
  w: number;
  h: number;
  groundY: number;
  color: string;
  iconSymbol: string;
  tooltip: string;
  referenceId: string;
}

export const CANDIDATE = {
  name: 'Vivek Anand Nakarmi',
  title: 'Automated Solutions Specialist & Data Analytics Leader',
  location: 'Sydney, NSW, Australia',
  email: 'contact@example.com',
  linkedIn: 'https://www.linkedin.com/in/vivek-nakarmi',
  github: 'https://github.com/vivek-nakarmi',
  summary:
    'Versatile technology and financial systems specialist with 11+ years of progressive growth—transitioning from rigorous accounting and high-volume payroll operations into enterprise data architecture, automated reporting pipelines, and modern agentic AI applications. Adept at engineering internal micro-apps with autonomous agentic workflows, managing Google BigQuery data lakes, deploying 100+ executive Looker Studio dashboards, and ensuring zero-error financial month-end closes and high-value 3rd-party disbursements.',
  stats: [
    { label: 'Dashboards Deployed', value: '100+' },
    { label: 'Time Saved with Automation', value: '20%' },
    { label: 'Career Industry Experience', value: '11+ Yrs' },
    { label: 'Statutory Compliance Record', value: '100%' },
  ],
};

export const CAREER_ROLES: CareerRole[] = [
  {
    id: 'ch1-cerno',
    year: '2013',
    yearNumber: 2013,
    role: 'Financial Systems Intern',
    company: 'Cerno',
    location: 'St. Leonards, Sydney',
    periodText: 'Mar 2013 – Jun 2013',
    summary: 'Commenced career in financial accounting systems, ledger verification, and invoice matching.',
    keyMetric: 'General Ledger Reconciliations',
    responsibilities: [
      'Reconciled daily corporate bank statements against Microsoft Navision general ledger journals.',
      'Audited multi-line vendor invoices, matching purchase orders, delivery receipts, and tax allocations.',
      'Supported senior accounting personnel with financial data verification and quarterly document archiving.',
      'Assisted with administrative workflows, reporting discrepancy flags, and ledger adjustments.',
    ],
    techStack: ['Microsoft Navision', 'Bank Reconciliation', 'AP/AR Auditing', 'General Ledger'],
    color: '#10b981', // Emerald
  },
  {
    id: 'ch2-accountant',
    year: '2015',
    yearNumber: 2015,
    role: 'Assistant Accountant',
    company: 'Accounting Advisory Practice',
    location: 'Surry Hills, Sydney',
    periodText: 'Feb 2015 – Nov 2015',
    summary: 'Administered end-to-end accounts payable/receivable and lodged statutory Business Activity Statements under strict ATO deadlines.',
    keyMetric: 'On-Time ATO BAS Submissions',
    responsibilities: [
      'Managed full-cycle accounts payable and accounts receivable portfolios using MYOB accounting software.',
      'Reconciled complex bank accounts, verified merchant payouts, and audited monthly payroll summary sheets.',
      'Prepared Business Activity Statements (BAS) with GST reconciliations for quarterly ATO lodgements.',
      'Engineered structured cost center variance analysis and financial reporting models in Microsoft Excel.',
    ],
    techStack: ['MYOB Accounting', 'BAS Lodgements', 'Cost Center Modeling', 'Excel Formulas', 'ATO Compliance'],
    color: '#06b6d4', // Cyan
  },
  {
    id: 'ch3-rashays',
    year: '2015–18',
    yearNumber: 2016,
    role: 'Payroll Officer',
    company: 'RASHAYS Casual Dining',
    location: 'Sydney, Australia',
    periodText: 'Nov 2015 – Oct 2018 (3 yrs)',
    summary: 'Processed weekly end-to-end payroll for 100+ hospitality staff across dynamic venues, variable rosters, and multi-tier penalty rates.',
    keyMetric: '100+ Venue Workers Paid Weekly',
    responsibilities: [
      'Processed weekly payroll accurately for 100+ restaurant, bar, and kitchen employees across multiple venues.',
      'Maintained employee masterfiles, award classifications, penalty rates, and leave accruals.',
      'Ensured strict compliance with the Restaurant Industry Award, Fair Work Australia, and superannuation rules.',
      'Developed custom Excel analytical templates for venue managers to forecast labor costs against floor revenue.',
    ],
    techStack: ['High-Volume Payroll', 'Award Compliance', 'Roster Analytics', 'Advanced Excel Modeling', 'Labor Forecasting'],
    color: '#f59e0b', // Amber
  },
  {
    id: 'ch4-consortio',
    year: '2018–21',
    yearNumber: 2019,
    role: 'Corporate Payroll Officer',
    company: 'Consortio Group',
    location: 'Sydney, Australia',
    periodText: 'Oct 2018 – Mar 2021 (2 yrs 6 mos)',
    summary: 'Transitioned to enterprise corporate operations, managing multi-tier salary disbursements, compliance reporting, and overpayment recovery.',
    keyMetric: 'Zero Statutory Compliance Penalties',
    responsibilities: [
      'Managed accurate and timely salary disbursements across complex executive contracts and enterprise agreements.',
      'Engineered overpayment recovery frameworks, reconciling retroactive pay adjustments and tax offsets.',
      'Prepared audit-ready statutory reports meeting strict Australian regulatory deadlines (PAYG, Super, Workers Comp).',
      'Audited data integrity across enterprise payroll databases and general ledger financial interfaces.',
    ],
    techStack: ['Enterprise Payroll Systems', 'Statutory Compliance', 'Overpayment Recovery Modeling', 'Data Auditing'],
    color: '#3b82f6', // Royal Blue
  },
  {
    id: 'ch5-team-leader',
    year: '2021',
    yearNumber: 2021,
    role: 'Payroll Team Leader',
    company: 'Consortio Group',
    location: 'Sydney, Australia',
    periodText: 'Mar 2021 – Nov 2021 (9 mos)',
    summary: 'Promoted to lead the operational payroll squad, introducing standardized SOPs, QA checks, and team coaching.',
    keyMetric: 'Squad Leadership & SOP Engineering',
    responsibilities: [
      'Led, mentored, and coached a dedicated operational team of payroll specialists and data administrators.',
      'Architected standardized Standard Operating Procedures (SOPs), reducing processing turnaround and eliminating errors.',
      'Enforced rigorous QA data verification across payroll, superannuation clearing, and taxation gateways.',
      'Partnered directly with HR, executive leadership, and auditors to resolve high-tier executive pay queries.',
    ],
    techStack: ['Team Leadership & Mentoring', 'SOP Engineering', 'Process Optimization', 'Quality Assurance'],
    color: '#8b5cf6', // Violet
  },
  {
    id: 'ch6-manager',
    year: '2021–23',
    yearNumber: 2022,
    role: 'Payroll Manager',
    company: 'Consortio Group',
    location: 'Sydney, NSW, Australia',
    periodText: 'Nov 2021 – Jun 2023 (1 yr 8 mos)',
    summary: 'Promoted to department head. Revolutionized reporting workflows with automated SQL queries and custom VBA macro suites.',
    keyMetric: 'Saved 20% Processing Time with VBA/SQL',
    responsibilities: [
      'Oversaw comprehensive payroll operations, statutory audits, and enterprise governance across the entire group.',
      'Engineered automated VBA macro suites that eliminated repetitive manual tasks, saving 20% processing time.',
      'Authored automated SQL queries extracting labor trends, overtime metrics, and variance reports for executive leadership.',
      'Upskilled departmental staff on modern analytical tools, data governance, and automated reconciliation methods.',
    ],
    techStack: ['VBA Macro Automation', 'SQL Querying', 'Executive Reporting', 'Data Governance', 'Operations Management'],
    color: '#ec4899', // Pink
  },
  {
    id: 'ch7-data',
    year: '2023–24',
    yearNumber: 2023,
    role: 'Data Manager',
    company: 'Consortio Group',
    location: 'Sydney, NSW, Australia',
    periodText: 'Jul 2023 – 2024',
    summary: 'Led enterprise data architecture: maintaining Google BigQuery data lakes and publishing 100+ production Looker Studio dashboards.',
    keyMetric: '100+ Production BI Dashboards',
    responsibilities: [
      'Spearheaded organization-wide enterprise data strategy, governance, and business intelligence initiatives.',
      'Architected and published 100+ production Looker Studio dashboards delivering interactive real-time operational KPIs.',
      'Authored complex BigQuery SQL aggregation pipelines managing millions of transactional and historical records.',
      'Collaborated directly with C-suite and department heads to institutionalize data-informed strategic decision making.',
    ],
    techStack: ['Google BigQuery', 'Looker Studio', 'Data Warehousing', 'Data Modeling & ETL', 'Business Intelligence Architecture'],
    color: '#00f0ff', // Cyber Cyan
  },
  {
    id: 'ch8-now',
    year: 'Present',
    yearNumber: 2024,
    role: 'Automated Solutions & Micro-Apps Specialist',
    company: 'Consortio Group / Internal Innovation',
    location: 'Sydney, NSW, Australia',
    periodText: '2023 – Present',
    summary: 'Architecting internal applications using autonomous agentic workflows, managing all automated data solutions, and executing critical month-end & 3rd-party disbursements.',
    keyMetric: 'Agentic AI Micro-Apps & Month-End Closes',
    responsibilities: [
      'Developing and deploying internal applications powered by autonomous agentic AI workflows for business automation.',
      'Managing, maintaining, and scaling all automated enterprise data solutions and real-time operational reporting.',
      'Designing and building custom micro-app solutions specifically tailored to eliminate operational business bottlenecks.',
      'Executing mission-critical financial month-end closes and managing high-value 3rd-party payment disbursements.',
    ],
    techStack: ['Agentic AI Workflows', 'Micro-Apps Development', 'Automated Data Solutions', 'Month-End Financial Closes', '3rd-Party Payments', 'Python & TypeScript'],
    color: '#38f8d4', // Bright Teal
  },
];

export const SIGNATURE_PROJECTS: ProjectDossier[] = [
  {
    id: 'proj-agentic-apps',
    title: 'Agentic AI Enterprise Micro-Apps Ecosystem',
    tagline: 'Autonomous AI workflow generation for custom internal business operations',
    category: 'AI & Automation',
    era: '2024 – Present',
    metric: 'Autonomous Task Automation',
    problem:
      'Internal business units experienced repetitive bottlenecks across disparate systems that conventional SaaS tools could not address without months of bespoke engineering.',
    solution:
      'Architected an internal application platform powered by agentic AI workflows that orchestrate autonomous agents to generate specialized micro-applications, automate data ingestion, and resolve multi-step operational tasks.',
    technologies: ['Agentic AI Workflows', 'TypeScript', 'Python', 'Automated Micro-Apps', 'Prompt Engineering', 'API Integration'],
    keyOutcomes: [
      'Rapid turnaround of custom micro-apps tailored directly to business operational needs.',
      'Automated multi-department data reconciliation with autonomous error recovery.',
      'Seamless orchestration alongside mission-critical month-end financial routines.',
    ],
    color: '#38f8d4',
  },
  {
    id: 'proj-bigquery-looker',
    title: 'Enterprise BigQuery Data Lake & 100+ Looker Studio Dashboards',
    tagline: 'Scalable cloud analytics infrastructure aggregating millions of records',
    category: 'Data Engineering & BI',
    era: '2023 – 2024',
    metric: '100+ Dashboards & Millions of Rows',
    problem:
      'Executive leadership and department heads lacked real-time visibility into workforce metrics, labor cost variance, and multi-entity performance due to fragmented legacy databases.',
    solution:
      'Designed and deployed an enterprise data warehouse on Google BigQuery, writing complex SQL extraction pipelines and building over 100 live Looker Studio interactive dashboards.',
    technologies: ['Google BigQuery', 'Looker Studio', 'SQL Data Pipelines', 'Data Warehousing', 'Data Modeling', 'ETL'],
    keyOutcomes: [
      'Deployed 100+ production dashboards delivering instant KPI clarity to C-suite and managers.',
      'Aggregated millions of rows across operational entities into a single source of truth.',
      'Eliminated days of manual report preparation every reporting cycle.',
    ],
    color: '#00f0ff',
  },
  {
    id: 'proj-vba-sql-automation',
    title: 'VBA & SQL Automated Reconciliation Engine',
    tagline: 'Eliminating manual spreadsheets across enterprise payroll operations',
    category: 'Financial & Payroll Systems',
    era: '2021 – 2023',
    metric: '20% Processing Time Saved',
    problem:
      'Manual payroll variance checks, cross-system audits, and ledger reconciliations required hundreds of hours every month, creating risk of human error during tight submission windows.',
    solution:
      'Engineered automated VBA macro suites integrated with direct SQL database queries that automatically validated pay files, matched GL journals, and highlighted discrepancies instantly.',
    technologies: ['Microsoft Excel VBA', 'SQL Querying', 'Database Interfaces', 'Algorithm Design', 'Payroll Auditing'],
    keyOutcomes: [
      'Reduced total departmental processing time by 20% consistently across all pay cycles.',
      'Eliminated retroactive adjustment errors and ensured 100% data audit compliance.',
      'Upskilled operational team members on running automated validation routines.',
    ],
    color: '#ec4899',
  },
  {
    id: 'proj-monthend-payments',
    title: 'Month-End Financial Closes & 3rd-Party Disbursement Pipeline',
    tagline: 'High-value financial integrity, clearing houses, and statutory accounting',
    category: 'Financial & Payroll Systems',
    era: 'Present & Ongoing',
    metric: 'Flawless Multi-Million Dollar Disbursements',
    problem:
      'Executing month-end reconciliations and distributing high-value 3rd-party payments across banking gateways requires absolute accuracy, strict statutory compliance, and zero variance.',
    solution:
      'Engineered an audit-proof month-end close workflow incorporating automated reconciliation scripts, multi-level verification checkpoints, and seamless 3rd-party disbursement processing.',
    technologies: ['Month-End Closes', '3rd-Party Payment Systems', 'Banking Gateway Clearing', 'Statutory Lodgements', 'Variance Auditing'],
    keyOutcomes: [
      'Maintained 100% on-time, error-free record for all statutory and 3rd-party disbursements.',
      'Automated bank statement reconciliation against general ledger clearing accounts.',
      'Seamless integration between operational data pipelines and executive accounting interfaces.',
    ],
    color: '#10b981',
  },
  {
    id: 'proj-rashays-award-engine',
    title: 'High-Volume Hospitality Award & Roster Calculation Engine',
    tagline: 'Automating complex modern awards and penalty rate calculations for 100+ venue staff',
    category: 'Financial & Payroll Systems',
    era: '2015 – 2018',
    metric: '100+ Staff Paid Weekly Across Venues',
    problem:
      'Hospitality operations involve split shifts, weekend penalty multipliers, overtime thresholds, and variable allowances governed by strict Fair Work Australia awards.',
    solution:
      'Built custom algorithmic spreadsheet engines in Excel to accurately calculate penalty tiers, audit roster hours against POS timeclocks, and forecast labor costs in real time.',
    technologies: ['Award Compliance Modeling', 'Fair Work Regulations', 'Advanced Excel Formulas', 'Roster Analytics'],
    keyOutcomes: [
      'Zero penalty disputes or compliance infringements across multi-year high-volume tenure.',
      'Enabled venue managers to optimize floor rosters against live revenue metrics.',
    ],
    color: '#f59e0b',
  },
  {
    id: 'proj-overpayment-recovery',
    title: 'Enterprise Overpayment Recovery & Predictive Modeling Framework',
    tagline: 'Mathematical recovery modeling for complex retroactive adjustments',
    category: 'Financial & Payroll Systems',
    era: '2018 – 2021',
    metric: '100% Audit Track Record',
    problem:
      'Retroactive contractual adjustments and unexpected employment variations in enterprise agreements frequently created complex recovery calculations with tax offset implications.',
    solution:
      'Designed structured mathematical recovery schedules and predictive models that balanced tax deductions, superannuation implications, and legal compliance.',
    technologies: ['Overpayment Modeling', 'Retroactive Reconciliation', 'Statutory Tax Offsets', 'Data Auditing'],
    keyOutcomes: [
      'Recovered outstanding overpayments with full employee agreement and transparency.',
      'Delivered clean external audits with zero compliance penalties across corporate tenure.',
    ],
    color: '#3b82f6',
  },
];

export const SKILL_CATEGORIES = [
  {
    name: 'Automation & AI',
    skills: [
      'Agentic AI Workflows',
      'Micro-App Development',
      'Python Automation Scripting',
      'VBA Macro Programming',
      'Workflow Process Optimization',
      'API & System Integrations',
    ],
  },
  {
    name: 'Data Engineering & BI',
    skills: [
      'Google BigQuery',
      'Looker Studio BI',
      'SQL Query Engineering',
      'Data Modeling & Architecture',
      'ETL Data Pipelines',
      'Workforce & Labor Analytics',
      'Executive KPI Dashboards',
    ],
  },
  {
    name: 'Financial & Payroll Systems',
    skills: [
      'Month-End Financial Closes',
      '3rd-Party Payment Disbursements',
      'General Ledger Reconciliation',
      'Enterprise Payroll Platforms',
      'MYOB Accounting Software',
      'Microsoft Navision',
      'Fair Work Award Compliance',
      'BAS & Statutory Tax Lodgements',
      'Overpayment Recovery Modeling',
    ],
  },
  {
    name: 'Leadership & Governance',
    skills: [
      'Team Leadership & Mentoring',
      'Standard Operating Procedures (SOPs)',
      'Enterprise Data Governance',
      'Cross-Functional Stakeholder Alignment',
      'Executive Board Reporting',
      'Statutory Audit Management',
    ],
  },
];

export const EDUCATION_ITEMS = [
  {
    title: 'Diploma in Accounting',
    institution: 'Sydney TAFE',
    year: '2013',
    details: 'Rigorous training in financial accounting principles, taxation, general ledgers, and Australian regulatory compliance.',
  },
  {
    title: 'Business Analytics Short Course',
    institution: 'University of New South Wales (UNSW)',
    year: '2020',
    details: 'Quantitative analysis, predictive data modeling, statistical methodologies, and data-driven corporate decision making.',
  },
  {
    title: 'Certified Data Analyst Credential',
    institution: 'Industry Accredited Credential',
    year: '2023',
    details: 'Specialization in modern cloud data warehousing, SQL pipelines, and enterprise Looker Studio dashboard architectures.',
  },
  {
    title: 'Advanced Microsoft Excel & VBA Programming',
    institution: 'Professional Credential',
    year: '2019',
    details: 'Advanced automated macros, algorithmic reconciliations, and reporting pipeline optimization.',
  },
];

export const HOBBIES_LIST = [
  {
    title: 'Personal Coding & Agentic Projects',
    description: 'Exploring autonomous AI agent frameworks, TypeScript interactive web apps, and Python automation utilities.',
    icon: '💻',
  },
  {
    title: 'Sydney National Parks & Bushwalking',
    description: 'Hiking the scenic trails of the Blue Mountains, Royal National Park, and Ku-ring-gai Chase.',
    icon: '🥾',
  },
  {
    title: 'Landscape & Cityscape Photography',
    description: 'Capturing urban architecture, Sydney harbour twilight reflections, and natural coastal vistas.',
    icon: '📸',
  },
  {
    title: 'Strategic Board Games & Chess',
    description: 'Enjoying deep strategy board games (Catan, Terraforming Mars) and tactical chess with friends.',
    icon: '♟️',
  },
];

// Interactive World Landmarks (3500px wide game world)
export const WORLD_LANDMARKS: WorldLandmark[] = [
  // Era 1
  {
    id: 'mark-cerno',
    title: '2013: Cerno Consulting',
    type: 'career',
    x: 200,
    y: 160,
    w: 120,
    h: 160,
    groundY: 440,
    color: '#10b981',
    iconSymbol: '🏛️',
    tooltip: '2013: Cerno Intern',
    referenceId: 'ch1-cerno',
  },
  // Era 2
  {
    id: 'mark-accountant',
    title: '2015: Surry Hills Advisory',
    type: 'career',
    x: 440,
    y: 150,
    w: 130,
    h: 170,
    groundY: 440,
    color: '#06b6d4',
    iconSymbol: '💼',
    tooltip: '2015: Assistant Accountant',
    referenceId: 'ch2-accountant',
  },
  // Era 3
  {
    id: 'mark-rashays',
    title: '2015-18: RASHAYS Dining',
    type: 'career',
    x: 700,
    y: 160,
    w: 140,
    h: 160,
    groundY: 440,
    color: '#f59e0b',
    iconSymbol: '🍽️',
    tooltip: '2015-18: RASHAYS Payroll',
    referenceId: 'ch3-rashays',
  },
  // Era 4
  {
    id: 'mark-consortio',
    title: '2018-21: Consortio Headquarters',
    type: 'career',
    x: 980,
    y: 130,
    w: 150,
    h: 190,
    groundY: 440,
    color: '#3b82f6',
    iconSymbol: '🏢',
    tooltip: '2018-21: Consortio Payroll Officer',
    referenceId: 'ch4-consortio',
  },
  // Era 5
  {
    id: 'mark-team-leader',
    title: '2021: Team Operations Hub',
    type: 'career',
    x: 1260,
    y: 140,
    w: 140,
    h: 180,
    groundY: 440,
    color: '#8b5cf6',
    iconSymbol: '👥',
    tooltip: '2021: Payroll Team Leader',
    referenceId: 'ch5-team-leader',
  },
  // Era 6
  {
    id: 'mark-manager',
    title: '2021-23: Automation Tower',
    type: 'career',
    x: 1540,
    y: 120,
    w: 150,
    h: 200,
    groundY: 440,
    color: '#ec4899',
    iconSymbol: '⚙️',
    tooltip: '2021-23: Payroll Manager',
    referenceId: 'ch6-manager',
  },
  // Era 7
  {
    id: 'mark-data',
    title: '2023-24: Data Cloud Spire',
    type: 'career',
    x: 1820,
    y: 110,
    w: 160,
    h: 210,
    groundY: 440,
    color: '#00f0ff',
    iconSymbol: '📊',
    tooltip: '2023-24: Data Manager',
    referenceId: 'ch7-data',
  },
  // Era 8
  {
    id: 'mark-now',
    title: 'Present: Agentic AI Lab',
    type: 'career',
    x: 2120,
    y: 100,
    w: 170,
    h: 220,
    groundY: 440,
    color: '#38f8d4',
    iconSymbol: '🤖',
    tooltip: 'Present: Agentic AI & Micro-Apps',
    referenceId: 'ch8-now',
  },
  // Projects Hub
  {
    id: 'mark-projects',
    title: 'Signature Projects Pavilion',
    type: 'project',
    x: 2420,
    y: 120,
    w: 160,
    h: 200,
    groundY: 440,
    color: '#38bdf8',
    iconSymbol: '🚀',
    tooltip: 'Signature Projects Dossiers',
    referenceId: 'all-projects',
  },
  // Education Campus
  {
    id: 'mark-education',
    title: 'Education & Certs Campus',
    type: 'education',
    x: 2700,
    y: 130,
    w: 140,
    h: 190,
    groundY: 440,
    color: '#fbbf24',
    iconSymbol: '🎓',
    tooltip: 'TAFE 2013 & UNSW 2020',
    referenceId: 'education',
  },
  // Skills Arcade
  {
    id: 'mark-skills',
    title: 'Skills & Competencies Arcade',
    type: 'skills',
    x: 2960,
    y: 140,
    w: 130,
    h: 180,
    groundY: 440,
    color: '#a855f7',
    iconSymbol: '🕹️',
    tooltip: 'Technical Skills Matrix',
    referenceId: 'skills',
  },
  // Hobbies Park
  {
    id: 'mark-hobbies',
    title: 'Hobbies & Recreation Park',
    type: 'hobbies',
    x: 3200,
    y: 160,
    w: 130,
    h: 160,
    groundY: 440,
    color: '#4ade80',
    iconSymbol: '🌲',
    tooltip: 'Hobbies & Interests',
    referenceId: 'hobbies',
  },
];
