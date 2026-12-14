import {
  BarChart3,
  BriefcaseBusiness,
  Bug,
  CalendarDays,
  ClipboardList,
  Code2,
  FileCheck2,
  FileText,
  GitPullRequest,
  Mail,
  MessageSquare,
  PackageCheck,
  Palette,
  Search,
  ShieldCheck,
  ShoppingBag,
  Target,
  TestTube2,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface HomeIdea {
  title: string;
  description: string;
  intent: string;
  icon: LucideIcon;
  placement?: string;
  emphasized?: boolean;
}

export const HOME_IDEA_SETUP_INSTRUCTIONS =
  "Help me define the goal, plan, team, working rules, and practical setup. Use the settings already selected, suggest sensible defaults, and ask one focused question at a time to fill in what’s missing. Get my approval on the project plan before the team starts work.";

export const HOME_IDEA_SECTIONS: {
  id: string;
  title: string;
  rows: string;
  columns: string;
  cards: HomeIdea[];
}[] = [
  {
    id: "engineering",
    title: "Engineering",
    rows: "@min-[680px]:auto-rows-[minmax(176px,auto)]",
    cards: [
      {
        title: "Build a feature",
        intent: "I want to turn a feature idea into working software.",
        description:
          "Turn an idea into working code, from the first plan to a feature ready to ship.",
        icon: Code2,
        placement: "@min-[680px]:col-span-2 @min-[680px]:row-span-2",
        emphasized: true,
      },
      {
        title: "Explore codebase",
        intent:
          "I want to understand this repository, its architecture, and how its main workflows fit together.",
        description: "Find your way around a repo and understand how the pieces fit together.",
        icon: Search,
      },
      {
        title: "Fix a bug",
        intent:
          "I need help investigating a bug, identifying its cause, and getting a verified fix.",
        description: "Find the root cause and work through a focused fix.",
        icon: Bug,
      },
      {
        title: "Review changes",
        intent:
          "I want a careful review of my code changes for bugs, risks, and unnecessary complexity.",
        description: "Catch bugs, spot risks, and simplify your latest changes.",
        icon: GitPullRequest,
      },
      {
        title: "Add test coverage",
        intent:
          "I want meaningful tests for important behavior and protection against regressions.",
        description: "Cover the important paths and keep regressions out.",
        icon: TestTube2,
      },
    ],
    columns: "@min-[680px]:grid-cols-4",
  },
  {
    id: "research",
    title: "Research",
    rows: "@min-[680px]:auto-rows-[minmax(164px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Research & pitch",
        intent:
          "I want to find promising opportunities and turn the research into a convincing pitch.",
        description: "Find the right opportunities and turn the research into a compelling pitch.",
        icon: Target,
        placement: "@min-[680px]:row-span-2",
        emphasized: true,
      },
      {
        title: "Compare competitors",
        intent:
          "I want to understand the competitive landscape, compare alternatives, and identify opportunities.",
        description: "Map capabilities, tradeoffs, and opportunities in your market.",
        icon: BarChart3,
      },
      {
        title: "Review a contract",
        intent:
          "I need help understanding a contract, identifying risky terms, and preparing questions for legal review.",
        description: "Spot risky terms and prepare the right questions before signing.",
        icon: ShieldCheck,
      },
      {
        title: "Turn research into a brief",
        intent:
          "I want to bring scattered research together into a clear brief with evidence and actionable recommendations.",
        description:
          "Bring scattered sources together into a clear recommendation your team can act on.",
        icon: FileText,
        placement: "@min-[680px]:col-span-2",
      },
    ],
  },
  {
    id: "design",
    title: "Design",
    rows: "@min-[680px]:auto-rows-[minmax(154px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Fix a confusing flow",
        intent:
          "I want to understand where people get stuck in a user flow and design a clearer way through it.",
        description:
          "Find where users get stuck and design clearer steps, decisions, and feedback.",
        icon: Palette,
        placement: "@min-[680px]:row-span-2",
      },
      {
        title: "Improve onboarding",
        intent:
          "I want to help new users reach their first useful outcome with less confusion and fewer steps.",
        description: "Help new users reach their first useful outcome with fewer steps.",
        icon: ClipboardList,
      },
      {
        title: "Audit accessibility",
        intent:
          "I want to identify accessibility barriers in an interface and prioritize practical improvements.",
        description: "Find contrast, navigation, and interaction issues that get in the way.",
        icon: Search,
      },
      {
        title: "Simplify a dense screen",
        intent:
          "I want to make a complex screen easier to understand and use, with clearer priorities and layout.",
        description:
          "Make a complex dashboard or settings page easier to scan and use with a clearer layout and hierarchy.",
        icon: Target,
        placement: "@min-[680px]:col-span-2 @min-[680px]:row-span-2",
        emphasized: true,
      },
      {
        title: "Design better empty states",
        intent:
          "I want to help users understand an empty screen and know what useful action to take next.",
        description:
          "Give users useful context and a clear next step when there is nothing to show.",
        icon: FileCheck2,
      },
    ],
  },
  {
    id: "daily-work",
    title: "Productivity",
    rows: "@min-[680px]:auto-rows-[minmax(152px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Tame your inbox",
        intent:
          "I want help organizing my inbox, identifying important messages, and preparing thoughtful replies.",
        description: "Surface what matters and draft thoughtful replies.",
        icon: Mail,
      },
      {
        title: "Plan a project",
        intent:
          "I want to turn a goal into a practical project with clear steps, responsibilities, and milestones.",
        description: "Break a goal into clear steps, milestones, and a practical path forward.",
        icon: ClipboardList,
        placement: "@min-[680px]:col-start-1 @min-[680px]:row-start-1 @min-[680px]:row-span-3",
        emphasized: true,
      },
      {
        title: "Meet your Chief of Staff",
        intent:
          "I want a team to help coordinate my inbox, calendar, priorities, and follow-ups so I can focus on what matters.",
        description:
          "Keep your inbox, calendar, and follow-ups moving while you focus on the bigger picture.",
        icon: BriefcaseBusiness,
        placement: "@min-[680px]:col-start-3 @min-[680px]:row-start-1 @min-[680px]:row-span-3",
      },
      {
        title: "Prepare for meetings",
        intent:
          "I want to arrive at meetings with the right context, a useful agenda, and clear questions to resolve.",
        description: "Bring the agenda, context, and open questions together.",
        icon: CalendarDays,
        placement: "@min-[680px]:col-start-2 @min-[680px]:row-start-2",
      },
      {
        title: "Write a project update",
        intent:
          "I want to turn project activity into a clear update covering progress, blockers, and next steps.",
        description: "Share progress, blockers, and what happens next.",
        icon: FileText,
        placement: "@min-[680px]:col-start-2 @min-[680px]:row-start-3",
      },
    ],
  },
  {
    id: "operations",
    title: "Operations",
    rows: "@min-[680px]:auto-rows-[minmax(164px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Keep customers moving",
        intent:
          "I want help triaging customer requests, preparing useful responses, and keeping follow-ups on track.",
        description:
          "Triage the support queue, draft useful answers, and make sure every follow-up lands.",
        icon: MessageSquare,
        placement: "@min-[680px]:col-span-2",
        emphasized: true,
      },
      {
        title: "Find your next hire",
        intent:
          "I want help finding suitable candidates, preparing outreach, and organizing the hiring process.",
        description:
          "Source promising candidates, prepare outreach, and keep the hiring process organized.",
        icon: Users,
        placement: "@min-[680px]:row-span-2",
      },
      {
        title: "Get ready to release",
        intent:
          "I want to prepare an upcoming release by checking outstanding work, dependencies, and readiness.",
        description: "Check open changes and put together a release checklist.",
        icon: PackageCheck,
      },
      {
        title: "Source the right products",
        intent:
          "I want to find suitable products and suppliers by comparing requirements, quotes, and availability.",
        description: "Compare suppliers, quotes, and inventory in one place.",
        icon: ShoppingBag,
      },
    ],
  },
  {
    id: "improvement",
    title: "Improvement",
    rows: "@min-[680px]:auto-rows-[minmax(164px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Refresh your content",
        intent:
          "I want to identify content that needs updating, improve its usefulness, and measure the results.",
        description: "Update older posts and track their impact on search.",
        icon: FileText,
      },
      {
        title: "Run a release review",
        intent:
          "I want an evidence-based assessment of release readiness using test results, open issues, and recent changes.",
        description:
          "Pull together test results, open issues, and recent changes so your team can ship with confidence.",
        icon: FileCheck2,
        placement: "@min-[680px]:col-span-2",
        emphasized: true,
      },
    ],
  },
];
