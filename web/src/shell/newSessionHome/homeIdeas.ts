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
  gradientOrigin: string;
  cards: HomeIdea[];
}[] = [
  {
    id: "engineering",
    title: "Engineering",
    gradientOrigin: "0% 100%",
    rows: "@min-[680px]:auto-rows-[minmax(176px,auto)]",
    cards: [
      {
        title: "Own a product roadmap",
        intent:
          "I want an agent team to take ongoing responsibility for turning a product roadmap into shipped features, coordinating priorities, implementation, and review across releases.",
        description: "Turn roadmap priorities into shipped features across releases.",
        icon: Code2,
        placement: "@min-[680px]:col-span-2 @min-[680px]:row-span-2",
        emphasized: true,
      },
      {
        title: "Maintain your engineering knowledge",
        intent:
          "I want an agent team to keep our engineering knowledge current as the codebase evolves, including architecture, system behavior, and documentation.",
        description: "Keep architecture, system knowledge, and documentation current.",
        icon: Search,
      },
      {
        title: "Run your on-call operation",
        intent:
          "I want an agent team to own our on-call operation: triage incoming tickets, investigate incidents, coordinate fixes, and reduce repeat failures.",
        description: "Triage incidents, coordinate fixes, and prevent repeat failures.",
        icon: Bug,
      },
      {
        title: "Run your code review team",
        intent:
          "I want an agent team to provide ongoing review coverage across our repositories, finding bugs and helping maintain consistent engineering standards.",
        description: "Review incoming changes and uphold engineering standards.",
        icon: GitPullRequest,
      },
      {
        title: "Make your codebase more reliable",
        intent:
          "I want an agent team to continually improve reliability across our codebase by finding fragile systems, strengthening meaningful tests, and addressing recurring failures.",
        description: "Find fragile systems and prevent recurring failures.",
        icon: TestTube2,
      },
    ],
    columns: "@min-[680px]:grid-cols-4",
  },
  {
    id: "research",
    title: "Research",
    gradientOrigin: "0% 0%",
    rows: "@min-[680px]:auto-rows-[minmax(164px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Build your opportunity pipeline",
        intent:
          "I want an agent team to maintain a pipeline of promising opportunities, continuously discovering and qualifying them and developing proposals we can act on.",
        description: "Discover, qualify, and develop promising opportunities.",
        icon: Target,
        placement: "@min-[680px]:row-span-2",
        emphasized: true,
      },
      {
        title: "Run competitive intelligence",
        intent:
          "I want an agent team to track competitors and market shifts over time and keep us informed about emerging threats and opportunities.",
        description: "Track competitors, market shifts, threats, and opportunities.",
        icon: BarChart3,
      },
      {
        title: "Manage your contract review pipeline",
        intent:
          "I want an agent team to manage our contract review pipeline by organizing incoming agreements, identifying risks, and coordinating questions and decisions with our legal team.",
        description: "Organize agreements, flag risks, and coordinate legal review.",
        icon: ShieldCheck,
      },
      {
        title: "Run your strategic research desk",
        intent:
          "I want an agent team to investigate our important strategic questions and keep evidence-backed recommendations current as new information emerges.",
        description: "Investigate strategic questions and keep recommendations current.",
        icon: FileText,
        placement: "@min-[680px]:col-span-2",
      },
    ],
  },
  {
    id: "design",
    title: "Design",
    gradientOrigin: "100% 0%",
    rows: "@min-[680px]:auto-rows-[minmax(154px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Own your critical user journeys",
        intent:
          "I want an agent team to take ongoing responsibility for improving our critical user journeys, identifying friction and coordinating changes from discovery through delivery.",
        description: "Find friction and improve your most important journeys.",
        icon: Palette,
        placement: "@min-[680px]:row-span-2",
      },
      {
        title: "Drive activation and adoption",
        intent:
          "I want an agent team to continually improve product activation and adoption by understanding where users lose momentum and helping them reach lasting value.",
        description: "Help users reach value and keep coming back.",
        icon: ClipboardList,
      },
      {
        title: "Keep your product accessible",
        intent:
          "I want an agent team to maintain accessibility across our product as it evolves, identifying barriers, coordinating fixes, and tracking progress.",
        description: "Find accessibility barriers and coordinate lasting fixes.",
        icon: Search,
      },
      {
        title: "Make complex workflows feel simple",
        intent:
          "I want an agent team to understand our most demanding workflows and continually improve how clearly and easily users can complete them.",
        description: "Make demanding workflows clearer and easier to complete.",
        icon: Target,
        placement: "@min-[680px]:col-span-2 @min-[680px]:row-span-2",
        emphasized: true,
      },
      {
        title: "Build and maintain your design system",
        intent:
          "I want an agent team to develop and maintain reusable design patterns and guidance that keep our product experiences coherent as teams ship.",
        description: "Keep reusable patterns and product experiences consistent.",
        icon: FileCheck2,
      },
    ],
  },
  {
    id: "daily-work",
    title: "Productivity",
    gradientOrigin: "100% 100%",
    rows: "@min-[680px]:auto-rows-[minmax(152px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Run your communications desk",
        intent:
          "I want an agent team to organize my incoming communications, prepare thoughtful responses, and keep track of important commitments over time.",
        description: "Organize messages, prepare replies, and track commitments.",
        icon: Mail,
      },
      {
        title: "Run your program office",
        intent:
          "I want an agent team to coordinate a portfolio of projects, keeping dependencies, milestones, responsibilities, and risks organized as the work progresses.",
        description: "Coordinate projects, milestones, dependencies, and risks.",
        icon: ClipboardList,
        placement: "@min-[680px]:col-start-1 @min-[680px]:row-start-1 @min-[680px]:row-span-3",
        emphasized: true,
      },
      {
        title: "Build your Chief of Staff team",
        intent:
          "I want an agent team to act as my Chief of Staff, continuously coordinating my priorities, calendar, communications, and follow-through across my responsibilities.",
        description: "Keep priorities, calendars, communications, and follow-through moving.",
        icon: BriefcaseBusiness,
        placement: "@min-[680px]:col-start-3 @min-[680px]:row-start-1 @min-[680px]:row-span-3",
      },
      {
        title: "Turn meetings into decisions",
        intent:
          "I want an agent team to support our recurring meetings by preparing context, capturing decisions, and following through on commitments between meetings.",
        description: "Prepare context, capture decisions, and drive follow-through.",
        icon: CalendarDays,
        placement: "@min-[680px]:col-start-2 @min-[680px]:row-start-2",
      },
      {
        title: "Keep your organization aligned",
        intent:
          "I want an agent team to keep our organization aligned with a current picture of progress, blockers, and decisions across teams and projects.",
        description: "Keep teams informed about progress, blockers, and decisions.",
        icon: FileText,
        placement: "@min-[680px]:col-start-2 @min-[680px]:row-start-3",
      },
    ],
  },
  {
    id: "operations",
    title: "Operations",
    gradientOrigin: "0% 100%",
    rows: "@min-[680px]:auto-rows-[minmax(164px,auto)]",
    columns: "@min-[680px]:grid-cols-3",
    cards: [
      {
        title: "Run your customer support operation",
        intent:
          "I want an agent team to take ongoing responsibility for our customer support queue, coordinating resolutions and surfacing recurring problems for lasting fixes.",
        description: "Resolve support requests and prevent recurring customer problems.",
        icon: MessageSquare,
        placement: "@min-[680px]:col-span-2",
        emphasized: true,
      },
      {
        title: "Build your recruiting operation",
        intent:
          "I want an agent team to run our recruiting coordination over time, maintaining candidate pipelines, preparing outreach, and keeping interviews and hiring teams organized.",
        description: "Build candidate pipelines and coordinate the hiring process.",
        icon: Users,
        placement: "@min-[680px]:row-span-2",
      },
      {
        title: "Run your release operation",
        intent:
          "I want an agent team to coordinate our release operation across successive launches, tracking scope, dependencies, readiness, and communication.",
        description: "Coordinate readiness and communication across every launch.",
        icon: PackageCheck,
      },
      {
        title: "Run your procurement operation",
        intent:
          "I want an agent team to support our procurement operation over time, coordinating sourcing, supplier comparisons, purchasing decisions, and supplier performance.",
        description: "Compare suppliers, coordinate purchasing, and track performance.",
        icon: ShoppingBag,
      },
    ],
  },
];
