"use client";

import { useEffect, useState, useCallback } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RefreshCw, CheckCircle2, Euro, AlertCircle, Ban, Banknote } from "lucide-react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Commission {
  id: string;
  productType: string;
  dealDate: string;
  expectedProviderCommission: number | null;
  receivedProviderCommission: number | null;
  finalSalesCommission: number | null;
  payoutStatus: string;
  payoutDate: string | null;
  adminNote: string | null;
  createdAt: string;
  customer: { id: string; firstName: string; lastName: string };
  user: { id: string; name: string };
  contract: { id: string; tariffName: string; contractType: string } | null;
}

interface Rep { id: string; name: string }

const payoutConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  OFFEN:       { label: "Offen",       color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",     icon: <AlertCircle className="h-3 w-3" /> },
  FREIGEGEBEN: { label: "Freigegeben", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300", icon: <CheckCircle2 className="h-3 w-3" /> },
  AUSGEZAHLT:  { label: "Ausgezahlt",  color: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300", icon: <Banknote className="h-3 w-3" /> },
  GESPERRT:    { label: "Gesperrt",    color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",         icon: <Ban className="h-3 w-3" /> },
  STORNIERT:   { label: "Storniert",   color: "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400",        icon: <Ban className="h-3 w-3" /> },
};

export function ProvisionenAdminView() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [reps, setReps]               = useState<Rep[]>([]);
  const [loading, setLoading]         = useState(true);
  const [filterRep, setFilterRep]     = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [editNote, setEditNote]       = useState<{ id: string; note: string } | null>(null);
  const [summary, setSummary]         = useState({ totalExpected: 0, totalReceived: 0, totalSalesCommission: 0, openCount: 0 });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterRep    !== "ALL") params.set("userId",       filterRep);
    if (filterStatus !== "ALL") params.set("payoutStatus", filterStatus);
    const res = await fetch(`/api/provisionen?${params}`);
    const d   = await res.json();
    setCommissions(d.commissions || []);
    setSummary(d.summary || {});
    setLoading(false);
  }, [filterRep, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetch("/api/admin/vertriebler").then(r => r.json()).then(setReps); }, []);

  async function setStatus(id: string, payoutStatus: string) {
    await fetch(`/api/provisionen/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payoutStatus }),
    });
    fetchData();
  }

  async function saveNote(id: string, adminNote: string) {
    await fetch(`/api/provisionen/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminNote }),
    });
    setEditNote(null);
    fetchData();
  }

  const openCommissions = commissions.filter(c => c.payoutStatus === "OFFEN");

  return (
    <div className="space-y-4">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Erwartet (Anbieter)", value: formatCurrency(summary.totalExpected),        icon: <Euro className="h-4 w-4 text-blue-500" /> },
          { label: "Erhalten (Anbieter)", value: formatCurrency(summary.totalReceived),         icon: <Euro className="h-4 w-4 text-emerald-500" /> },
          { label: "Vertriebsprovisionen",value: formatCurrency(summary.totalSalesCommission),  icon: <Banknote className="h-4 w-4 text-amber-500" /> },
          { label: "Offen zur Freigabe",  value: String(summary.openCount),                    icon: <AlertCircle className="h-4 w-4 text-red-500" /> },
        ].map(k => (
          <div key={k.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
            <div className="flex items-center gap-2 mb-1">{k.icon}<span className="text-xs text-[var(--muted-foreground)]">{k.label}</span></div>
            <p className="text-xl font-bold text-[var(--foreground)]">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Quick-approve banner */}
      {openCommissions.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-700 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <p className="text-sm text-amber-800 dark:text-amber-300">
              <span className="font-semibold">{openCommissions.length} Provision(en)</span> warten auf Freigabe
            </p>
          </div>
          <Button size="sm" className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white"
            onClick={async () => {
              for (const c of openCommissions) await setStatus(c.id, "FREIGEGEBEN");
            }}>
            Alle freigeben
          </Button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <Select value={filterRep} onValueChange={setFilterRep}>
          <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="Vertriebler" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Alle Vertriebler</SelectItem>
            {reps.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Alle Status</SelectItem>
            {Object.entries(payoutConfig).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchData}>
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
        <span className="text-xs text-[var(--muted-foreground)] ml-auto">{commissions.length} Einträge</span>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-[var(--muted-foreground)] text-sm">Lade Provisionen...</div>
        ) : commissions.length === 0 ? (
          <div className="py-12 text-center text-[var(--muted-foreground)] text-sm">Keine Provisionen gefunden</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--muted)] text-left">
                  {["Kunde", "Vertriebler", "Erwartet", "Erhalten", "Vertrieb", "Status", "Datum", "Aktionen"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-xs font-semibold text-[var(--muted-foreground)] whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {commissions.map(c => {
                  const st = payoutConfig[c.payoutStatus] || payoutConfig.OFFEN;
                  return (
                    <tr key={c.id} className="border-b border-[var(--border)] hover:bg-[var(--muted)] transition-colors last:border-0">
                      <td className="px-4 py-3">
                        <Link href={`/kunden/${c.customer.id}`}
                          className="text-sm font-medium text-[var(--primary)] hover:underline">
                          {c.customer.firstName} {c.customer.lastName}
                        </Link>
                        {c.contract && (
                          <p className="text-xs text-[var(--muted-foreground)]">{c.contract.tariffName}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--foreground)]">{c.user.name}</td>
                      <td className="px-4 py-3 text-sm font-medium text-[var(--foreground)]">
                        {c.expectedProviderCommission != null ? formatCurrency(Number(c.expectedProviderCommission)) : "–"}
                      </td>
                      <td className="px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                        {c.receivedProviderCommission != null ? formatCurrency(Number(c.receivedProviderCommission)) : "–"}
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-[var(--foreground)]">
                        {c.finalSalesCommission != null ? formatCurrency(Number(c.finalSalesCommission)) : "–"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium w-fit ${st.color}`}>
                          {st.icon}{st.label}
                        </span>
                        {c.adminNote && (
                          <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5 max-w-[120px] truncate">{c.adminNote}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--muted-foreground)] whitespace-nowrap">{formatDate(c.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {c.payoutStatus === "OFFEN" && (
                            <button onClick={() => setStatus(c.id, "FREIGEGEBEN")}
                              className="text-[10px] px-2 py-1 rounded bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-400 font-medium transition-colors">
                              Freigeben
                            </button>
                          )}
                          {c.payoutStatus === "FREIGEGEBEN" && (
                            <button onClick={() => setStatus(c.id, "AUSGEZAHLT")}
                              className="text-[10px] px-2 py-1 rounded bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 font-medium transition-colors">
                              Auszahlen
                            </button>
                          )}
                          {!["AUSGEZAHLT","STORNIERT"].includes(c.payoutStatus) && (
                            <button onClick={() => setStatus(c.id, "GESPERRT")}
                              className="text-[10px] px-2 py-1 rounded bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400 transition-colors">
                              Sperren
                            </button>
                          )}
                          {c.payoutStatus === "GESPERRT" && (
                            <button onClick={() => setStatus(c.id, "OFFEN")}
                              className="text-[10px] px-2 py-1 rounded bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-blue-100 hover:text-blue-600 transition-colors">
                              Entsperren
                            </button>
                          )}
                          <button
                            onClick={() => setEditNote({ id: c.id, note: c.adminNote || "" })}
                            className="text-[10px] px-2 py-1 rounded bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors">
                            Notiz
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Note dialog */}
      {editNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 w-80 shadow-xl space-y-3">
            <p className="font-semibold text-[var(--foreground)]">Admin-Notiz</p>
            <Input value={editNote.note} onChange={e => setEditNote(n => n ? { ...n, note: e.target.value } : n)}
              placeholder="Notiz eingeben..." autoFocus />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditNote(null)}>Abbrechen</Button>
              <Button size="sm" onClick={() => saveNote(editNote.id, editNote.note)}>Speichern</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
