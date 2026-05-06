"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users, FileText, CheckSquare, AlertTriangle, DollarSign,
  TrendingUp, Clock, Flame, ArrowRight, Phone, MessageSquare, Calendar,
  Sparkles, RefreshCw,
} from "lucide-react";
import { formatDate, formatCurrency, daysUntilLabel, taskTypeLabels } from "@/lib/utils";
import Link from "next/link";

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
}

interface DashboardData {
  stats: DashboardStats;
  todayTasks: Array<{
    id: string;
    title: string;
    taskType: string;
    priority: string;
    status: string;
    dueDate: string | null;
    customer: { id: string; firstName: string; lastName: string; phone: string | null } | null;
  }>;
  expiringContracts: Array<{
    id: string;
    tariffName: string;
    contractType: string;
    contractEnd: string | null;
    monthlyPrice: number | null;
    customer: { id: string; firstName: string; lastName: string; phone: string | null };
    assignedUser: { name: string } | null;
  }>;
  hotLeads: Array<{
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    aiLeadScore: number | null;
  }>;
}

const priorityColors: Record<string, string> = {
  SEHR_HOCH: "text-red-600",
  HOCH: "text-orange-500",
  MITTEL: "text-blue-500",
  NIEDRIG: "text-gray-500",
};

const taskTypeIcons: Record<string, React.ReactNode> = {
  ANRUF: <Phone className="h-4 w-4" />,
  WHATSAPP: <MessageSquare className="h-4 w-4" />,
  EMAIL: <Calendar className="h-4 w-4" />,
};

export function DashboardContent({ userRole, userId, userName }: { userRole: string; userId: string; userName: string }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [briefing, setBriefing] = useState<string | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 11 ? "Guten Morgen, " : currentHour < 17 ? "Guten Mittag, " : "Guten Abend, ";

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  async function generateBriefing() {
    setBriefingLoading(true);
    try {
      const res = await fetch("/api/ki", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "daily_briefing" }),
      });
      const d = await res.json();
      setBriefing(d.response || null);
    } catch {
      setBriefing(null);
    } finally {
      setBriefingLoading(false);
    }
  }

  async function completeTask(taskId: string) {
    const res = await fetch(`/api/aufgaben/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ERLEDIGT" }),
    });
    if (res.ok) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              todayTasks: prev.todayTasks.filter((t) => t.id !== taskId),
            }
          : prev
      );
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 animate-pulse">Lade Dashboard...</div>
      </div>
    );
  }

  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";
  const s = data?.stats;

  return (
    <div className="space-y-6">
      {/* Heute-Banner */}
      <div className="rounded-xl bg-[var(--primary)] p-6 text-white">
        <h2 className="text-xl font-bold mb-1">{`${greeting} ${userName}!`}</h2>
        <p className="text-white/85 text-sm">
          {s?.overdueTasks
            ? `${s.overdueTasks} überfällige Aufgabe${s.overdueTasks !== 1 ? "n" : ""} — sofort handeln!`
            : s?.openTasks
            ? `Sie haben ${s.openTasks} offene Aufgaben heute.`
            : "Keine offenen Aufgaben — super!"}
        </p>
      </div>

      {/* KI Tages-Briefing */}
      <Card className="border-[var(--primary)]/20 bg-gradient-to-r from-[var(--primary)]/5 to-transparent">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="p-1.5 bg-[var(--primary)]/10 rounded-lg">
                <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">KI Tages-Briefing</p>
                <p className="text-xs text-gray-500">Personalisierte Prioritäten für heute</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="flex-shrink-0 h-8 text-xs border-[var(--primary)]/30 text-[var(--primary)] hover:bg-[var(--primary)]/10"
              onClick={generateBriefing}
              disabled={briefingLoading}
            >
              {briefingLoading ? (
                <><RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />Wird erstellt…</>
              ) : briefing ? (
                <><RefreshCw className="h-3 w-3 mr-1.5" />Aktualisieren</>
              ) : (
                <><Sparkles className="h-3 w-3 mr-1.5" />Briefing generieren</>
              )}
            </Button>
          </div>
          {briefing && (
            <div className="mt-3 pt-3 border-t border-[var(--primary)]/10">
              <div className="space-y-1.5">
                {briefing.split("\n").filter(Boolean).map((line, i) => (
                  <p key={i} className="text-sm text-gray-700 leading-relaxed">{line}</p>
                ))}
              </div>
            </div>
          )}
          {!briefing && !briefingLoading && (
            <p className="mt-2 text-xs text-gray-400">
              Klicke auf "Briefing generieren" um KI-gestützte Empfehlungen basierend auf deinen Daten zu erhalten.
            </p>
          )}
        </CardContent>
      </Card>

      {/* KPI-Kacheln */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Kunden gesamt"
          value={s?.totalCustomers ?? 0}
          sub={`${s?.newCustomersThisMonth ?? 0} neu diesen Monat`}
          icon={<Users className="h-5 w-5 text-blue-500" />}
          href="/kunden"
        />
        <StatCard
          label="Offene Aufgaben"
          value={s?.openTasks ?? 0}
          sub={s?.overdueTasks ? `${s.overdueTasks} überfällig` : "Alle auf Zeit"}
          icon={<CheckSquare className="h-5 w-5 text-green-500" />}
          alert={!!s?.overdueTasks}
          href="/aufgaben"
        />
        <StatCard
          label="Potentielle Vertragsverlängerungen"
          value={s?.expiringSoonContracts ?? 0}
          sub="Verträge in 180 Tagen"
          icon={<FileText className="h-5 w-5 text-orange-500" />}
          href="/vertraege"
        />
        <StatCard
          label="Abschlüsse"
          value={s?.wonThisMonth ?? 0}
          sub={`${s?.openOpportunities ?? 0} Deals offen`}
          icon={<TrendingUp className="h-5 w-5 text-purple-500" />}
          href="/pipeline"
        />
      </div>

      {/* Provision KPIs (Admin) */}
      {isAdmin && (
        <div className="grid grid-cols-3 gap-4">
          <StatCard
            label="Erwartete Provision"
            value={formatCurrency(s?.expectedCommission ?? 0)}
            sub="Gesamtzeitraum"
            icon={<DollarSign className="h-5 w-5 text-emerald-500" />}
            href="/provisionen"
            isText
          />
          <StatCard
            label="Erhaltene Provision"
            value={formatCurrency(s?.receivedCommission ?? 0)}
            sub="Vom Anbieter"
            icon={<DollarSign className="h-5 w-5 text-green-600" />}
            href="/provisionen"
            isText
          />
          <StatCard
            label="Vertriebler-Provision"
            value={formatCurrency(s?.totalSalesCommission ?? 0)}
            sub="Auszuzahlen"
            icon={<DollarSign className="h-5 w-5 text-blue-500" />}
            href="/provisionen"
            isText
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Heute zu erledigen */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-[var(--primary)]" />
                Heute zu erledigen
              </CardTitle>
              <Link href="/aufgaben">
                <Button variant="ghost" size="sm">
                  Alle <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {!data?.todayTasks?.length ? (
              <p className="text-gray-500 text-sm text-center py-8">
                Keine Aufgaben für heute
              </p>
            ) : (
              <div className="space-y-2">
                {data.todayTasks.slice(0, 8).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <span className={priorityColors[task.priority]}>
                      {taskTypeIcons[task.taskType] || <CheckSquare className="h-4 w-4" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                      {task.customer && (
                        <Link
                          href={`/kunden/${task.customer.id}`}
                          className="text-xs text-[var(--primary)] hover:underline"
                        >
                          {task.customer.firstName} {task.customer.lastName}
                        </Link>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {task.status === "UEBERFAELLIG" && (
                        <Badge variant="destructive">Überfällig</Badge>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => completeTask(task.id)}
                        className="text-xs h-7"
                      >
                        Erledigt
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bald auslaufende Verträge */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                VVL-Radar
              </CardTitle>
              <Link href="/vertraege?filter=expiring">
                <Button variant="ghost" size="sm">
                  Alle <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {!data?.expiringContracts?.length ? (
              <p className="text-gray-500 text-sm text-center py-8">
                Keine kritischen Verträge
              </p>
            ) : (
              <div className="space-y-2">
                {data.expiringContracts.slice(0, 7).map((contract) => {
                  const days = contract.contractEnd
                    ? Math.ceil(
                        (new Date(contract.contractEnd).getTime() - Date.now()) /
                          (1000 * 60 * 60 * 24)
                      )
                    : null;
                  const urgency =
                    days !== null && days <= 30
                      ? "destructive"
                      : days !== null && days <= 60
                      ? "warning"
                      : "secondary";

                  return (
                    <div
                      key={contract.id}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/kunden/${contract.customer.id}`}
                          className="text-sm font-medium text-gray-900 hover:text-[var(--primary)]"
                        >
                          {contract.customer.firstName} {contract.customer.lastName}
                        </Link>
                        <p className="text-xs text-gray-500">{contract.tariffName}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant={urgency as "destructive" | "warning" | "secondary"}>
                          {days !== null ? `${days}T` : "–"}
                        </Badge>
                        {contract.customer.phone && (
                          <a
                            href={`tel:${contract.customer.phone}`}
                            className="p-1.5 hover:bg-gray-200 rounded text-gray-500 hover:text-gray-700"
                          >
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
      </div>

      {/* KI Hot Leads */}
      {data?.hotLeads && data.hotLeads.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-red-500" />
                KI Hot Leads
                <span className="text-xs font-normal text-gray-400 ml-1">Score ≥ 70</span>
              </CardTitle>
              <Link href="/kunden?minScore=70">
                <Button variant="ghost" size="sm">Alle <ArrowRight className="h-4 w-4 ml-1" /></Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.hotLeads.map((lead) => {
                const score = lead.aiLeadScore ?? 0;
                return (
                  <Link key={lead.id} href={`/kunden/${lead.id}`}>
                    <div className="p-3 border border-orange-200 bg-orange-50 rounded-lg hover:border-orange-300 hover:shadow-sm transition-all">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-sm text-gray-900">
                          {lead.firstName} {lead.lastName}
                        </p>
                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                          score >= 85 ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
                        }`}>
                          {score}/100
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-orange-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${score >= 85 ? "bg-red-500" : "bg-orange-400"}`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                      {lead.phone && (
                        <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1">
                          <Phone className="h-3 w-3" />{lead.phone}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
  alert,
  href,
  isText,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  alert?: boolean;
  href?: string;
  isText?: boolean;
}) {
  const content = (
    <Card
      className={`hover:shadow-md transition-shadow cursor-pointer ${alert ? "border-red-200 bg-red-50" : ""}`}
    >
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2 bg-gray-50 rounded-lg">{icon}</div>
          {alert && <AlertTriangle className="h-4 w-4 text-red-500" />}
        </div>
        <div className={`text-2xl font-bold text-gray-900 ${alert ? "text-red-700" : ""}`}>
          {isText ? value : typeof value === "number" ? value.toLocaleString("de-DE") : value}
        </div>
        <p className="text-xs text-gray-500 mt-1">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );

  if (href) return <Link href={href}>{content}</Link>;
  return content;
}
