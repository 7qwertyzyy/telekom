"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Plus, Phone, ChevronLeft, ChevronRight, Trophy,
  TrendingUp, Target, CircleDollarSign,
  AlertTriangle, Search, X, User, Percent, Calendar, Brain,
  FileText, CheckCircle2, XCircle, Clock, ThumbsUp, ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency, opportunityTypeLabels, formatDate } from "@/lib/utils";

interface OfferSnippet {
  id: string;
  productName: string;
  tariffName: string | null;
  monthlyPrice: number | null;
  oneTimePayment: number | null;
  expectedCommission: number | null;
  status: string;
  followUpDate: string | null;
}

interface Opportunity {
  id: string;
  type: string;
  status: string;
  priority: string;
  estimatedRevenue: number | null;
  expectedCommission: number | null;
  probability: number;
  nextActionDate: string | null;
  notes: string | null;
  customer: { id: string; firstName: string; lastName: string; phone: string | null; aiLeadScore: number | null };
  assignedUser: { name: string } | null;
  offers: OfferSnippet[];
}

interface CustomerResult {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  status: string;
}

const STAGES = [
  { status: "NEU",                label: "Neu",        short: "Neu",        headerBg: "bg-slate-100  dark:bg-slate-800/40",   dot: "bg-slate-400",   badge: "bg-slate-100 text-slate-700" },
  { status: "KONTAKTIERT",        label: "Kontaktiert",short: "Kontakt",    headerBg: "bg-blue-100   dark:bg-blue-900/30",    dot: "bg-blue-500",    badge: "bg-blue-100 text-blue-700" },
  { status: "ANGEBOT_ERSTELLT",   label: "Angebot",    short: "Angebot",    headerBg: "bg-violet-100 dark:bg-violet-900/30",  dot: "bg-violet-500",  badge: "bg-violet-100 text-violet-700" },
  { status: "WARTET_AUF_ANTWORT", label: "Wartet",     short: "Wartet",     headerBg: "bg-amber-100  dark:bg-amber-900/30",   dot: "bg-amber-500",   badge: "bg-amber-100 text-amber-700" },
  { status: "NACHFASSEN_NOETIG",  label: "Nachfassen", short: "Nachfassen", headerBg: "bg-orange-100 dark:bg-orange-900/30",  dot: "bg-orange-500",  badge: "bg-orange-100 text-orange-700" },
  { status: "GEWONNEN",           label: "Gewonnen",   short: "Gewonnen",   headerBg: "bg-emerald-100 dark:bg-emerald-900/30",dot: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-700" },
  { status: "VERLOREN",           label: "Verloren",   short: "Verloren",   headerBg: "bg-red-100    dark:bg-red-900/30",     dot: "bg-red-400",     badge: "bg-red-100 text-red-600" },
];

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
  SEHR_HOCH: { color: "border-l-red-500",    label: "Sehr hoch" },
  HOCH:      { color: "border-l-orange-400", label: "Hoch" },
  MITTEL:    { color: "border-l-blue-400",   label: "Mittel" },
  NIEDRIG:   { color: "border-l-gray-300",   label: "Niedrig" },
};

const OFFER_STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  GESENDET:          { label: "Gesendet",      color: "bg-blue-100 text-blue-700",    icon: <FileText className="h-2.5 w-2.5" /> },
  INTERESSIERT:      { label: "Interessiert",  color: "bg-purple-100 text-purple-700",icon: <ThumbsUp className="h-2.5 w-2.5" /> },
  WARTET_AUF_ANTWORT:{ label: "Wartet",        color: "bg-amber-100 text-amber-700",  icon: <Clock className="h-2.5 w-2.5" /> },
  ANGENOMMEN:        { label: "Angenommen",    color: "bg-green-100 text-green-700",  icon: <CheckCircle2 className="h-2.5 w-2.5" /> },
  ABGELEHNT:         { label: "Abgelehnt",     color: "bg-red-100 text-red-600",      icon: <XCircle className="h-2.5 w-2.5" /> },
  ABGELAUFEN:        { label: "Abgelaufen",    color: "bg-gray-100 text-gray-400",    icon: <Clock className="h-2.5 w-2.5" /> },
};

const OPPORTUNITY_TYPES = [
  "VERTRAGSVERLAENGERUNG","NEUVERTRAG","GLASFASER","FESTNETZ","MAGENTA_TV",
  "ZUSATZKARTE","GERAETEVERKAUF","ZUBEHOERVERKAUF","VERSICHERUNG",
  "BUSINESS_TARIF","TARIFWECHSEL","WINBACK","EMPFEHLUNG","SONSTIGER_UPSELL",
];

function daysFromNow(dateStr: string | null): number | null {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
}

function NextActionBadge({ date }: { date: string | null }) {
  const days = daysFromNow(date);
  if (days === null) return null;
  if (days < 0) return <span className="flex items-center gap-0.5 text-[10px] font-semibold text-red-500"><AlertTriangle className="h-2.5 w-2.5" />{Math.abs(days)}T</span>;
  if (days === 0) return <span className="flex items-center gap-0.5 text-[10px] font-semibold text-orange-500"><Calendar className="h-2.5 w-2.5" />Heute</span>;
  return <span className="flex items-center gap-0.5 text-[10px] text-[var(--muted-foreground)]"><Calendar className="h-2.5 w-2.5" />+{days}T</span>;
}

// ── Haupt-Komponente ───────────────────────────────────────────────────────
export function PipelineBoard({ userRole, userId }: { userRole: string; userId: string }) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewDeal, setShowNewDeal] = useState(false);
  const [filterPriority, setFilterPriority] = useState("ALL");
  const [customerSearch, setCustomerSearch] = useState("");
  const [offerDialog, setOfferDialog] = useState<{ oppId: string; customerId: string; customerName: string } | null>(null);
  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  const searchTerm = customerSearch.toLowerCase().trim();
  const matchedIds = searchTerm
    ? new Set(opportunities.filter(o => `${o.customer.firstName} ${o.customer.lastName}`.toLowerCase().includes(searchTerm)).map(o => o.id))
    : new Set<string>();

  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, scrollLeft: 0 });

  useEffect(() => {
    if (!searchTerm || !boardRef.current) return;
    const first = opportunities.find(o => `${o.customer.firstName} ${o.customer.lastName}`.toLowerCase().includes(searchTerm));
    if (!first) return;
    const ci = STAGES.findIndex(s => s.status === first.status);
    if (ci >= 0) boardRef.current.scrollTo({ left: ci * (216 + 8), behavior: "smooth" });
  }, [searchTerm, opportunities]);

  function onDragStart(e: React.MouseEvent) {
    if (!boardRef.current) return;
    drag.current = { active: true, startX: e.pageX, scrollLeft: boardRef.current.scrollLeft };
    boardRef.current.style.cursor = "grabbing";
    boardRef.current.style.userSelect = "none";
  }
  function onDragMove(e: React.MouseEvent) {
    if (!drag.current.active || !boardRef.current) return;
    boardRef.current.scrollLeft = drag.current.scrollLeft - (e.pageX - drag.current.startX);
  }
  function onDragEnd() {
    drag.current.active = false;
    if (boardRef.current) { boardRef.current.style.cursor = "grab"; boardRef.current.style.userSelect = ""; }
  }
  function onDragClick(e: React.MouseEvent) {
    if (Math.abs(boardRef.current!.scrollLeft - drag.current.scrollLeft) > 4) { e.preventDefault(); e.stopPropagation(); }
  }

  async function fetchOpportunities() {
    const res = await fetch("/api/opportunities");
    const data = await res.json();
    setOpportunities(Array.isArray(data) ? data : []);
    setLoading(false);
  }
  useEffect(() => { fetchOpportunities(); }, []);

  async function moveOpportunity(id: string, newStatus: string) {
    setOpportunities(prev => prev.map(o => o.id === id ? { ...o, status: newStatus } : o));
    try {
      await fetch(`/api/opportunities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch { fetchOpportunities(); }
  }

  async function updateOfferStatus(offerId: string, oppId: string, newStatus: string) {
    // Optimistic update
    setOpportunities(prev => prev.map(o => {
      if (o.id !== oppId) return o;
      const newStageMap: Record<string, string> = {
        ANGENOMMEN: "GEWONNEN",
        ABGELEHNT: "VERLOREN",
        INTERESSIERT: "WARTET_AUF_ANTWORT",
        WARTET_AUF_ANTWORT: "NACHFASSEN_NOETIG",
      };
      return {
        ...o,
        status: newStageMap[newStatus] || o.status,
        offers: o.offers.map(of => of.id === offerId ? { ...of, status: newStatus } : of),
      };
    }));
    await fetch(`/api/angebote/${offerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    await fetchOpportunities();
  }

  const filtered = filterPriority === "ALL" ? opportunities : opportunities.filter(o => o.priority === filterPriority);
  const active = opportunities.filter(o => !["GEWONNEN","VERLOREN","STORNIERT"].includes(o.status));
  const won = opportunities.filter(o => o.status === "GEWONNEN");
  const lost = opportunities.filter(o => o.status === "VERLOREN");
  const pipelineValue = active.reduce((s, o) => s + Number(o.estimatedRevenue || 0), 0);
  const wonValue = won.reduce((s, o) => s + Number(o.estimatedRevenue || 0), 0);
  const totalClosed = won.length + lost.length;
  const winRate = totalClosed > 0 ? Math.round((won.length / totalClosed) * 100) : 0;
  const weightedValue = active.reduce((s, o) => s + Number(o.estimatedRevenue || 0) * (o.probability / 100), 0);

  return (
    <div className="flex flex-col gap-2 h-[calc(100vh-7rem)]">
      {/* ── Top-Leiste ── */}
      <div className="flex-shrink-0 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 flex-1 min-w-0">
            <KpiInline icon={<CircleDollarSign className="h-3.5 w-3.5 text-emerald-500" />} label="Pipeline" value={formatCurrency(pipelineValue)} />
            <KpiInline icon={<Target className="h-3.5 w-3.5 text-blue-500" />} label="Gewichtet" value={formatCurrency(weightedValue)} />
            <KpiInline icon={<Trophy className="h-3.5 w-3.5 text-amber-500" />} label="Gewonnen" value={formatCurrency(wonValue)} />
            <KpiInline icon={<Percent className="h-3.5 w-3.5 text-violet-500" />} label="Win-Rate" value={`${winRate}%`} highlight={winRate >= 50} />
            <span className="text-xs text-[var(--muted-foreground)] hidden lg:block">{active.length} aktiv · {won.length} gewonnen · {lost.length} verloren</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[var(--muted-foreground)]" />
              <input value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} placeholder="Kunde suchen..."
                className="h-7 w-40 rounded-md border border-[var(--border)] bg-[var(--background)] pl-6 pr-6 text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] outline-none focus:ring-1 focus:ring-[var(--primary)]" />
              {customerSearch && (
                <button onClick={() => setCustomerSearch("")} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="h-7 w-32 text-xs"><SelectValue placeholder="Priorität" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Alle Prioritäten</SelectItem>
                <SelectItem value="SEHR_HOCH">Sehr hoch</SelectItem>
                <SelectItem value="HOCH">Hoch</SelectItem>
                <SelectItem value="MITTEL">Mittel</SelectItem>
                <SelectItem value="NIEDRIG">Niedrig</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" className="h-7 gap-1 text-xs px-2.5" onClick={() => setShowNewDeal(true)}>
              <Plus className="h-3 w-3" /> Neuer Deal
            </Button>
          </div>
        </div>
      </div>

      {/* ── Kanban Board ── */}
      <div ref={boardRef} className="flex-1 min-h-0 flex gap-2 overflow-x-auto overflow-y-hidden no-scrollbar cursor-grab"
        onMouseDown={onDragStart} onMouseMove={onDragMove} onMouseUp={onDragEnd} onMouseLeave={onDragEnd} onClick={onDragClick}>
        {STAGES.map((stage) => {
          const items = filtered.filter(o => o.status === stage.status);
          const stageIndex = STAGES.findIndex(s => s.status === stage.status);
          const colValue = items.reduce((s, o) => s + Number(o.estimatedRevenue || 0), 0);
          return (
            <div key={stage.status} className="flex w-[13.5rem] flex-shrink-0 flex-col min-h-0">
              <div className={`rounded-t-xl px-2.5 py-2 border border-b-0 border-[var(--border)] ${stage.headerBg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${stage.dot}`} />
                    <h3 className="text-[11px] font-bold text-gray-800 dark:text-gray-100 truncate">{stage.label}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    {colValue > 0 && <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300">{formatCurrency(colValue)}</span>}
                    <span className="rounded-full bg-white/70 dark:bg-black/30 px-1.5 py-0.5 text-[10px] font-bold text-gray-700 dark:text-gray-200">{items.length}</span>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar rounded-b-xl border border-t-0 border-[var(--border)] bg-[var(--background)] p-1.5 space-y-1.5">
                {loading ? (<><SkeletonCard /><SkeletonCard /></>) : items.length === 0 ? (
                  <div className="py-6 text-center"><div className="text-xl mb-1 opacity-20">📭</div><p className="text-[10px] text-[var(--muted-foreground)]">Keine Deals</p></div>
                ) : items.map((opp) => (
                  <DealCard
                    key={opp.id} opp={opp} stageIndex={stageIndex} stages={STAGES}
                    onMove={moveOpportunity} isAdmin={isAdmin}
                    isHighlighted={matchedIds.size > 0 && matchedIds.has(opp.id)}
                    isDimmed={matchedIds.size > 0 && !matchedIds.has(opp.id)}
                    onCreateOffer={() => setOfferDialog({ oppId: opp.id, customerId: opp.customer.id, customerName: `${opp.customer.firstName} ${opp.customer.lastName}` })}
                    onOfferStatusChange={(offerId, newStatus) => updateOfferStatus(offerId, opp.id, newStatus)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {showNewDeal && (
        <NewDealDialog onClose={() => setShowNewDeal(false)} onSaved={() => { setShowNewDeal(false); fetchOpportunities(); }} />
      )}

      {offerDialog && (
        <PipelineOfferDialog
          oppId={offerDialog.oppId}
          customerId={offerDialog.customerId}
          customerName={offerDialog.customerName}
          onClose={() => setOfferDialog(null)}
          onSaved={() => { setOfferDialog(null); fetchOpportunities(); }}
        />
      )}
    </div>
  );
}

// ── Inline KPI ─────────────────────────────────────────────────────────────
function KpiInline({ icon, label, value, highlight }: { icon: React.ReactNode; label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <div>
        <p className="text-[10px] text-[var(--muted-foreground)] leading-none">{label}</p>
        <p className={`text-sm font-bold leading-tight ${highlight ? "text-emerald-500" : "text-[var(--foreground)]"}`}>{value}</p>
      </div>
    </div>
  );
}

// ── Offer Status Chip (inline dropdown) ────────────────────────────────────
function OfferStatusChip({ offer, onStatusChange }: { offer: OfferSnippet; onStatusChange: (id: string, status: string) => void }) {
  const [open, setOpen] = useState(false);
  const cfg = OFFER_STATUS_CONFIG[offer.status] || OFFER_STATUS_CONFIG.GESENDET;
  const isTerminal = offer.status === "ANGENOMMEN" || offer.status === "ABGELEHNT" || offer.status === "ABGELAUFEN";
  const nextStatuses = ["INTERESSIERT", "WARTET_AUF_ANTWORT", "ANGENOMMEN", "ABGELEHNT"].filter(s => s !== offer.status);

  return (
    <div className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); if (!isTerminal) setOpen(v => !v); }}
        className={`flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${cfg.color} ${!isTerminal ? "cursor-pointer hover:opacity-80" : "cursor-default"}`}
      >
        {cfg.icon}
        {cfg.label}
        {!isTerminal && <ChevronDown className="h-2 w-2 ml-0.5" />}
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-lg overflow-hidden min-w-[120px]">
          {nextStatuses.map(s => {
            const c = OFFER_STATUS_CONFIG[s];
            return (
              <button key={s} onClick={(e) => { e.stopPropagation(); setOpen(false); onStatusChange(offer.id, s); }}
                className={`flex w-full items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-medium hover:bg-[var(--muted)] ${c.color.replace(/bg-\S+/, "").trim()}`}>
                {c.icon} {c.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Deal-Karte ────────────────────────────────────────────────────────────
function DealCard({ opp, stageIndex, stages, onMove, isAdmin, isHighlighted, isDimmed, onCreateOffer, onOfferStatusChange }: {
  opp: Opportunity; stageIndex: number; stages: typeof STAGES;
  onMove: (id: string, status: string) => void; isAdmin: boolean;
  isHighlighted?: boolean; isDimmed?: boolean;
  onCreateOffer: () => void;
  onOfferStatusChange: (offerId: string, status: string) => void;
}) {
  const prio = PRIORITY_CONFIG[opp.priority] || PRIORITY_CONFIG.MITTEL;
  const prevStage = stageIndex > 0 ? stages[stageIndex - 1] : null;
  const nextStage = stageIndex < stages.length - 1 ? stages[stageIndex + 1] : null;
  const isTerminal = opp.status === "GEWONNEN" || opp.status === "VERLOREN";
  const latestOffer = opp.offers[0] ?? null;
  const hasActiveOffer = latestOffer && !["ANGENOMMEN","ABGELEHNT","ABGELAUFEN"].includes(latestOffer.status);

  return (
    <div className={`bg-[var(--card)] rounded-lg border border-[var(--border)] border-l-4 ${prio.color} transition-all
      ${isHighlighted ? "shadow-[0_0_0_2px_var(--primary),0_0_10px_var(--primary)] scale-[1.02]" : isDimmed ? "opacity-30" : "shadow-sm hover:shadow-md"}`}>
      <div className="p-2">
        {/* Top row */}
        <div className="flex items-center justify-between mb-1">
          <span className={`text-[9px] font-semibold px-1 py-0.5 rounded-full ${
            opp.priority === "SEHR_HOCH" ? "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400" :
            opp.priority === "HOCH"      ? "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400" :
            opp.priority === "MITTEL"    ? "bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400" :
            "bg-[var(--muted)] text-[var(--muted-foreground)]"
          }`}>{prio.label}</span>
          <NextActionBadge date={opp.nextActionDate} />
        </div>

        {/* Customer */}
        <div className="flex items-center justify-between gap-1">
          <Link href={`/kunden/${opp.customer.id}`}
            className="block text-xs font-bold text-[var(--foreground)] hover:text-[var(--primary)] leading-tight truncate">
            {opp.customer.firstName} {opp.customer.lastName}
          </Link>
          {opp.customer.aiLeadScore != null && (
            <span className={`flex-shrink-0 flex items-center gap-0.5 text-[9px] font-bold px-1 py-0.5 rounded ${
              opp.customer.aiLeadScore >= 70 ? "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400" :
              opp.customer.aiLeadScore >= 50 ? "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400" :
              "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
            }`}><Brain className="h-2 w-2" />{opp.customer.aiLeadScore}</span>
          )}
        </div>

        <p className="text-[10px] text-[var(--muted-foreground)] truncate mt-0.5">{opportunityTypeLabels[opp.type] || opp.type}</p>

        {/* Revenue + Phone */}
        <div className="flex items-center justify-between mt-1.5">
          {opp.estimatedRevenue != null ? (
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(opp.estimatedRevenue)}</span>
          ) : <span className="text-[10px] text-[var(--muted-foreground)]">–</span>}
          {opp.customer.phone && (
            <a href={`tel:${opp.customer.phone}`} onClick={e => e.stopPropagation()}
              className="flex items-center gap-0.5 text-[9px] text-[var(--muted-foreground)] hover:text-[var(--primary)]">
              <Phone className="h-2 w-2" />{opp.customer.phone}
            </a>
          )}
        </div>

        {/* Probability bar */}
        <div className="mt-1.5 flex items-center gap-1">
          <div className="flex-1 h-1 rounded-full bg-[var(--border)] overflow-hidden">
            <div className={`h-full rounded-full ${opp.probability >= 75 ? "bg-emerald-500" : opp.probability >= 50 ? "bg-blue-500" : opp.probability >= 25 ? "bg-amber-400" : "bg-red-400"}`}
              style={{ width: `${opp.probability}%` }} />
          </div>
          <span className="text-[9px] text-[var(--muted-foreground)] w-6 text-right">{opp.probability}%</span>
        </div>

        {isAdmin && opp.assignedUser && (
          <p className="mt-1 flex items-center gap-0.5 text-[9px] text-[var(--muted-foreground)]">
            <User className="h-2 w-2" />{opp.assignedUser.name}
          </p>
        )}

        {/* ── Angebot-Bereich ── */}
        {!isTerminal && (
          <div className="mt-1.5 pt-1.5 border-t border-[var(--border)]">
            {latestOffer ? (
              <div className="space-y-1">
                {/* Offer info */}
                <div className="rounded-md bg-violet-50 dark:bg-violet-900/20 px-2 py-1.5">
                  <p className="text-[10px] font-semibold text-violet-800 dark:text-violet-300 truncate">{latestOffer.productName}</p>
                  <div className="flex items-center justify-between mt-0.5">
                    {latestOffer.monthlyPrice != null ? (
                      <span className="text-[9px] text-violet-600 dark:text-violet-400 font-medium">{formatCurrency(latestOffer.monthlyPrice)}/Mo.</span>
                    ) : <span />}
                    {latestOffer.followUpDate && (
                      <span className="text-[9px] text-violet-500">📅 {formatDate(latestOffer.followUpDate)}</span>
                    )}
                  </div>
                </div>
                {/* Status chip + add new */}
                <div className="flex items-center justify-between">
                  <OfferStatusChip offer={latestOffer} onStatusChange={onOfferStatusChange} />
                  {hasActiveOffer && (
                    <button onClick={(e) => { e.stopPropagation(); onCreateOffer(); }}
                      className="text-[9px] text-[var(--muted-foreground)] hover:text-[var(--primary)] flex items-center gap-0.5">
                      <Plus className="h-2.5 w-2.5" />neu
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button onClick={(e) => { e.stopPropagation(); onCreateOffer(); }}
                className="flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-violet-300 dark:border-violet-700 py-1 text-[10px] text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-900/20 hover:border-violet-400 transition-colors">
                <Plus className="h-3 w-3" /> Angebot erstellen
              </button>
            )}
          </div>
        )}

        {/* Move controls */}
        {!isTerminal && (
          <div className="mt-1.5 pt-1 border-t border-[var(--border)] flex items-center justify-between">
            {prevStage ? (
              <button onClick={() => onMove(opp.id, prevStage.status)}
                className="flex items-center gap-0.5 text-[9px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] rounded px-1 py-0.5 transition-colors">
                <ChevronLeft className="h-2.5 w-2.5" /><span className="max-w-[44px] truncate">{prevStage.short}</span>
              </button>
            ) : <span />}
            {nextStage ? (
              <button onClick={() => onMove(opp.id, nextStage.status)}
                className={`flex items-center gap-0.5 text-[9px] font-medium rounded px-1 py-0.5 transition-colors ${
                  nextStage.status === "GEWONNEN" ? "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30" : "text-[var(--primary)] hover:bg-[var(--muted)]"
                }`}>
                <span className="max-w-[44px] truncate">{nextStage.short}</span><ChevronRight className="h-2.5 w-2.5" />
              </button>
            ) : <span />}
          </div>
        )}

        {opp.status === "VERLOREN" && (
          <div className="mt-1.5 pt-1 border-t border-[var(--border)]">
            <button onClick={() => onMove(opp.id, "NEU")} className="text-[9px] text-[var(--primary)] hover:underline">Reaktivieren →</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-2 animate-pulse">
      <div className="h-2 bg-[var(--muted)] rounded w-1/2 mb-1.5" />
      <div className="h-2.5 bg-[var(--muted)] rounded w-3/4 mb-1" />
      <div className="h-2 bg-[var(--border)] rounded w-2/3" />
    </div>
  );
}

// ── Pipeline Offer Dialog (kompakt) ───────────────────────────────────────
function PipelineOfferDialog({ oppId, customerId, customerName, onClose, onSaved }: {
  oppId: string; customerId: string; customerName: string; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({ productName: "", tariffName: "", monthlyPrice: "", oneTimePayment: "", expectedCommission: "", followUpDate: "", notes: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (!form.productName) { setError("Produktname ist Pflicht"); return; }
    setLoading(true);
    const res = await fetch("/api/angebote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId,
        opportunityId: oppId,
        productName: form.productName,
        tariffName: form.tariffName || null,
        monthlyPrice: form.monthlyPrice || null,
        oneTimePayment: form.oneTimePayment || null,
        expectedCommission: form.expectedCommission || null,
        followUpDate: form.followUpDate || null,
        notes: form.notes || null,
      }),
    });
    if (!res.ok) { setError((await res.json()).error || "Fehler"); setLoading(false); return; }
    onSaved();
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-violet-500" /> Angebot erstellen
          </DialogTitle>
          <p className="text-sm text-[var(--muted-foreground)]">Kunde: <span className="font-medium text-[var(--foreground)]">{customerName}</span></p>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label>Produkt / Tarif *</Label>
            <Input className="mt-1" placeholder="z.B. MagentaMobil S, Glasfaser 250"
              value={form.productName} onChange={e => setForm(p => ({ ...p, productName: e.target.value }))} />
          </div>
          <div>
            <Label>Tarifbezeichnung (optional)</Label>
            <Input className="mt-1" placeholder="z.B. Young-Tarif, MagentaEins"
              value={form.tariffName} onChange={e => setForm(p => ({ ...p, tariffName: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Monatl. Preis (€)</Label>
              <Input className="mt-1" type="number" step="0.01" placeholder="39.99"
                value={form.monthlyPrice} onChange={e => setForm(p => ({ ...p, monthlyPrice: e.target.value }))} />
            </div>
            <div>
              <Label>Einmalig (€)</Label>
              <Input className="mt-1" type="number" step="0.01" placeholder="0.00"
                value={form.oneTimePayment} onChange={e => setForm(p => ({ ...p, oneTimePayment: e.target.value }))} />
            </div>
            <div>
              <Label>Erw. Provision (€)</Label>
              <Input className="mt-1" type="number" step="0.01" placeholder="80.00"
                value={form.expectedCommission} onChange={e => setForm(p => ({ ...p, expectedCommission: e.target.value }))} />
            </div>
            <div>
              <Label>Nachfassen am</Label>
              <Input className="mt-1" type="date"
                value={form.followUpDate} onChange={e => setForm(p => ({ ...p, followUpDate: e.target.value }))} />
            </div>
          </div>
          <div>
            <Label>Notizen (optional)</Label>
            <Textarea className="mt-1" rows={2} placeholder="Kundenhinweise, Sonderkonditionen..."
              value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading || !form.productName}>
            {loading ? "Erstelle..." : "Angebot erstellen & Deal verschieben"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Neuer Deal Dialog ─────────────────────────────────────────────────────
function NewDealDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState<CustomerResult[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResult | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({ type: "VERTRAGSVERLAENGERUNG", priority: "MITTEL", probability: "50", estimatedRevenue: "", expectedCommission: "", nextActionDate: "", notes: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (!customerSearch.trim()) { setCustomerResults([]); setSearchOpen(false); return; }
    searchTimer.current = setTimeout(async () => {
      const res = await fetch(`/api/kunden?search=${encodeURIComponent(customerSearch)}&limit=6`);
      const data = await res.json();
      setCustomerResults(data.customers || []);
      setSearchOpen(true);
    }, 300);
  }, [customerSearch]);

  useEffect(() => {
    function handleClick(e: MouseEvent) { if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false); }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleSave() {
    if (!selectedCustomer) { setError("Bitte einen Kunden auswählen"); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomer.id,
          type: form.type, priority: form.priority,
          probability: parseInt(form.probability) || 50,
          estimatedRevenue: form.estimatedRevenue || null,
          expectedCommission: form.expectedCommission || null,
          nextActionDate: form.nextActionDate ? new Date(form.nextActionDate).toISOString() : null,
          notes: form.notes || null,
          status: "NEU",
        }),
      });
      if (!res.ok) { setError((await res.json()).error || "Fehler"); return; }
      onSaved();
    } catch { setError("Netzwerkfehler."); } finally { setLoading(false); }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-[var(--primary)]" /> Neuer Deal</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Kunde *</Label>
            {selectedCustomer ? (
              <div className="flex items-center justify-between rounded-lg border border-[var(--primary)] bg-[var(--secondary)] px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-[var(--primary)] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {selectedCustomer.firstName.charAt(0)}{selectedCustomer.lastName.charAt(0)}
                  </div>
                  <span className="text-sm font-medium">{selectedCustomer.firstName} {selectedCustomer.lastName}</span>
                  {selectedCustomer.phone && <span className="text-xs text-[var(--muted-foreground)]">{selectedCustomer.phone}</span>}
                </div>
                <button onClick={() => setSelectedCustomer(null)}><X className="h-4 w-4 text-[var(--muted-foreground)]" /></button>
              </div>
            ) : (
              <div ref={searchRef} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted-foreground)]" />
                <Input value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} placeholder="Name, Telefon oder E-Mail..." className="pl-9" />
                {searchOpen && customerResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-lg z-50 overflow-hidden">
                    {customerResults.map(c => (
                      <button key={c.id} onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); setSearchOpen(false); }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 hover:bg-[var(--muted)] text-left border-b border-[var(--border)] last:border-0">
                        <div className="h-7 w-7 rounded-full bg-[var(--primary)] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {c.firstName.charAt(0)}{c.lastName.charAt(0)}
                        </div>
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label>Deal-Typ *</Label>
              <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{OPPORTUNITY_TYPES.map(t => <SelectItem key={t} value={t}>{opportunityTypeLabels[t] || t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priorität</Label>
              <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SEHR_HOCH">Sehr hoch</SelectItem><SelectItem value="HOCH">Hoch</SelectItem>
                  <SelectItem value="MITTEL">Mittel</SelectItem><SelectItem value="NIEDRIG">Niedrig</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Wahrscheinlichkeit ({form.probability}%)</Label>
              <input type="range" min="0" max="100" step="5" value={form.probability}
                onChange={e => setForm(p => ({ ...p, probability: e.target.value }))} className="w-full accent-[var(--primary)] h-2 mt-3" />
            </div>
            <div className="space-y-2"><Label>Umsatzpotenzial (€)</Label><Input type="number" min="0" step="10" value={form.estimatedRevenue} onChange={e => setForm(p => ({ ...p, estimatedRevenue: e.target.value }))} placeholder="z.B. 450" /></div>
            <div className="space-y-2"><Label>Erwartete Provision (€)</Label><Input type="number" min="0" step="5" value={form.expectedCommission} onChange={e => setForm(p => ({ ...p, expectedCommission: e.target.value }))} placeholder="z.B. 120" /></div>
            <div className="space-y-2 col-span-2"><Label>Nächste Aktion (Datum)</Label><Input type="date" value={form.nextActionDate} onChange={e => setForm(p => ({ ...p, nextActionDate: e.target.value }))} /></div>
            <div className="space-y-2 col-span-2"><Label>Notizen (optional)</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Infos zum Deal..." rows={2} /></div>
          </div>
        </div>
        {error && <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 text-red-700 text-sm px-4 py-2.5">{error}</div>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading || !selectedCustomer}>{loading ? "Erstelle..." : "Deal erstellen"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
