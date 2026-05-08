"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users, FileText, CheckSquare, AlertTriangle, DollarSign,
  TrendingUp, Clock, Flame, ArrowRight, Phone, MessageSquare,
  Sparkles, RefreshCw, Trophy, Target, BarChart3, Medal,
} from "lucide-react";
import { formatDate, formatCurrency, taskTypeLabels } from "@/lib/utils";
import Link from "next/link";

// ── Types ────────────────────────────────────────────────────────────────────

interface DashboardStats {
  totalCustomers: number;
  activeCustomers: number;
  newCustomersThisMonth: number;
  openTasks: number;
  overdueTasks: number;
  expiringSoonContracts: number;
  openOpportunities: number;
  wonThisMonth: number;
  expectedCommission: number;
  receivedCommission: number;
  totalSalesCommission: number;
  commissionThisMonth: number;
}

interface TodayTask {
  id: string;
  title: string;
  taskType: string;
  priority: string;
  status: string;
  dueDate: string | null;
  customer: { id: string; firstName: string; lastName: string; phone: string | null } | null;
}

interface ExpiringContract {
  id: string;
  tariffName: string;
  contractType: string;
  contractEnd: string | null;
  monthlyPrice: number | null;
  customer: { id: string; firstName: string; lastName: string; phone: string | null };
  assignedUser: { id: string; name: string } | null;
}

interface HotLead {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  aiLeadScore: number | null;
  assignedUser?: { name: string } | null;
}

interface TeamMember {
  id: string;
  name: string;
  role: string;
  customers: number;
  openTasks: number;
  overdueTasks: number;
  wonThisMonth: number;
  commissionThisMonth: number;
}

interface DashboardData {
  stats: DashboardStats;
  todayTasks: TodayTask[];
  expiringContracts: ExpiringContract[];
  hotLeads: HotLead[];
  teamPerformance: TeamMember[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const priorityColors: Record<string, string> = {
  SEHR_HOCH: "text-red-600", HOCH: "text-orange-500",
  MITTEL: "text-blue-500",   NIEDRIG: "text-gray-400",
};

const taskTypeIcons: Record<string, React.ReactNode> = {
  ANRUF:    <Phone className="h-4 w-4" />,
  WHATSAPP: <MessageSquare className="h-4 w-4" />,
};

function daysLeft(dateStr: string | null) {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86_400_000);
}

// ── Shared sub-components ────────────────────────────────────────────────────

function KiBriefingCard() {
  const [briefing, setBriefing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const res = await fetch("/api/ki", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "daily_briefing" }),
      });
      const d = await res.json();
      setBriefing(d.response || null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-[var(--primary)]/20 bg-gradient-to-r from-[var(--primary)]/5 to-transparent">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="p-1.5 bg-[var(--primary)]/10 rounded-lg">
              <Sparkles className="h-4 w-4 text-[var(--primary)]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">KI Tages-Briefing</p>
              <p className="text-xs text-[var(--muted-foreground)]">Personalisierte Prioritäten für heute</p>
            </div>
          </div>
          <Button size="sm" variant="outline"
            className="flex-shrink-0 h-8 text-xs border-[var(--primary)]/30 text-[var(--primary)] hover:bg-[var(--primary)]/10"
            onClick={generate} disabled={loading}>
            {loading
              ? <><RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />Wird erstellt…</>
              : briefing
                ? <><RefreshCw className="h-3 w-3 mr-1.5" />Aktualisieren</>
                : <><Sparkles className="h-3 w-3 mr-1.5" />Briefing generieren</>}
          </Button>
        </div>
        {briefing ? (
          <div className="mt-3 pt-3 border-t border-[var(--primary)]/10 space-y-1.5">
            {briefing.split("\n").filter(Boolean).map((line, i) => (
              <p key={i} className="text-sm text-[var(--foreground)] leading-relaxed">{line}</p>
            ))}
          </div>
        ) : !loading && (
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            Klicke auf "Briefing generieren" für KI-gestützte Empfehlungen basierend auf deinen Daten.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function StatCard({ label, value, sub, icon, alert, href, isText }: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; alert?: boolean; href?: string; isText?: boolean;
}) {
  const content = (
    <Card className={`hover:shadow-md transition-shadow cursor-pointer ${alert ? "border-red-200 bg-red-50 dark:bg-red-950/20" : ""}`}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2 bg-[var(--muted)] rounded-lg">{icon}</div>
          {alert && <AlertTriangle className="h-4 w-4 text-red-500" />}
        </div>
        <div className={`text-2xl font-bold text-[var(--foreground)] ${alert ? "text-red-700" : ""}`}>
          {isText ? value : typeof value === "number" ? value.toLocaleString("de-DE") : value}
        </div>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">{label}</p>
        {sub && <p className="text-xs text-[var(--muted-foreground)]/70 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
  if (href) return <Link href={href}>{content}</Link>;
  return content;
}

function VVLCard({ contracts }: { contracts: ExpiringContract[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-5 w-5 text-orange-500" /> VVL-Radar
          </CardTitle>
          <Link href="/vertraege?filter=expiring">
            <Button variant="ghost" size="sm">Alle <ArrowRight className="h-4 w-4 ml-1" /></Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {!contracts.length ? (
          <p className="text-sm text-[var(--muted-foreground)] text-center py-6">Keine kritischen Verträge</p>
        ) : (
          <div className="space-y-2">
            {contracts.slice(0, 7).map((c) => {
              const days = daysLeft(c.contractEnd);
              const urgency = days !== null && days <= 30 ? "destructive" : days !== null && days <= 60 ? "warning" : "secondary";
              return (
                <div key={c.id} className="flex items-center gap-3 p-2.5 bg-[var(--muted)] rounded-lg">
                  <div className="flex-1 min-w-0">
                    <Link href={`/kunden/${c.customer.id}`}
                      className="text-sm font-medium text-[var(--foreground)] hover:text-[var(--primary)] truncate block">
                      {c.customer.firstName} {c.customer.lastName}
                    </Link>
                    <p className="text-xs text-[var(--muted-foreground)] truncate">{c.tariffName}</p>
                    {c.assignedUser && (
                      <p className="text-[10px] text-[var(--muted-foreground)]">{c.assignedUser.name}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant={urgency as "destructive" | "warning" | "secondary"}>
                      {days !== null ? `${days}T` : "–"}
                    </Badge>
                    {c.customer.phone && (
                      <a href={`tel:${c.customer.phone}`}
                        className="p-1.5 hover:bg-[var(--background)] rounded text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HotLeadsCard({ leads }: { leads: HotLead[] }) {
  if (!leads.length) return null;
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Flame className="h-5 w-5 text-red-500" /> KI Hot Leads
            <span className="text-xs font-normal text-[var(--muted-foreground)]">Score ≥ 70</span>
          </CardTitle>
          <Link href="/kunden?minScore=70">
            <Button variant="ghost" size="sm">Alle <ArrowRight className="h-4 w-4 ml-1" /></Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {leads.map((lead) => {
            const score = lead.aiLeadScore ?? 0;
            return (
              <Link key={lead.id} href={`/kunden/${lead.id}`}>
                <div className="flex items-center gap-3 p-2.5 border border-orange-200 bg-orange-50 dark:bg-orange-950/20 dark:border-orange-900/40 rounded-lg hover:border-orange-300 transition-all">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {lead.firstName} {lead.lastName}
                    </p>
                    {lead.assignedUser && (
                      <p className="text-[10px] text-[var(--muted-foreground)]">{lead.assignedUser.name}</p>
                    )}
                    {lead.phone && (
                      <p className="text-xs text-[var(--muted-foreground)] flex items-center gap-1">
                        <Phone className="h-3 w-3" />{lead.phone}
                      </p>
                    )}
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <span className={`text-sm font-bold px-2 py-0.5 rounded ${
                      score >= 85 ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                                  : "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300"
                    }`}>{score}/100</span>
                    <div className="w-16 h-1.5 bg-orange-100 dark:bg-orange-900/30 rounded-full overflow-hidden mt-1.5">
                      <div className={`h-full rounded-full ${score >= 85 ? "bg-red-500" : "bg-orange-400"}`}
                        style={{ width: `${score}%` }} />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Leiter Dashboard ─────────────────────────────────────────────────────────

function LeiterDashboard({ data, userName, userRole }: { data: DashboardData | null; userName: string; userRole: string }) {
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const s = data?.stats;
  const teamSize = data?.teamPerformance.length ?? 0;
  const currentMonth = new Date().toLocaleDateString("de-DE", { month: "long" });

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-xl bg-gradient-to-r from-slate-800 to-slate-700 dark:from-slate-900 dark:to-slate-800 p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-widest mb-1">
              {userRole === "ADMIN" ? "Administrator" : "Teamleiter"}
            </p>
            <h2 className="text-xl font-bold">Guten Tag, {userName}</h2>
            <p className="text-slate-300 text-sm mt-1">
              {teamSize > 0
                ? `Ihr Team hat ${s?.wonThisMonth ?? 0} Abschlüsse im ${currentMonth} erzielt.`
                : "Noch keine Vertriebler im System."}
            </p>
          </div>
          <div className="hidden sm:grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-white">{teamSize}</p>
              <p className="text-xs text-slate-400">Vertriebler</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{s?.totalCustomers ?? 0}</p>
              <p className="text-xs text-slate-400">Kunden</p>
            </div>
            <div>
              <p className={`text-2xl font-bold ${s?.overdueTasks ? "text-red-400" : "text-white"}`}>
                {s?.overdueTasks ?? 0}
              </p>
              <p className="text-xs text-slate-400">Überfällig</p>
            </div>
          </div>
        </div>
      </div>

      {/* KI Briefing */}
      <KiBriefingCard />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Team-Kunden" value={s?.totalCustomers ?? 0}
          sub={`${s?.newCustomersThisMonth ?? 0} neu diesen Monat`}
          icon={<Users className="h-5 w-5 text-blue-500" />} href="/kunden" />
        <StatCard label="Offene Aufgaben" value={s?.openTasks ?? 0}
          sub={s?.overdueTasks ? `${s.overdueTasks} überfällig` : "Alle auf Zeit"}
          icon={<CheckSquare className="h-5 w-5 text-green-500" />}
          alert={!!s?.overdueTasks} href="/aufgaben" />
        <StatCard label="Abschlüsse diesen Monat" value={s?.wonThisMonth ?? 0}
          sub={`${s?.openOpportunities ?? 0} Deals offen`}
          icon={<TrendingUp className="h-5 w-5 text-purple-500" />} href="/pipeline" />
        <StatCard label="VVL-Radar" value={s?.expiringSoonContracts ?? 0}
          sub="Verträge in 180 Tagen"
          icon={<FileText className="h-5 w-5 text-orange-500" />} href="/vertraege" />
      </div>

      {/* Commission KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Erwartete Anbieter-Provision"
          value={formatCurrency(s?.expectedCommission ?? 0)}
          icon={<DollarSign className="h-5 w-5 text-slate-500" />} href="/provisionen" isText />
        <StatCard label="Erhaltene Anbieter-Provision"
          value={formatCurrency(s?.receivedCommission ?? 0)}
          icon={<DollarSign className="h-5 w-5 text-emerald-500" />} href="/provisionen" isText />
        <StatCard label="Vertriebler-Provision gesamt"
          value={formatCurrency(s?.totalSalesCommission ?? 0)}
          icon={<DollarSign className="h-5 w-5 text-blue-500" />} href="/provisionen" isText />
      </div>

      {/* Team Leaderboard */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-5 w-5 text-[var(--primary)]" />
              Team-Performance — {currentMonth}
            </CardTitle>
            <Link href="/admin/vertriebler">
              <Button variant="ghost" size="sm">Verwalten <ArrowRight className="h-4 w-4 ml-1" /></Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {!data?.teamPerformance.length ? (
            <p className="text-sm text-[var(--muted-foreground)] text-center py-8">
              Noch keine Vertriebler im System
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[var(--muted-foreground)] text-xs border-b border-[var(--border)]">
                    <th className="text-left pb-2 font-medium w-6">#</th>
                    <th className="text-left pb-2 font-medium">Name</th>
                    <th className="text-right pb-2 font-medium">Kunden</th>
                    <th className="text-right pb-2 font-medium">Aufgaben</th>
                    <th className="text-right pb-2 font-medium">Gewonnen</th>
                    <th className="text-right pb-2 font-medium">Provision</th>
                    <th className="w-8"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.teamPerformance.map((rep, i) => (
                    <tr key={rep.id}
                      className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--muted)]/50 transition-colors">
                      <td className="py-3 pr-3">
                        {i === 0 ? (
                          <span className="text-amber-500 font-bold text-base">1</span>
                        ) : i === 1 ? (
                          <span className="text-slate-400 font-bold text-base">2</span>
                        ) : i === 2 ? (
                          <span className="text-orange-400 font-bold text-base">3</span>
                        ) : (
                          <span className="text-[var(--muted-foreground)] text-xs">{i + 1}</span>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-[var(--primary)] text-white text-xs flex items-center justify-center font-bold flex-shrink-0">
                            {rep.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-[var(--foreground)]">{rep.name}</p>
                            <span className={`text-[10px] px-1 py-0.5 rounded font-medium ${
                              rep.role === "MANAGER"
                                ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                            }`}>{rep.role}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <span className="font-medium text-[var(--foreground)]">{rep.customers}</span>
                      </td>
                      <td className="py-3 text-right">
                        <span className="font-medium text-[var(--foreground)]">{rep.openTasks}</span>
                        {rep.overdueTasks > 0 && (
                          <span className="ml-1 text-xs text-red-600 font-semibold">
                            ({rep.overdueTasks} üf.)
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {rep.wonThisMonth > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <Trophy className="h-3.5 w-3.5" />{rep.wonThisMonth}
                          </span>
                        ) : (
                          <span className="text-[var(--muted-foreground)]">0</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <span className={`font-semibold ${
                          rep.commissionThisMonth > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-[var(--muted-foreground)]"
                        }`}>
                          {formatCurrency(rep.commissionThisMonth)}
                        </span>
                      </td>
                      <td className="py-3 pl-2">
                        <Link href={`/admin/vertriebler`}
                          className="text-[var(--muted-foreground)] hover:text-[var(--primary)]">
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* VVL Radar + Hot Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VVLCard contracts={data?.expiringContracts ?? []} />
        <HotLeadsCard leads={data?.hotLeads ?? []} />
      </div>
    </div>
  );
}

// ── Vertriebler Dashboard ─────────────────────────────────────────────────────

function VertrieblDashboard({ data, userName, userId }: { data: DashboardData | null; userName: string; userId: string }) {
  const [localTasks, setLocalTasks] = useState<TodayTask[]>([]);
  const s = data?.stats;
  const currentHour = new Date().getHours();
  const greeting = currentHour < 11 ? "Guten Morgen" : currentHour < 17 ? "Guten Mittag" : "Guten Abend";
  const currentMonth = new Date().toLocaleDateString("de-DE", { month: "long" });

  useEffect(() => {
    if (data?.todayTasks) setLocalTasks(data.todayTasks);
  }, [data]);

  async function completeTask(taskId: string) {
    const res = await fetch(`/api/aufgaben/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ERLEDIGT" }),
    });
    if (res.ok) setLocalTasks(prev => prev.filter(t => t.id !== taskId));
  }

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-xl bg-[var(--primary)] p-6 text-white">
        <h2 className="text-xl font-bold mb-1">{greeting}, {userName}!</h2>
        <p className="text-white/85 text-sm">
          {s?.overdueTasks
            ? `${s.overdueTasks} überfällige Aufgabe${s.overdueTasks !== 1 ? "n" : ""} — sofort handeln!`
            : s?.openTasks
              ? `Du hast ${s.openTasks} offene Aufgabe${s.openTasks !== 1 ? "n" : ""} heute.`
              : "Keine offenen Aufgaben — top!"}
        </p>
      </div>

      {/* KI Briefing */}
      <KiBriefingCard />

      {/* Personal KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Meine Kunden" value={s?.totalCustomers ?? 0}
          sub={`${s?.activeCustomers ?? 0} aktiv`}
          icon={<Users className="h-5 w-5 text-blue-500" />} href="/kunden" />
        <StatCard label="Offene Aufgaben" value={s?.openTasks ?? 0}
          sub={s?.overdueTasks ? `${s.overdueTasks} überfällig` : "Alle auf Zeit"}
          icon={<CheckSquare className="h-5 w-5 text-green-500" />}
          alert={!!s?.overdueTasks} href="/aufgaben" />
        <StatCard label="VVL-Chancen" value={s?.expiringSoonContracts ?? 0}
          sub="Verträge in 180 Tagen"
          icon={<FileText className="h-5 w-5 text-orange-500" />} href="/vertraege" />
        <StatCard label="Abschlüsse diesen Monat" value={s?.wonThisMonth ?? 0}
          sub={`${s?.openOpportunities ?? 0} Deals in Pipeline`}
          icon={<TrendingUp className="h-5 w-5 text-purple-500" />} href="/pipeline" />
      </div>

      {/* Personal commission highlight */}
      <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 dark:border-emerald-900/40 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/40 rounded-xl">
              <DollarSign className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium uppercase tracking-wide">
                Meine Provision — {currentMonth}
              </p>
              <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(s?.commissionThisMonth ?? 0)}
              </p>
            </div>
          </div>
          <Link href="/provisionen">
            <Button variant="outline" size="sm"
              className="border-emerald-300 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:text-emerald-400">
              Details <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Tasks + VVL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's tasks */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-5 w-5 text-[var(--primary)]" /> Heute zu erledigen
              </CardTitle>
              <Link href="/aufgaben">
                <Button variant="ghost" size="sm">Alle <ArrowRight className="h-4 w-4 ml-1" /></Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {!localTasks.length ? (
              <p className="text-sm text-[var(--muted-foreground)] text-center py-8">
                Keine Aufgaben für heute — super!
              </p>
            ) : (
              <div className="space-y-2">
                {localTasks.slice(0, 8).map((task) => (
                  <div key={task.id}
                    className="flex items-center gap-3 p-2.5 bg-[var(--muted)] rounded-lg">
                    <span className={priorityColors[task.priority]}>
                      {taskTypeIcons[task.taskType] ?? <CheckSquare className="h-4 w-4" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--foreground)] truncate">{task.title}</p>
                      {task.customer && (
                        <Link href={`/kunden/${task.customer.id}`}
                          className="text-xs text-[var(--primary)] hover:underline">
                          {task.customer.firstName} {task.customer.lastName}
                        </Link>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {task.status === "UEBERFAELLIG" && (
                        <Badge variant="destructive" className="text-[10px]">Überfällig</Badge>
                      )}
                      <Button size="sm" variant="outline"
                        className="text-xs h-7 text-green-600 border-green-300 hover:bg-green-50"
                        onClick={() => completeTask(task.id)}>
                        Erledigt
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <VVLCard contracts={data?.expiringContracts ?? []} />
      </div>

      {/* Hot Leads */}
      {(data?.hotLeads?.length ?? 0) > 0 && (
        <HotLeadsCard leads={data!.hotLeads} />
      )}
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function DashboardContent({ userRole, userId, userName }: {
  userRole: string; userId: string; userName: string;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(r => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[var(--muted-foreground)] animate-pulse">Lade Dashboard…</div>
      </div>
    );
  }

  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  if (isAdmin) {
    return <LeiterDashboard data={data} userName={userName} userRole={userRole} />;
  }
  return <VertrieblDashboard data={data} userName={userName} userId={userId} />;
}
