"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  FileText,
  TrendingUp,
  CheckSquare,
  DollarSign,
  Settings,
  LogOut,
  Bot,
  Package,
  ClipboardList,
  BarChart2,
  UserCog,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Activity,
  Euro,
  UsersRound,
} from "lucide-react";
import { useState } from "react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean; // only ADMIN, not MANAGER/Teamleiter
}

interface NavSection {
  label?: string;
  items: NavItem[];
  adminOnly?: boolean;
}

const sections: NavSection[] = [
  {
    items: [
      { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    ],
  },
  {
    label: "Vertrieb",
    items: [
      { href: "/kunden",    label: "Kunden",    icon: <Users className="h-4 w-4" /> },
      { href: "/vertraege", label: "Verträge",  icon: <FileText className="h-4 w-4" /> },
      { href: "/pipeline",  label: "Pipeline",  icon: <TrendingUp className="h-4 w-4" /> },
      { href: "/aufgaben",  label: "Aufgaben",  icon: <CheckSquare className="h-4 w-4" /> },
      { href: "/angebote",  label: "Angebote",  icon: <ClipboardList className="h-4 w-4" /> },
    ],
  },
  {
    label: "Finanzen",
    items: [
      { href: "/provisionen", label: "Provisionen", icon: <DollarSign className="h-4 w-4" /> },
    ],
  },
  {
    label: "Tools",
    items: [
      { href: "/ki-assistent", label: "KI-Assistent", icon: <Bot className="h-4 w-4" /> },
    ],
  },
  {
    label: "Administration",
    adminOnly: true,
    items: [
      { href: "/admin/vertriebler",  label: "Mitarbeiter",   icon: <UserCog className="h-4 w-4" /> },
      { href: "/admin/teams",        label: "Teams",         icon: <UsersRound className="h-4 w-4" /> },
      { href: "/admin/aufgaben",     label: "Aufgaben",      icon: <CheckSquare className="h-4 w-4" /> },
      { href: "/admin/aktivitaeten", label: "Aktivitäten",   icon: <Activity className="h-4 w-4" /> },
      { href: "/admin/provisionen",  label: "Provisionen",   icon: <Euro className="h-4 w-4" /> },
      { href: "/admin/produkte",     label: "Produkte",      icon: <Package className="h-4 w-4" />,  adminOnly: true },
      { href: "/admin/statistiken",  label: "Statistiken",   icon: <BarChart2 className="h-4 w-4" />, adminOnly: true },
      { href: "/einstellungen",      label: "Einstellungen", icon: <Settings className="h-4 w-4" />, adminOnly: true },
    ],
  },
];

const roleLabels: Record<string, { label: string; color: string }> = {
  ADMIN:   { label: "Admin",    color: "bg-red-100 text-red-700" },
  MANAGER: { label: "Teamleiter", color: "bg-purple-100 text-purple-700" },
  SALES:   { label: "Vertrieb", color: "bg-blue-100 text-blue-700" },
};

interface SidebarProps {
  userRole: string;
  userName: string;
  userEmail: string;
}

export function Sidebar({ userRole, userName, userEmail }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";
  const isSuperAdmin = userRole === "ADMIN";
  const [adminOpen, setAdminOpen] = useState(true);

  const role = roleLabels[userRole] ?? { label: userRole, color: "bg-gray-100 text-gray-600" };

  const initials = userName
    .split(" ")
    .map((n) => n.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-full w-64 flex-col border-r border-gray-200 bg-white dark:border-[#333] dark:bg-[#1a1a1a]">

      {/* ── Logo ── */}
      <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-4 dark:border-gray-800">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl overflow-hidden bg-white">
          <Image src="/favicon.ico" alt="Telekom" width={36} height={36} className="object-contain" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-gray-900 dark:text-white leading-tight">
            Telekom | RevenueDesk
          </p>
          <p className="text-[11px] text-gray-400 leading-tight">Sales Operations</p>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {sections.map((section, si) => {
          if (section.adminOnly && !isAdmin) return null;

          const isAdminSection = section.adminOnly;

          if (isAdminSection) {
            return (
              <div key={si}>
                <button
                  onClick={() => setAdminOpen((v) => !v)}
                  className="flex w-full items-center justify-between px-2 mb-1.5 group"
                >
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3 w-3 text-gray-400" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 group-hover:text-gray-600">
                      {section.label}
                    </span>
                  </div>
                  {adminOpen
                    ? <ChevronDown className="h-3 w-3 text-gray-400" />
                    : <ChevronRight className="h-3 w-3 text-gray-400" />
                  }
                </button>
                {adminOpen && (
                  <div className="space-y-0.5">
                    {section.items
                      .filter((item) => !item.adminOnly || isSuperAdmin)
                      .map((item) => (
                        <NavLink key={item.href} item={item} pathname={pathname} />
                      ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div key={si}>
              {section.label && (
                <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  {section.label}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink key={item.href} item={item} pathname={pathname} />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      {/* ── User section ── */}
      <div className="border-t border-gray-200 p-3 dark:border-gray-800 space-y-1">
        {/* User info */}
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-white text-sm font-bold">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white leading-tight">
              {userName}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded-full leading-none", role.color)}>
                {role.label}
              </span>
              <span className="text-[10px] text-gray-400 truncate">{userEmail}</span>
            </div>
          </div>
        </div>

        {/* Logout */}
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            Abmelden
          </button>
        </form>
      </div>
    </aside>
  );
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive =
    item.href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === item.href || pathname.startsWith(item.href + "/");

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all",
        isActive
          ? "bg-[var(--primary)] text-white shadow-sm"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
      )}
    >
      <span className={isActive ? "text-white" : "text-gray-400"}>
        {item.icon}
      </span>
      {item.label}
    </Link>
  );
}
