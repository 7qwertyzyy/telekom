"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Search, Phone, CheckCircle2, AlertTriangle, Clock, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface HeaderProps {
  title: string;
  overdueTasks?: number;
}

interface CustomerResult {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  status: string;
  customerType: string;
  internalNumber: string | null;
}

interface TaskNotification {
  id: string;
  title: string;
  taskType: string;
  status: string;
  priority: string;
  dueDate: string | null;
  customer: { id: string; firstName: string; lastName: string; phone: string | null } | null;
}

const statusColors: Record<string, string> = {
  AKTIV: "bg-green-100 text-green-700",
  POTENZIELL: "bg-blue-100 text-blue-700",
  INAKTIV: "bg-gray-100 text-gray-600",
  VERLOREN: "bg-red-100 text-red-600",
  GESPERRT: "bg-orange-100 text-orange-700",
};

const taskTypeIcon: Record<string, string> = {
  ANRUF: "📞",
  WHATSAPP: "💬",
  EMAIL: "✉️",
  NACHFASSEN: "🔁",
  ANGEBOT_SENDEN: "📄",
  VERTRAG_PRUEFEN: "📋",
  PROVISION_PRUEFEN: "💶",
  DOKUMENT_NACHREICHEN: "📎",
  SONSTIGES: "📌",
};

export function Header({ title, overdueTasks = 0 }: HeaderProps) {
  const router = useRouter();
  const today = new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date());

  // ── Suche ──────────────────────────────────────────────────────
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (!query.trim()) { setResults([]); setSearchOpen(false); return; }

    searchTimer.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/kunden?search=${encodeURIComponent(query)}&limit=6`);
        const data = await res.json();
        setResults(data.customers || []);
        setSearchOpen(true);
      } finally {
        setSearchLoading(false);
      }
    }, 300);
  }, [query]);

  // ── Benachrichtigungen ─────────────────────────────────────────
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<TaskNotification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [badgeCount, setBadgeCount] = useState(overdueTasks);
  const bellRef = useRef<HTMLDivElement>(null);

  async function loadNotifications() {
    setNotifLoading(true);
    try {
      const [overdueRes, todayRes] = await Promise.all([
        fetch("/api/aufgaben?overdue=true"),
        fetch("/api/aufgaben?today=true"),
      ]);
      const overdueData: TaskNotification[] = await overdueRes.json();
      const todayData: TaskNotification[] = await todayRes.json();

      // Merge: overdue first, then today (deduplicated)
      const overdueIds = new Set(overdueData.map((t) => t.id));
      const merged = [
        ...overdueData,
        ...todayData.filter((t) => !overdueIds.has(t.id)),
      ].slice(0, 20);
      setNotifications(merged);
      setBadgeCount(overdueData.length);
    } finally {
      setNotifLoading(false);
    }
  }

  function toggleBell() {
    if (!bellOpen) loadNotifications();
    setBellOpen((v) => !v);
  }

  async function completeTask(taskId: string) {
    const res = await fetch(`/api/aufgaben/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ERLEDIGT" }),
    });
    if (res.ok) {
      setNotifications((prev) => prev.filter((t) => t.id !== taskId));
      setBadgeCount((prev) => Math.max(0, prev - 1));
    }
  }

  // ── Click outside schließt Dropdowns ──────────────────────────
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ── Escape schließt alles ──────────────────────────────────────
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setSearchOpen(false); setBellOpen(false); }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <header className="fixed top-0 left-64 right-0 z-30 border-b border-gray-200 bg-white/90 px-6 py-3 backdrop-blur dark:border-[#333] dark:bg-[#1a1a1ae6]">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold text-gray-900 dark:text-gray-100">{title}</h1>
          <p className="text-xs text-gray-500 capitalize dark:text-gray-400">{today}</p>
        </div>

        <div className="flex items-center gap-3">

          {/* ── Suche ── */}
          <div ref={searchRef} className="relative hidden w-72 lg:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => results.length > 0 && setSearchOpen(true)}
              placeholder="Kunde suchen (Name, Tel, E-Mail)..."
              className="h-9 bg-gray-50 pl-9 pr-8 text-sm"
            />
            {query && (
              <button
                onClick={() => { setQuery(""); setResults([]); setSearchOpen(false); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Dropdown */}
            {searchOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-gray-200 bg-white shadow-lg z-50 overflow-hidden">
                {searchLoading ? (
                  <div className="px-4 py-3 text-sm text-gray-400 text-center">Suche...</div>
                ) : results.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-400 text-center">Keine Ergebnisse für „{query}"</div>
                ) : (
                  <>
                    <div className="px-3 py-1.5 border-b border-gray-100 bg-gray-50">
                      <span className="text-xs text-gray-400 font-medium">{results.length} Treffer</span>
                    </div>
                    {results.map((c) => (
                      <Link
                        key={c.id}
                        href={`/kunden/${c.id}`}
                        onClick={() => { setSearchOpen(false); setQuery(""); setResults([]); }}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                      >
                        <div className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {c.firstName.charAt(0)}{c.lastName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {c.firstName} {c.lastName}
                          </p>
                          {c.phone && (
                            <p className="text-xs text-gray-400 flex items-center gap-1 truncate">
                              <Phone className="h-2.5 w-2.5" />{c.phone}
                            </p>
                          )}
                        </div>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${statusColors[c.status] || "bg-gray-100 text-gray-600"}`}>
                          {c.status}
                        </span>
                      </Link>
                    ))}
                    <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
                      <button
                        onClick={() => { router.push(`/kunden?search=${encodeURIComponent(query)}`); setSearchOpen(false); setQuery(""); }}
                        className="text-xs text-[var(--primary)] font-medium hover:underline"
                      >
                        Alle Ergebnisse anzeigen →
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── Theme Toggle ── */}
          <ThemeToggle />

          {/* ── Glocke ── */}
          <div ref={bellRef} className="relative">
            <button
              onClick={toggleBell}
              className="relative rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Benachrichtigungen"
            >
              <Bell className={`h-5 w-5 ${badgeCount > 0 ? "text-red-500" : "text-gray-600 dark:text-gray-300"}`} />
              {badgeCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                  {badgeCount > 9 ? "9+" : badgeCount}
                </span>
              )}
            </button>

            {/* Notification Panel */}
            {bellOpen && (
              <div className="absolute right-0 top-full mt-2 w-96 rounded-xl border border-gray-200 bg-white shadow-xl z-50 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-semibold text-gray-900">Aufgaben</span>
                    {badgeCount > 0 && (
                      <span className="text-xs bg-red-100 text-red-700 font-medium px-1.5 py-0.5 rounded-full">
                        {badgeCount} überfällig
                      </span>
                    )}
                  </div>
                  <button onClick={() => setBellOpen(false)} className="text-gray-400 hover:text-gray-600">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="max-h-[420px] overflow-y-auto">
                  {notifLoading ? (
                    <div className="py-8 text-center text-sm text-gray-400 animate-pulse">Lade Aufgaben...</div>
                  ) : notifications.length === 0 ? (
                    <div className="py-10 text-center">
                      <CheckCircle2 className="h-8 w-8 text-green-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-600">Keine offenen Aufgaben!</p>
                      <p className="text-xs text-gray-400 mt-1">Alles erledigt 🎉</p>
                    </div>
                  ) : (
                    notifications.map((task) => (
                      <div
                        key={task.id}
                        className={`flex items-start gap-3 px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors ${
                          task.status === "UEBERFAELLIG" ? "bg-red-50/40" : ""
                        }`}
                      >
                        <span className="text-base flex-shrink-0 mt-0.5">
                          {taskTypeIcon[task.taskType] || "📌"}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {task.customer && (
                              <Link
                                href={`/kunden/${task.customer.id}`}
                                onClick={() => setBellOpen(false)}
                                className="text-xs text-[var(--primary)] hover:underline truncate"
                              >
                                {task.customer.firstName} {task.customer.lastName}
                              </Link>
                            )}
                            {task.dueDate && (
                              <span className={`flex items-center gap-0.5 text-xs ${
                                task.status === "UEBERFAELLIG" ? "text-red-600 font-medium" : "text-gray-400"
                              }`}>
                                {task.status === "UEBERFAELLIG"
                                  ? <AlertTriangle className="h-3 w-3" />
                                  : <Clock className="h-3 w-3" />
                                }
                                {formatDate(task.dueDate)}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => completeTask(task.id)}
                          className="flex-shrink-0 text-xs text-gray-400 hover:text-green-600 hover:bg-green-50 px-2 py-1 rounded transition-colors"
                          title="Als erledigt markieren"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-100 px-4 py-2.5 bg-gray-50">
                  <Link
                    href="/aufgaben"
                    onClick={() => setBellOpen(false)}
                    className="text-xs text-[var(--primary)] font-medium hover:underline"
                  >
                    Alle Aufgaben anzeigen →
                  </Link>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </header>
  );
}
