"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Plus, DollarSign, X, CheckCircle2, Clock,
  TrendingUp, ChevronRight, Phone, Mail, Activity,
  Trash2, KeyRound, UserX, UserCheck, Eye, EyeOff, UsersRound, ShieldCheck,
} from "lucide-react";
import { CommissionRuleDialog } from "./commission-rule-dialog";
import { formatCurrency, formatDate, opportunityTypeLabels } from "@/lib/utils";
import Link from "next/link";

interface TeamBrief {
  id: string;
  name: string;
}

interface Vertriebler {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  active: boolean;
  commissionRules: CommissionRule[];
  managedTeams: TeamBrief[];
  teamMemberships: { team: TeamBrief }[];
  _count: { assignedCustomers: number; commissions: number };
}

interface CommissionRule {
  id: string;
  ruleName: string;
  ruleType: string;
  productType: string | null;
  fixedAmount: number | null;
  percentage: number | null;
  active: boolean;
}

interface RepDetail {
  user: {
    id: string; name: string; email: string; phone: string | null; role: string; active: boolean; createdAt: string;
    managedTeams: Array<{ id: string; name: string; description: string | null; members: Array<{ user: { id: string; name: string } }> }>;
    teamMemberships: Array<{ team: { id: string; name: string; manager: { id: string; name: string } | null } }>;
  };
  stats: { wonDeals: number; activeDeals: number; openTasks: number; overdueTasks: number; totalCommission: number };
  tasks: Array<{ id: string; title: string; taskType: string; status: string; dueDate: string | null; priority: string; customer: { id: string; firstName: string; lastName: string } | null }>;
  opportunities: Array<{ id: string; type: string; status: string; estimatedRevenue: number | null; probability: number; customer: { id: string; firstName: string; lastName: string } }>;
  interactions: Array<{ id: string; type: string; summary: string; createdAt: string; customer: { id: string; firstName: string; lastName: string } }>;
  commissions: Array<{ id: string; finalSalesCommission: number | null; payoutStatus: string; createdAt: string; customer: { id: string; firstName: string; lastName: string } }>;
}

const statusColors: Record<string, string> = {
  OFFEN: "text-blue-600", UEBERFAELLIG: "text-red-600", ERLEDIGT: "text-green-600", VERSCHOBEN: "text-gray-500",
};
const dealStatusColors: Record<string, string> = {
  GEWONNEN: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  VERLOREN:  "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
  NEU:       "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
  KONTAKTIERT: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
};

export function VertrieblerverwaltungView({ userRole }: { userRole: string }) {
  const isSuperAdmin = userRole === "ADMIN";
  const [vertriebler, setVertriebler] = useState<Vertriebler[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [selectedUser, setSelectedUser]   = useState<Vertriebler | null>(null);
  const [showRuleDialog, setShowRuleDialog] = useState(false);
  const [detailRep, setDetailRep]         = useState<RepDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm]   = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError]     = useState("");

  async function fetchVertriebler() {
    const res = await fetch("/api/admin/vertriebler");
    const data = await res.json();
    setVertriebler(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { fetchVertriebler(); }, []);

  async function openDetail(v: Vertriebler) {
    setDetailLoading(true);
    setDetailRep(null);
    const res = await fetch(`/api/admin/vertriebler/${v.id}`);
    const d   = await res.json();
    setDetailRep(d);
    setDetailLoading(false);
  }

  async function completeTask(taskId: string) {
    await fetch(`/api/aufgaben/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ERLEDIGT" }),
    });
    if (detailRep) {
      const res = await fetch(`/api/admin/vertriebler/${detailRep.user.id}`);
      setDetailRep(await res.json());
    }
  }

  async function toggleActive(id: string, currentActive: boolean) {
    setActionLoading(true);
    setActionError("");
    const res = await fetch(`/api/admin/vertriebler/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !currentActive }),
    });
    if (!res.ok) setActionError((await res.json()).error || "Fehler");
    else {
      fetchVertriebler();
      if (detailRep) {
        const d = await fetch(`/api/admin/vertriebler/${id}`);
        setDetailRep(await d.json());
      }
    }
    setActionLoading(false);
  }

  async function deleteUser(id: string) {
    setActionLoading(true);
    setActionError("");
    const res = await fetch(`/api/admin/vertriebler/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setActionError((await res.json()).error || "Fehler beim Löschen");
      setActionLoading(false);
      return;
    }
    setShowDeleteConfirm(false);
    setDetailRep(null);
    fetchVertriebler();
    setActionLoading(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-[var(--foreground)]">Mitarbeiter</h2>
          <p className="text-sm text-[var(--muted-foreground)]">{vertriebler.length} Einträge</p>
        </div>
        {isSuperAdmin && (
          <Button onClick={() => setShowNewDialog(true)}>
            <Plus className="h-4 w-4 mr-1" /> Mitarbeiter anlegen
          </Button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-[var(--muted-foreground)]">Lade...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vertriebler.map((v) => (
            <div
              key={v.id}
              className={`rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 cursor-pointer hover:border-[var(--primary)] hover:shadow-md transition-all ${!v.active ? "opacity-60" : ""}`}
              onClick={() => openDetail(v)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[var(--primary)] rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {v.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--foreground)] truncate">{v.name}</p>
                    <p className="text-xs text-[var(--muted-foreground)] truncate">{v.email}</p>
                    {v.phone && <p className="text-xs text-[var(--muted-foreground)]">{v.phone}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                    v.role === "ADMIN" ? "bg-red-100 text-red-700" :
                    v.role === "MANAGER" ? "bg-purple-100 text-purple-700" :
                    "bg-blue-100 text-blue-700"
                  }`}>
                    {v.role === "MANAGER" ? "Teamleiter" : v.role === "ADMIN" ? "Admin" : "Vertriebler"}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${v.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {v.active ? "Aktiv" : "Inaktiv"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="bg-[var(--muted)] rounded-lg p-2 text-center">
                  <p className="text-lg font-bold text-[var(--foreground)]">{v._count.assignedCustomers}</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Kunden</p>
                </div>
                <div className="bg-[var(--muted)] rounded-lg p-2 text-center">
                  <p className="text-lg font-bold text-[var(--foreground)]">{v._count.commissions}</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Abschlüsse</p>
                </div>
              </div>

              {v.commissionRules.length > 0 && (
                <div className="mb-3">
                  {v.commissionRules.slice(0, 2).map(rule => (
                    <div key={rule.id} className="text-[11px] text-[var(--muted-foreground)] bg-[var(--muted)] px-2 py-1 rounded mb-1 truncate">
                      {rule.ruleName}: {rule.ruleType === "FIXED" ? `${rule.fixedAmount}€` : `${rule.percentage}%`}
                    </div>
                  ))}
                </div>
              )}

              {/* Team-Badges */}
              {(v.managedTeams.length > 0 || v.teamMemberships.length > 0) && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {v.managedTeams.map(t => (
                    <span key={t.id} className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 font-medium">
                      <ShieldCheck className="h-2.5 w-2.5" /> {t.name}
                    </span>
                  ))}
                  {v.teamMemberships.map(m => (
                    <span key={m.team.id} className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
                      <UsersRound className="h-2.5 w-2.5" /> {m.team.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 text-xs h-7"
                  onClick={e => { e.stopPropagation(); setSelectedUser(v); setShowRuleDialog(true); }}>
                  <DollarSign className="h-3 w-3 mr-1" /> Provision
                </Button>
                <Button variant="outline" size="sm" className="text-xs h-7 px-2"
                  onClick={e => { e.stopPropagation(); openDetail(v); }}>
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Detailpanel ── */}
      {(detailRep || detailLoading) && (
        <div className="fixed inset-0 z-50 flex">
          {/* Overlay */}
          <div className="flex-1 bg-black/40" onClick={() => { setDetailRep(null); setDetailLoading(false); }} />
          {/* Panel */}
          <div className="w-full max-w-2xl bg-[var(--card)] border-l border-[var(--border)] h-full overflow-y-auto flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] sticky top-0 bg-[var(--card)] z-10">
              <h3 className="font-bold text-[var(--foreground)]">{detailRep?.user.name || "Lade..."}</h3>
              <div className="flex items-center gap-1">
                {detailRep && isSuperAdmin && (
                  <>
                    <Button
                      variant="ghost" size="sm"
                      className="h-8 text-xs gap-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => { setActionError(""); setShowPasswordDialog(true); }}
                    >
                      <KeyRound className="h-3.5 w-3.5" /> Passwort
                    </Button>
                    <Button
                      variant="ghost" size="sm"
                      className={`h-8 text-xs gap-1.5 ${detailRep.user.active ? "text-orange-600 hover:bg-orange-50" : "text-green-600 hover:bg-green-50"}`}
                      disabled={actionLoading}
                      onClick={() => toggleActive(detailRep.user.id, detailRep.user.active)}
                    >
                      {detailRep.user.active
                        ? <><UserX className="h-3.5 w-3.5" /> Deaktivieren</>
                        : <><UserCheck className="h-3.5 w-3.5" /> Aktivieren</>}
                    </Button>
                    <Button
                      variant="ghost" size="sm"
                      className="h-8 text-xs gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => { setActionError(""); setShowDeleteConfirm(true); }}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Löschen
                    </Button>
                  </>
                )}
                <button onClick={() => { setDetailRep(null); setDetailLoading(false); setActionError(""); }}
                  className="ml-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            {actionError && (
              <div className="mx-5 mt-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5">
                {actionError}
              </div>
            )}

            {detailLoading ? (
              <div className="flex-1 flex items-center justify-center text-[var(--muted-foreground)]">Lade Details...</div>
            ) : detailRep && (
              <div className="p-5 space-y-6">
                {/* Profile */}
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-[var(--primary)] rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
                    {detailRep.user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-lg text-[var(--foreground)]">{detailRep.user.name}</p>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      <a href={`mailto:${detailRep.user.email}`} className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--primary)]">
                        <Mail className="h-3 w-3" />{detailRep.user.email}
                      </a>
                      {detailRep.user.phone && (
                        <a href={`tel:${detailRep.user.phone}`} className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--primary)]">
                          <Phone className="h-3 w-3" />{detailRep.user.phone}
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Dabei seit {new Date(detailRep.user.createdAt).toLocaleDateString("de-DE")}</p>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { label: "Aktive Deals", value: detailRep.stats.activeDeals,   color: "text-blue-600 dark:text-blue-400" },
                    { label: "Gewonnen",     value: detailRep.stats.wonDeals,       color: "text-emerald-600 dark:text-emerald-400" },
                    { label: "Offene Aufg.", value: detailRep.stats.openTasks,      color: "text-[var(--foreground)]" },
                    { label: "Überfällig",   value: detailRep.stats.overdueTasks,   color: "text-red-600" },
                    { label: "Provision (J)",value: formatCurrency(detailRep.stats.totalCommission), color: "text-amber-600 dark:text-amber-400", isText: true },
                  ].map(s => (
                    <div key={s.label} className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-2 text-center">
                      <p className={`text-base font-bold ${s.color}`}>{s.value}</p>
                      <p className="text-[10px] text-[var(--muted-foreground)] leading-tight mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Teams */}
                {(detailRep.user.managedTeams.length > 0 || detailRep.user.teamMemberships.length > 0) && (
                  <div>
                    <h4 className="font-semibold text-sm text-[var(--foreground)] flex items-center gap-1.5 mb-3">
                      <UsersRound className="h-4 w-4" /> Teams
                    </h4>
                    <div className="space-y-2">
                      {detailRep.user.managedTeams.map(team => (
                        <Link key={team.id} href="/admin/teams"
                          className="flex items-start gap-3 rounded-lg border border-purple-200 bg-purple-50 dark:bg-purple-900/20 dark:border-purple-800 px-3 py-2.5 hover:border-purple-400 transition-colors">
                          <div className="mt-0.5">
                            <ShieldCheck className="h-4 w-4 text-purple-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-purple-800 dark:text-purple-300">{team.name}</p>
                            <p className="text-[10px] text-purple-600 dark:text-purple-400">Teamleiter · {team.members.length} Mitglieder</p>
                            {team.description && <p className="text-[10px] text-purple-500 mt-0.5 truncate">{team.description}</p>}
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 text-purple-400 flex-shrink-0 mt-0.5" />
                        </Link>
                      ))}
                      {detailRep.user.teamMemberships.map(m => (
                        <Link key={m.team.id} href="/admin/teams"
                          className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800 px-3 py-2.5 hover:border-blue-400 transition-colors">
                          <div className="mt-0.5">
                            <UsersRound className="h-4 w-4 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">{m.team.name}</p>
                            <p className="text-[10px] text-blue-600 dark:text-blue-400">
                              Mitglied{m.team.manager ? ` · Teamleiter: ${m.team.manager.name}` : ""}
                            </p>
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Open Tasks */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm text-[var(--foreground)] flex items-center gap-1.5">
                      <Clock className="h-4 w-4" /> Offene Aufgaben
                    </h4>
                    <Link href={`/admin/aufgaben?userId=${detailRep.user.id}`}
                      className="text-xs text-[var(--primary)] hover:underline">Alle →</Link>
                  </div>
                  {detailRep.tasks.filter(t => t.status !== "ERLEDIGT").length === 0 ? (
                    <p className="text-sm text-[var(--muted-foreground)]">Keine offenen Aufgaben</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detailRep.tasks.filter(t => t.status !== "ERLEDIGT").slice(0, 8).map(task => (
                        <div key={task.id} className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-[var(--foreground)] truncate">{task.title}</p>
                            {task.customer && (
                              <Link href={`/kunden/${task.customer.id}`} className="text-[10px] text-[var(--primary)] hover:underline">
                                {task.customer.firstName} {task.customer.lastName}
                              </Link>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {task.dueDate && (
                              <span className={`text-[10px] ${task.status === "UEBERFAELLIG" ? "text-red-500 font-semibold" : "text-[var(--muted-foreground)]"}`}>
                                {formatDate(task.dueDate)}
                              </span>
                            )}
                            <button onClick={() => completeTask(task.id)} title="Erledigt"
                              className="text-[var(--muted-foreground)] hover:text-green-600">
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Active Deals */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm text-[var(--foreground)] flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4" /> Deals
                    </h4>
                  </div>
                  {detailRep.opportunities.length === 0 ? (
                    <p className="text-sm text-[var(--muted-foreground)]">Keine Deals</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detailRep.opportunities.slice(0, 8).map(opp => (
                        <div key={opp.id} className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2">
                          <div className="flex-1 min-w-0">
                            <Link href={`/kunden/${opp.customer.id}`} className="text-xs font-medium text-[var(--primary)] hover:underline truncate">
                              {opp.customer.firstName} {opp.customer.lastName}
                            </Link>
                            <p className="text-[10px] text-[var(--muted-foreground)]">{opportunityTypeLabels[opp.type] || opp.type}</p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {opp.estimatedRevenue != null && (
                              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(Number(opp.estimatedRevenue))}</span>
                            )}
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${dealStatusColors[opp.status] || "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                              {opp.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Interactions */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm text-[var(--foreground)] flex items-center gap-1.5">
                      <Activity className="h-4 w-4" /> Letzte Aktivitäten
                    </h4>
                    <Link href={`/admin/aktivitaeten?userId=${detailRep.user.id}`}
                      className="text-xs text-[var(--primary)] hover:underline">Alle →</Link>
                  </div>
                  {detailRep.interactions.length === 0 ? (
                    <p className="text-sm text-[var(--muted-foreground)]">Noch keine Aktivitäten</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detailRep.interactions.slice(0, 6).map(i => (
                        <div key={i.id} className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[10px] font-medium text-[var(--primary)]">{i.type}</span>
                            <Link href={`/kunden/${i.customer.id}`} className="text-[10px] text-[var(--muted-foreground)] hover:underline">
                              {i.customer.firstName} {i.customer.lastName}
                            </Link>
                            <span className="text-[10px] text-[var(--muted-foreground)] ml-auto">{formatDate(i.createdAt)}</span>
                          </div>
                          <p className="text-xs text-[var(--foreground)] line-clamp-1">{i.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Commissions */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm text-[var(--foreground)] flex items-center gap-1.5">
                      <DollarSign className="h-4 w-4" /> Provisionen (dieses Jahr)
                    </h4>
                    <Link href={`/admin/provisionen?userId=${detailRep.user.id}`}
                      className="text-xs text-[var(--primary)] hover:underline">Alle →</Link>
                  </div>
                  {detailRep.commissions.length === 0 ? (
                    <p className="text-sm text-[var(--muted-foreground)]">Keine Provisionen</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detailRep.commissions.slice(0, 6).map(c => (
                        <div key={c.id} className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2">
                          <div className="flex-1 min-w-0">
                            <Link href={`/kunden/${c.customer.id}`} className="text-xs font-medium text-[var(--primary)] hover:underline">
                              {c.customer.firstName} {c.customer.lastName}
                            </Link>
                            <p className="text-[10px] text-[var(--muted-foreground)]">{formatDate(c.createdAt)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {c.finalSalesCommission != null && (
                              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(Number(c.finalSalesCommission))}</span>
                            )}
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                              c.payoutStatus === "AUSGEZAHLT" ? "bg-green-100 text-green-700" :
                              c.payoutStatus === "FREIGEGEBEN" ? "bg-amber-100 text-amber-700" :
                              "bg-blue-100 text-blue-700"
                            }`}>{c.payoutStatus}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isSuperAdmin && showNewDialog && (
        <NewVertriebler
          onClose={() => setShowNewDialog(false)}
          onSaved={() => { setShowNewDialog(false); fetchVertriebler(); }}
        />
      )}

      {showRuleDialog && selectedUser && (
        <CommissionRuleDialog
          userId={selectedUser.id}
          userName={selectedUser.name}
          onClose={() => { setShowRuleDialog(false); setSelectedUser(null); }}
          onSaved={() => { setShowRuleDialog(false); setSelectedUser(null); fetchVertriebler(); }}
        />
      )}

      {/* Passwort zurücksetzen */}
      {showPasswordDialog && detailRep && (
        <PasswordResetDialog
          userId={detailRep.user.id}
          userName={detailRep.user.name}
          onClose={() => setShowPasswordDialog(false)}
          onSaved={() => setShowPasswordDialog(false)}
        />
      )}

      {/* Löschen bestätigen */}
      {showDeleteConfirm && detailRep && (
        <Dialog open onOpenChange={() => { setShowDeleteConfirm(false); setActionError(""); }}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="h-5 w-5" /> Account löschen
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-gray-700">
                Soll <strong>{detailRep.user.name}</strong> wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.
              </p>
              <p className="text-xs text-gray-500">
                Kunden, Verträge und Aufgaben bleiben erhalten, werden aber keinem Vertriebler mehr zugeordnet. Accounts mit Provisionen oder Interaktionen können nicht gelöscht werden — bitte stattdessen deaktivieren.
              </p>
              {actionError && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
                  {actionError}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowDeleteConfirm(false); setActionError(""); }}>Abbrechen</Button>
              <Button
                variant="destructive"
                disabled={actionLoading}
                onClick={() => deleteUser(detailRep.user.id)}
              >
                {actionLoading ? "Lösche..." : "Endgültig löschen"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function PasswordResetDialog({ userId, userName, onClose, onSaved }: {
  userId: string; userName: string; onClose: () => void; onSaved: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [success, setSuccess]   = useState(false);

  async function handleSave() {
    if (!password) { setError("Bitte ein neues Passwort eingeben"); return; }
    if (password.length < 6) { setError("Passwort muss mindestens 6 Zeichen haben"); return; }
    if (password !== confirm) { setError("Passwörter stimmen nicht überein"); return; }
    setLoading(true);
    setError("");
    const res = await fetch(`/api/admin/vertriebler/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) { setError((await res.json()).error || "Fehler"); setLoading(false); return; }
    setSuccess(true);
    setTimeout(onSaved, 1200);
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-blue-600" /> Passwort zurücksetzen
          </DialogTitle>
        </DialogHeader>
        {success ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="h-10 w-10 text-green-500 mx-auto mb-2" />
            <p className="font-medium text-gray-900">Passwort wurde geändert!</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">Neues Passwort für <strong>{userName}</strong> festlegen.</p>
            <div className="space-y-1.5">
              <Label>Neues Passwort *</Label>
              <div className="relative">
                <Input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Mindestens 6 Zeichen"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Passwort bestätigen *</Label>
              <Input
                type={showPw ? "text" : "password"}
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                placeholder="Passwort wiederholen"
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        )}
        {!success && (
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button onClick={handleSave} disabled={loading}>
              {loading ? "Speichere..." : "Passwort setzen"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function NewVertriebler({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "SALES", phone: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  async function handleSave() {
    if (!form.name || !form.email || !form.password) { setError("Name, E-Mail und Passwort sind Pflicht"); return; }
    setLoading(true);
    const res = await fetch("/api/admin/vertriebler", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) { setError((await res.json()).error || "Fehler"); setLoading(false); return; }
    onSaved();
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>Neuer Mitarbeiter</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Name *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Max Mustermann" /></div>
          <div className="space-y-1.5"><Label>E-Mail *</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="max@firma.de" /></div>
          <div className="space-y-1.5"><Label>Passwort *</Label><Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Telefon</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+49 171 1234567" /></div>
          <div className="space-y-1.5">
            <Label>Rolle</Label>
            <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="SALES">Vertriebler</SelectItem>
                <SelectItem value="MANAGER">Teamleiter</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Anlegen..." : "Anlegen"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
