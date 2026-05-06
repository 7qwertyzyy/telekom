"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2, Clock, AlertTriangle, Plus, Search, X, User, Phone,
  Filter, RefreshCw, Trash2,
} from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  taskType: string;
  priority: string;
  status: string;
  dueDate: string | null;
  resultNote: string | null;
  autoCreated: boolean;
  customer: { id: string; firstName: string; lastName: string; phone: string | null } | null;
  assignedUser: { id: string; name: string } | null;
  contract: { id: string; tariffName: string } | null;
}

interface Rep {
  id: string;
  name: string;
  email: string;
}

interface CustomerResult {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
}

const taskTypeLabels: Record<string, string> = {
  ANRUF: "📞 Anruf", WHATSAPP: "💬 WhatsApp", EMAIL: "✉️ E-Mail",
  NACHFASSEN: "🔁 Nachfassen", ANGEBOT_SENDEN: "📄 Angebot",
  VERTRAG_PRUEFEN: "📋 Vertrag", PROVISION_PRUEFEN: "💶 Provision",
  DOKUMENT_NACHREICHEN: "📎 Dokument", SONSTIGES: "📌 Sonstiges",
};

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  OFFEN:       { label: "Offen",      color: "bg-blue-100 text-blue-700",   icon: <Clock className="h-3 w-3" /> },
  ERLEDIGT:    { label: "Erledigt",   color: "bg-green-100 text-green-700", icon: <CheckCircle2 className="h-3 w-3" /> },
  UEBERFAELLIG:{ label: "Überfällig", color: "bg-red-100 text-red-700",     icon: <AlertTriangle className="h-3 w-3" /> },
  VERSCHOBEN:  { label: "Verschoben", color: "bg-gray-100 text-gray-600",   icon: <Clock className="h-3 w-3" /> },
};

const priorityColor: Record<string, string> = {
  SEHR_HOCH: "border-l-red-500", HOCH: "border-l-orange-400",
  MITTEL: "border-l-blue-400",   NIEDRIG: "border-l-gray-300",
};

export function AufgabenAdminView() {
  const [tasks, setTasks]           = useState<Task[]>([]);
  const [reps, setReps]             = useState<Rep[]>([]);
  const [loading, setLoading]       = useState(true);
  const [filterRep, setFilterRep]   = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [search, setSearch]         = useState("");
  const [showNew, setShowNew]       = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterRep    !== "ALL") params.set("userId",   filterRep);
    if (filterStatus !== "ALL") params.set("status",   filterStatus);
    if (filterType   !== "ALL") params.set("taskType", filterType);
    const res = await fetch(`/api/admin/aufgaben?${params}`);
    setTasks(await res.json());
    setLoading(false);
  }, [filterRep, filterStatus, filterType]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  useEffect(() => {
    fetch("/api/admin/vertriebler").then(r => r.json()).then(setReps);
  }, []);

  async function completeTask(id: string) {
    await fetch(`/api/aufgaben/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ERLEDIGT" }),
    });
    fetchTasks();
  }

  async function deleteTask(id: string) {
    await fetch(`/api/aufgaben/${id}`, { method: "DELETE" });
    fetchTasks();
  }

  const visible = tasks.filter(t => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      `${t.customer?.firstName} ${t.customer?.lastName}`.toLowerCase().includes(q) ||
      t.assignedUser?.name.toLowerCase().includes(q)
    );
  });

  const openCount     = tasks.filter(t => t.status === "OFFEN").length;
  const overdueCount  = tasks.filter(t => t.status === "UEBERFAELLIG").length;
  const doneCount     = tasks.filter(t => t.status === "ERLEDIGT").length;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Offen",      count: openCount,    color: "text-blue-600"  },
          { label: "Überfällig", count: overdueCount, color: "text-red-600"   },
          { label: "Erledigt",   count: doneCount,    color: "text-green-600" },
        ].map(s => (
          <div key={s.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
            <p className="text-xs text-[var(--muted-foreground)]">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap gap-2 items-center flex-1">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
            <Input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Suchen..." className="pl-8 h-8 w-48 text-sm" />
          </div>
          <Select value={filterRep} onValueChange={setFilterRep}>
            <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="Vertriebler" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Alle Vertriebler</SelectItem>
              {reps.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Alle Status</SelectItem>
              <SelectItem value="OFFEN">Offen</SelectItem>
              <SelectItem value="UEBERFAELLIG">Überfällig</SelectItem>
              <SelectItem value="ERLEDIGT">Erledigt</SelectItem>
              <SelectItem value="VERSCHOBEN">Verschoben</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Typ" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Alle Typen</SelectItem>
              {Object.entries(taskTypeLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchTasks}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
        <Button size="sm" className="h-8 gap-1.5" onClick={() => setShowNew(true)}>
          <Plus className="h-3.5 w-3.5" /> Aufgabe zuweisen
        </Button>
      </div>

      <p className="text-xs text-[var(--muted-foreground)]">{visible.length} Aufgaben</p>

      {/* Task list */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-[var(--muted-foreground)] text-sm">Lade Aufgaben...</div>
        ) : visible.length === 0 ? (
          <div className="py-12 text-center text-[var(--muted-foreground)] text-sm">Keine Aufgaben gefunden</div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {visible.map(task => {
              const st = statusConfig[task.status] || statusConfig.OFFEN;
              const pr = priorityColor[task.priority] || "border-l-gray-300";
              return (
                <div key={task.id} className={`flex items-center gap-3 px-4 py-3 border-l-4 ${pr} hover:bg-[var(--muted)] transition-colors`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-[var(--foreground)] truncate">{task.title}</span>
                      <span className="text-[10px] text-[var(--muted-foreground)]">{taskTypeLabels[task.taskType] || task.taskType}</span>
                      {task.autoCreated && (
                        <span className="text-[9px] bg-[var(--muted)] text-[var(--muted-foreground)] px-1.5 py-0.5 rounded-full">Auto</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      {task.customer && (
                        <Link href={`/kunden/${task.customer.id}`}
                          className="flex items-center gap-1 text-xs text-[var(--primary)] hover:underline">
                          <User className="h-3 w-3" />
                          {task.customer.firstName} {task.customer.lastName}
                        </Link>
                      )}
                      {task.assignedUser && (
                        <span className="text-xs text-[var(--muted-foreground)]">→ {task.assignedUser.name}</span>
                      )}
                      {task.dueDate && (
                        <span className={`flex items-center gap-0.5 text-xs ${task.status === "UEBERFAELLIG" ? "text-red-500 font-medium" : "text-[var(--muted-foreground)]"}`}>
                          <Clock className="h-3 w-3" />{formatDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${st.color}`}>
                      {st.icon}{st.label}
                    </span>
                    {task.status !== "ERLEDIGT" && (
                      <button onClick={() => completeTask(task.id)}
                        className="text-[var(--muted-foreground)] hover:text-green-600 transition-colors"
                        title="Als erledigt markieren">
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => deleteTask(task.id)}
                      className="text-[var(--muted-foreground)] hover:text-red-500 transition-colors"
                      title="Löschen">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showNew && (
        <NewTaskDialog
          reps={reps}
          onClose={() => setShowNew(false)}
          onSaved={() => { setShowNew(false); fetchTasks(); }}
        />
      )}
    </div>
  );
}

// ── Neue Aufgabe Dialog ───────────────────────────────────────────────────
function NewTaskDialog({ reps, onClose, onSaved }: {
  reps: Rep[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: "", taskType: "ANRUF", priority: "MITTEL",
    assignedUserId: "", dueDate: "", resultNote: "",
  });
  const [customerSearch, setCustomerSearch]   = useState("");
  const [customerResults, setCustomerResults] = useState<CustomerResult[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    if (!customerSearch.trim()) { setCustomerResults([]); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/kunden?search=${encodeURIComponent(customerSearch)}&limit=6`);
      const d = await res.json();
      setCustomerResults(d.customers || []);
    }, 300);
    return () => clearTimeout(t);
  }, [customerSearch]);

  async function handleSave() {
    if (!form.title || !form.assignedUserId || !selectedCustomer) {
      setError("Titel, Vertriebler und Kunde sind Pflicht");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch("/api/admin/aufgaben", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, customerId: selectedCustomer.id }),
    });
    if (!res.ok) { setError("Fehler beim Erstellen"); setLoading(false); return; }
    onSaved();
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Aufgabe zuweisen</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Titel *</Label>
            <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="z.B. Kunden anrufen wegen Verlängerung" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Vertriebler *</Label>
              <Select value={form.assignedUserId} onValueChange={v => setForm(p => ({ ...p, assignedUserId: v }))}>
                <SelectTrigger><SelectValue placeholder="Auswählen..." /></SelectTrigger>
                <SelectContent>
                  {reps.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Typ</Label>
              <Select value={form.taskType} onValueChange={v => setForm(p => ({ ...p, taskType: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(taskTypeLabels).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Kundensuche */}
          <div className="space-y-1.5">
            <Label>Kunde *</Label>
            {selectedCustomer ? (
              <div className="flex items-center justify-between rounded-lg border border-[var(--primary)] bg-[var(--secondary)] px-3 py-2">
                <span className="text-sm font-medium">{selectedCustomer.firstName} {selectedCustomer.lastName}</span>
                <button onClick={() => setSelectedCustomer(null)}><X className="h-4 w-4 text-[var(--muted-foreground)]" /></button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                <Input value={customerSearch} onChange={e => setCustomerSearch(e.target.value)}
                  placeholder="Kunden suchen..." className="pl-8" />
                {customerResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-lg z-50 overflow-hidden">
                    {customerResults.map(c => (
                      <button key={c.id}
                        onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); setCustomerResults([]); }}
                        className="flex w-full items-center gap-3 px-4 py-2 hover:bg-[var(--muted)] text-left border-b border-[var(--border)] last:border-0">
                        <div>
                          <p className="text-sm font-medium">{c.firstName} {c.lastName}</p>
                          {c.phone && <p className="text-xs text-[var(--muted-foreground)]">{c.phone}</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priorität</Label>
              <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SEHR_HOCH">Sehr hoch</SelectItem>
                  <SelectItem value="HOCH">Hoch</SelectItem>
                  <SelectItem value="MITTEL">Mittel</SelectItem>
                  <SelectItem value="NIEDRIG">Niedrig</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Fällig am</Label>
              <Input type="date" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notiz (optional)</Label>
            <Input value={form.resultNote} onChange={e => setForm(p => ({ ...p, resultNote: e.target.value }))} placeholder="Interne Anmerkung..." />
          </div>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Speichern..." : "Aufgabe zuweisen"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
