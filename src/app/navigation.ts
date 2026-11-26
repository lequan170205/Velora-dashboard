import {
  Activity,
  Bell,
  Film,
  Gauge,
  KeyRound,
  MessageSquare,
  Phone,
  ScrollText,
  Server,
  ShieldCheck,
  UserCog,
  Users,
  FlaskConical,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  title: string;
  icon: LucideIcon;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Demo tools",
    items: [
      { to: "/stress-test", label: "Stress test", title: "Stress test", icon: FlaskConical },
    ],
  },
  {
    label: "Infrastructure",
    items: [
      {
        to: "/server",
        label: "Servers",
        title: "Servers",
        icon: Server,
      },
    ],
  },
  {
    label: "Services",
    items: [
      {
        to: "/service",
        label: "Monitoring",
        title: "Monitoring service",
        icon: Activity,
      },
      {
        to: "/conversation",
        label: "Conversation",
        title: "Conversation service",
        icon: MessageSquare,
      },
      {
        to: "/call-service",
        label: "Call service",
        title: "Call service",
        icon: Phone,
      },
      {
        to: "/notification-service",
        label: "Notifications",
        title: "Notification service",
        icon: Bell,
      },
      {
        to: "/auth-service",
        label: "Auth",
        title: "Auth service",
        icon: KeyRound,
      },
      {
        to: "/user-service",
        label: "Users",
        title: "User service",
        icon: Users,
      },
      {
        to: "/reels",
        label: "Reels",
        title: "Reel pipeline",
        icon: Film,
      },
    ],
  },
  {
    label: "Observability",
    items: [
      { to: "/alerts", label: "Alerts", title: "Active alerts", icon: Bell },
      { to: "/logs", label: "Logs", title: "Service logs", icon: ScrollText },
    ],
  },
  {
    label: "Calls",
    items: [
      {
        to: "/calls",
        label: "Overview",
        title: "Calls",
        icon: Gauge,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        to: "/admin/users",
        label: "Users",
        title: "Users",
        icon: UserCog,
      },
      {
        to: "/admin/data-protection",
        label: "Data protection",
        title: "Data protection",
        icon: ShieldCheck,
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export const titleForPath = (pathname: string): string =>
  NAV_ITEMS.find((item) => item.to === pathname)?.title ?? "Velora Operations";
