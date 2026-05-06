"use client";

import { useEffect, useState, useCallback } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RefreshCw, Phone, Mail, MessageCircle, Users, FileText, StickyNote } from "lucide-react";
import Link from "next/link";

interface Interaction {
  id: string;
  type: string;
  summary: string;
  result: string | null;
  nextStep: string | null;
  createdAt: string;
  user: { id: string; name: string };
  customer: { id: string; firstName: string; lastName: string; phone: string | null };
}

interface Rep { id: string; name: string }

const typeConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  ANRUF:    { label: "Anruf",    icon: <Phone className="h-3.5 w-3.5" />,          color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  WHATSAPP: { label: "WhatsApp", icon: <MessageCircle className="h-3.5 w-3.5" />,  color: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
  EMAIL:    { label: "E-Mail",   icon: <Mail className="h-3.5 w-3.5" />,           color: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300" },
  MEETING:  { label: "Meeting",  icon: <Users className="h-3.5 w-3.5" />,          color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  NOTIZ:    { label: "Notiz",    icon: <StickyNote className="h-3.5 w-3.5" />,     color: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
};

const dayOptions = [
  { label: "Letzte 7 Tage",   value: "7"  },
  { label: "Letzte 14 Tage",  value: "14" },
  { label: "Letzte 30 Tage",  value: "30" },
  { label: "Letzte 90 Tage",  value: "90" },
];

export function AktivitaetenAdminView() {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [reps, setReps]                 = useState<Rep[]>([]);
  const [loading, setLoading]           = useState(true);
  const [filterRep, setFilterRep]       = useState("ALL");
  const [filterType, setFilterType]     = useState("ALL");
  const [filterDays, setFilterDays]     = useState("14");

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ days: filterDays });
    if (filterRep  !== "ALL") params.set("userId", filterRep);
    if (filterType !== "ALL") params.set("type",   filterType);
    const res = await fetch(`/api/admin/aktivitaeten?${params}`);
    setInteractions(await res.json());
    setLoading(false);
  }, [filterRep, filterType, filterDays]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetch("/api/admin/vertriebler").then(r => r.json()).then(setReps); }, []);

  // Gruppiert nach Datum
  const grouped = interactions.reduce<Record<string, Interaction[]>>((acc, i) => {
    const date = new Date(i.createdAt).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long" });
    if (!acc[date]) acc[date] = [];
    acc[date].push(i);
    return acc;
  }, {});

  // Zähler pro Typ
  const typeCounts = interactions.reduce<Record<string, number>>((acc, i) => {
    acc[i.type] = (acc[i.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* Type stats */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(typeConfig).map(([type, cfg]) => (
          <div key={type} className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full font-medium ${cfg.color}`}>
            {cfg.icon}{cfg.label}: <span className="font-bold">{typeCounts[type] || 0}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full font-medium bg-[var(--muted)] text-[var(--foreground)]">
          Gesamt: <span className="font-bold">{interactions.length}</span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center">
        <Select value={filterRep} onValueChange={setFilterRep}>
          <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="Vertriebler" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Alle Vertriebler</SelectItem>
            {reps.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Typ" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Alle Typen</SelectItem>
            {Object.entries(typeConfig).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterDays} onValueChange={setFilterDays}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {dayOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchData}>
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="py-16 text-center text-[var(--muted-foreground)] text-sm">Lade Aktivitäten...</div>
      ) : interactions.length === 0 ? (
        <div className="py-16 text-center text-[var(--muted-foreground)] text-sm">Keine Aktivitäten im gewählten Zeitraum</div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([date, items]) => (
            <div key={date}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">{date}</span>
                <div className="flex-1 h-px bg-[var(--border)]" />
                <span className="text-xs text-[var(--muted-foreground)]">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map(item => {
                  const cfg = typeConfig[item.type] || typeConfig.NOTIZ;
                  return (
                    <div key={item.id} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
                      <div className="flex items-start gap-3">
                        <span className={`flex-shrink-0 flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full ${cfg.color}`}>
                          {cfg.icon}{cfg.label}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <Link href={`/kunden/${item.customer.id}`}
                              className="text-sm font-semibold text-[var(--primary)] hover:underline">
                              {item.customer.firstName} {item.customer.lastName}
                            </Link>
                            <span className="text-xs text-[var(--muted-foreground)]">von {item.user.name}</span>
                            <span className="text-xs text-[var(--muted-foreground)] ml-auto">
                              {new Date(item.createdAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr
                            </span>
                          </div>
                          <p className="text-sm text-[var(--foreground)]">{item.summary}</p>
                          {item.result && (
                            <p className="text-xs text-[var(--muted-foreground)] mt-1">Ergebnis: {item.result}</p>
                          )}
                          {item.nextStep && (
                            <p className="text-xs text-[var(--primary)] mt-1">→ Nächster Schritt: {item.nextStep}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
