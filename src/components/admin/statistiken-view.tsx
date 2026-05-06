"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, contractTypeLabels, opportunityTypeLabels } from "@/lib/utils";
import { TrendingUp, Users, Trophy, Euro, BarChart3, ArrowUpRight } from "lucide-react";

interface SalesRepStat {
  id: string;
  name: string;
  customers: number;
  wonDeals: number;
  totalSalesCommission: number;
  totalProviderCommission: number;
}

interface MonthlyData {
  label: string;
  count?: number;
  salesCommission?: number;
  providerCommission?: number;
}

interface FunnelEntry {
  status: string;
  count: number;
}

interface TopProduct {
  product: { id: string; name: string; productType: string } | null;
  count: number;
}

interface RecentCommission {
  id: string;
  finalSalesCommission: number | null;
  expectedProviderCommission: number | null;
  createdAt: string;
  user: { name: string };
  opportunity: {
    type: string;
    customer: { firstName: string; lastName: string };
  } | null;
}

interface StatsData {
  salesRepStats: SalesRepStat[];
  commissionsByMonth: MonthlyData[];
  wonByMonth: MonthlyData[];
  contractsByType: { contractType: string; count: number }[];
  opportunityFunnel: FunnelEntry[];
  topProducts: TopProduct[];
  recentCommissions: RecentCommission[];
}

const funnelLabels: Record<string, string> = {
  NEU: "Neu",
  KONTAKTIERT: "Kontaktiert",
  ANGEBOT_ERSTELLT: "Angebot",
  WARTET_AUF_ANTWORT: "Wartet",
  NACHFASSEN_NOETIG: "Nachfassen",
  GEWONNEN: "Gewonnen",
  VERLOREN: "Verloren",
  STORNIERT: "Storniert",
};

const funnelColors: Record<string, string> = {
  NEU: "bg-gray-400",
  KONTAKTIERT: "bg-blue-400",
  ANGEBOT_ERSTELLT: "bg-yellow-400",
  WARTET_AUF_ANTWORT: "bg-orange-300",
  NACHFASSEN_NOETIG: "bg-orange-400",
  GEWONNEN: "bg-green-500",
  VERLOREN: "bg-red-400",
  STORNIERT: "bg-gray-300",
};

export function StatistikenView() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/statistiken")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { console.error("statistiken:", d.error); setLoading(false); return; }
        setData(d);
        setLoading(false);
      })
      .catch((e) => { console.error("statistiken fetch:", e); setLoading(false); });
  }, []);

  if (loading) return <div className="text-center py-16 text-gray-400">Lade Statistiken...</div>;
  if (!data) return null;

  const activeStatuses = ["NEU", "KONTAKTIERT", "ANGEBOT_ERSTELLT", "WARTET_AUF_ANTWORT", "NACHFASSEN_NOETIG"];
  const activeFunnel = data.opportunityFunnel.filter((f) => activeStatuses.includes(f.status));
  const totalActive = activeFunnel.reduce((s, f) => s + f.count, 0);
  const wonEntry = data.opportunityFunnel.find((f) => f.status === "GEWONNEN");
  const lostEntry = data.opportunityFunnel.find((f) => f.status === "VERLOREN");
  const totalDecided = (wonEntry?.count || 0) + (lostEntry?.count || 0);
  const winRate = totalDecided > 0 ? Math.round(((wonEntry?.count || 0) / totalDecided) * 100) : 0;

  const maxBar = Math.max(...(data.commissionsByMonth.map((m) => m.salesCommission || 0)), 1);
  const maxWon = Math.max(...data.wonByMonth.map((m) => m.count || 0), 1);

  const sortedReps = [...data.salesRepStats].sort((a, b) => b.wonDeals - a.wonDeals);

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[var(--primary)]/10 rounded-lg">
                <Trophy className="h-5 w-5 text-[var(--primary)]" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Gewinnrate</p>
                <p className="text-2xl font-bold text-gray-900">{winRate}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-50 rounded-lg">
                <Euro className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Provision gesamt (Jahr)</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(data.salesRepStats.reduce((s, r) => s + r.totalSalesCommission, 0))}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Aktive Deals</p>
                <p className="text-2xl font-bold text-gray-900">{totalActive}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 rounded-lg">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Vertriebler</p>
                <p className="text-2xl font-bold text-gray-900">{data.salesRepStats.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Reps Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[var(--primary)]" />
              Vertriebler-Ranking (dieses Jahr)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {sortedReps.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">Keine Vertriebler</p>
            ) : (
              <div className="divide-y divide-gray-50">
                {sortedReps.map((rep, i) => (
                  <div key={rep.id} className="flex items-center gap-3 px-4 py-3">
                    <span className={`text-sm font-bold w-5 ${i === 0 ? "text-yellow-500" : i === 1 ? "text-gray-400" : i === 2 ? "text-amber-600" : "text-gray-300"}`}>
                      {i + 1}.
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{rep.name}</p>
                      <p className="text-xs text-gray-400">{rep.customers} Kunden · {rep.wonDeals} Deals gewonnen</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-green-700">{formatCurrency(rep.totalSalesCommission)}</p>
                      <p className="text-xs text-gray-400">Provision</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Opportunity Funnel */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--primary)]" />
              Pipeline Funnel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.opportunityFunnel
                .sort((a, b) => activeStatuses.indexOf(a.status) - activeStatuses.indexOf(b.status))
                .map((entry) => {
                  const maxCount = Math.max(...data.opportunityFunnel.map((e) => e.count), 1);
                  const pct = Math.round((entry.count / maxCount) * 100);
                  return (
                    <div key={entry.status} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-24 flex-shrink-0">{funnelLabels[entry.status] || entry.status}</span>
                      <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${funnelColors[entry.status] || "bg-gray-400"} transition-all`}
                          style={{ width: `${Math.max(pct, 4)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 w-6 text-right">{entry.count}</span>
                    </div>
                  );
                })}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 flex gap-6 text-sm">
              <div>
                <span className="text-gray-500">Gewonnen: </span>
                <span className="font-semibold text-green-700">{wonEntry?.count || 0}</span>
              </div>
              <div>
                <span className="text-gray-500">Verloren: </span>
                <span className="font-semibold text-red-600">{lostEntry?.count || 0}</span>
              </div>
              <div>
                <span className="text-gray-500">Gewinnrate: </span>
                <span className="font-semibold">{winRate}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Won Deals Chart */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4 text-[var(--primary)]" />
              Gewonnene Deals (letzte 6 Monate)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-32">
              {data.wonByMonth.map((m) => {
                const pct = maxWon > 0 ? ((m.count || 0) / maxWon) * 100 : 0;
                return (
                  <div key={m.label} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs font-medium text-gray-700">{m.count || 0}</span>
                    <div className="w-full bg-gray-100 rounded-t-md overflow-hidden" style={{ height: "80px" }}>
                      <div
                        className="w-full bg-[var(--primary)] rounded-t-md transition-all"
                        style={{ height: `${Math.max(pct, m.count ? 8 : 0)}%`, marginTop: `${100 - Math.max(pct, m.count ? 8 : 0)}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400">{m.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Commission Chart */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Euro className="h-4 w-4 text-[var(--primary)]" />
              Provision (letzte 6 Monate)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-32">
              {data.commissionsByMonth.map((m) => {
                const pct = maxBar > 0 ? ((m.salesCommission || 0) / maxBar) * 100 : 0;
                return (
                  <div key={m.label} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs font-medium text-gray-700">
                      {m.salesCommission ? `${Math.round(m.salesCommission)}€` : "0€"}
                    </span>
                    <div className="w-full bg-gray-100 rounded-t-md overflow-hidden" style={{ height: "80px" }}>
                      <div
                        className="w-full bg-green-500 rounded-t-md transition-all"
                        style={{ height: `${Math.max(pct, m.salesCommission ? 8 : 0)}%`, marginTop: `${100 - Math.max(pct, m.salesCommission ? 8 : 0)}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400">{m.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Top Produkte</CardTitle>
          </CardHeader>
          <CardContent>
            {data.topProducts.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Keine Daten</p>
            ) : (
              <div className="space-y-2">
                {data.topProducts.map((tp, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {tp.product?.name || "Unbekanntes Produkt"}
                      </p>
                      {tp.product && (
                        <p className="text-xs text-gray-400">
                          {contractTypeLabels[tp.product.productType] || tp.product.productType}
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-gray-700">{tp.count}×</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contracts by Type */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Verträge nach Typ</CardTitle>
          </CardHeader>
          <CardContent>
            {data.contractsByType.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Keine Verträge</p>
            ) : (
              <div className="space-y-2">
                {data.contractsByType.slice(0, 6).map((ct) => {
                  const total = data.contractsByType.reduce((s, c) => s + c.count, 0);
                  const pct = total > 0 ? Math.round((ct.count / total) * 100) : 0;
                  return (
                    <div key={ct.contractType} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-28 flex-shrink-0">
                        {contractTypeLabels[ct.contractType] || ct.contractType}
                      </span>
                      <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                        <div
                          className="h-full bg-[var(--primary)]/70 rounded-full"
                          style={{ width: `${Math.max(pct, 4)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 w-8 text-right">{ct.count}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Commissions */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Letzte Provisionen</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {data.recentCommissions.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">Keine Provisionen</p>
            ) : (
              <div className="divide-y divide-gray-50">
                {data.recentCommissions.map((c) => (
                  <div key={c.id} className="flex items-center gap-4 px-4 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {c.opportunity
                          ? `${c.opportunity.customer.firstName} ${c.opportunity.customer.lastName} — ${opportunityTypeLabels[c.opportunity.type] || c.opportunity.type}`
                          : "—"}
                      </p>
                      <p className="text-xs text-gray-400">{c.user.name} · {new Date(c.createdAt).toLocaleDateString("de-DE")}</p>
                    </div>
                    <div className="text-right">
                      {c.finalSalesCommission != null && (
                        <p className="text-sm font-semibold text-green-700">{formatCurrency(Number(c.finalSalesCommission))}</p>
                      )}
                      {c.expectedProviderCommission != null && (
                        <p className="text-xs text-gray-400">Anbieter: {formatCurrency(Number(c.expectedProviderCommission))}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
