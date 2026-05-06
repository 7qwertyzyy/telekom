"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, TrendingUp, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { formatDate, formatCurrency, contractTypeLabels } from "@/lib/utils";

interface Commission {
  id: string;
  productType: string;
  dealDate: string;
  expectedProviderCommission: number | null;
  receivedProviderCommission: number | null;
  finalSalesCommission: number | null;
  payoutStatus: string;
  chargebackUntil: string | null;
  adminNote: string | null;
  customer: { id: string; firstName: string; lastName: string };
  user: { id: string; name: string };
  contract: { tariffName: string; contractType: string } | null;
}

interface Summary {
  totalExpected: number;
  totalReceived: number;
  totalSalesCommission: number;
  openCount: number;
  paidCount: number;
}

const payoutStatusColors: Record<string, string> = {
  OFFEN: "bg-yellow-100 text-yellow-800",
  FREIGEGEBEN: "bg-blue-100 text-blue-800",
  AUSGEZAHLT: "bg-green-100 text-green-800",
  GESPERRT: "bg-red-100 text-red-800",
  STORNIERT: "bg-gray-100 text-gray-600",
};

export function ProvisionenView({ userRole, userId }: { userRole: string; userId: string }) {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [payoutFilter, setPayoutFilter] = useState("ALL");

  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  async function fetchCommissions() {
    setLoading(true);
    const params = new URLSearchParams({
      ...(payoutFilter !== "ALL" ? { payoutStatus: payoutFilter } : {}),
    });
    const res = await fetch(`/api/provisionen?${params}`);
    const data = await res.json();
    setCommissions(data.commissions || []);
    setSummary(data.summary || null);
    setLoading(false);
  }

  useEffect(() => { fetchCommissions(); }, [payoutFilter]);

  async function updatePayoutStatus(id: string, status: string) {
    await fetch(`/api/provisionen/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payoutStatus: status }),
    });
    fetchCommissions();
  }

  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <DollarSign className="h-5 w-5 text-gray-400" />
                <span className="text-xs text-gray-500">Erwartete Provision</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.totalExpected)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-xs text-gray-500">Erhaltene Provision</span>
              </div>
              <p className="text-2xl font-bold text-green-700">{formatCurrency(summary.totalReceived)}</p>
              {summary.totalExpected > 0 && (
                <p className="text-xs text-gray-400 mt-1">
                  Differenz: {formatCurrency(summary.totalExpected - summary.totalReceived)}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <TrendingUp className="h-5 w-5 text-blue-500" />
                <span className="text-xs text-gray-500">Vertriebler-Provision</span>
              </div>
              <p className="text-2xl font-bold text-blue-700">{formatCurrency(summary.totalSalesCommission)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <Clock className="h-5 w-5 text-yellow-500" />
                <span className="text-xs text-gray-500">Offene Provisionen</span>
              </div>
              <p className="text-2xl font-bold text-yellow-700">{summary.openCount}</p>
              <p className="text-xs text-gray-400 mt-1">{summary.paidCount} ausgezahlt</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-3 items-center">
        <Select value={payoutFilter} onValueChange={setPayoutFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Alle Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Alle Status</SelectItem>
            <SelectItem value="OFFEN">Offen</SelectItem>
            <SelectItem value="FREIGEGEBEN">Freigegeben</SelectItem>
            <SelectItem value="AUSGEZAHLT">Ausgezahlt</SelectItem>
            <SelectItem value="GESPERRT">Gesperrt</SelectItem>
            <SelectItem value="STORNIERT">Storniert</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Kunde</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Produkt</th>
                {isAdmin && <th className="text-left px-4 py-3 font-medium text-gray-600">Vertriebler</th>}
                <th className="text-left px-4 py-3 font-medium text-gray-600">Abschluss</th>
                {isAdmin && (
                  <>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Erwartet</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Erhalten</th>
                  </>
                )}
                <th className="text-right px-4 py-3 font-medium text-gray-600">Vertriebler-Prov.</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                {isAdmin && <th className="text-left px-4 py-3 font-medium text-gray-600">Aktionen</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center py-12 text-gray-400">Lade Provisionen...</td></tr>
              ) : commissions.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-12 text-gray-400">Keine Provisionen gefunden</td></tr>
              ) : (
                commissions.map((c) => (
                  <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/kunden/${c.customer.id}`} className="font-medium hover:text-[var(--primary)]">
                        {c.customer.firstName} {c.customer.lastName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {contractTypeLabels[c.productType] || c.productType}
                      {c.contract && <p className="text-xs text-gray-400">{c.contract.tariffName}</p>}
                    </td>
                    {isAdmin && <td className="px-4 py-3 text-sm text-gray-600">{c.user.name}</td>}
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDate(c.dealDate)}</td>
                    {isAdmin && (
                      <>
                        <td className="px-4 py-3 text-right text-sm">{formatCurrency(c.expectedProviderCommission)}</td>
                        <td className="px-4 py-3 text-right text-sm">
                          <span className={
                            c.receivedProviderCommission && c.expectedProviderCommission &&
                            c.receivedProviderCommission < c.expectedProviderCommission
                              ? "text-red-600"
                              : "text-gray-900"
                          }>
                            {formatCurrency(c.receivedProviderCommission)}
                          </span>
                        </td>
                      </>
                    )}
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      {formatCurrency(c.finalSalesCommission)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${payoutStatusColors[c.payoutStatus] || "bg-gray-100"}`}>
                        {c.payoutStatus}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {c.payoutStatus === "OFFEN" && (
                            <Button size="sm" variant="outline" className="h-7 text-xs"
                              onClick={() => updatePayoutStatus(c.id, "FREIGEGEBEN")}>
                              Freigeben
                            </Button>
                          )}
                          {c.payoutStatus === "FREIGEGEBEN" && (
                            <Button size="sm" variant="success" className="h-7 text-xs"
                              onClick={() => updatePayoutStatus(c.id, "AUSGEZAHLT")}>
                              Auszahlen
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
