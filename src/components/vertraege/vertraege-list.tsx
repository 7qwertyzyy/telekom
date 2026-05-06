"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Phone, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { formatDate, formatCurrency, daysUntilLabel, contractTypeLabels } from "@/lib/utils";

interface Contract {
  id: string;
  contractType: string;
  tariffName: string;
  contractEnd: string | null;
  contractStart: string | null;
  status: string;
  monthlyPrice: number | null;
  deviceName: string | null;
  expectedProviderCommission: number | null;
  receivedProviderCommission: number | null;
  commissionStatus: string;
  customer: { id: string; firstName: string; lastName: string; phone: string | null };
  assignedUser: { id: string; name: string } | null;
}

const statusColors: Record<string, string> = {
  AKTIV: "bg-green-100 text-green-800",
  BALD_VERLAENGERBAR: "bg-yellow-100 text-yellow-800",
  VERLAENGERBAR: "bg-orange-100 text-orange-800",
  GEKUENDIGT: "bg-red-100 text-red-800",
  VERLAENGERT: "bg-blue-100 text-blue-800",
  VERLOREN: "bg-gray-100 text-gray-600",
  UNKLAR: "bg-gray-100 text-gray-400",
};

const statusLabels: Record<string, string> = {
  AKTIV: "Aktiv",
  BALD_VERLAENGERBAR: "Bald verlängerbar",
  VERLAENGERBAR: "Verlängerbar",
  GEKUENDIGT: "Gekündigt",
  VERLAENGERT: "Verlängert",
  VERLOREN: "Verloren",
  UNKLAR: "Unklar",
};

export function VertraegeList({ userRole }: { userRole: string }) {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [expiringSoon, setExpiringSoon] = useState(false);
  const [statusFilter, setStatusFilter] = useState("ALL");

  async function fetchContracts() {
    setLoading(true);
    const params = new URLSearchParams({
      ...(expiringSoon ? { expiringSoon: "true" } : {}),
      ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
    });
    const res = await fetch(`/api/vertraege?${params}`);
    const data = await res.json();
    setContracts(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { fetchContracts(); }, [expiringSoon, statusFilter]);

  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={() => setExpiringSoon(!expiringSoon)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            expiringSoon ? "bg-orange-500 text-white" : "bg-white border border-gray-200 text-gray-700"
          }`}
        >
          <AlertTriangle className="h-4 w-4 inline mr-1" />
          VVL-Radar (180 Tage)
        </button>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Alle Status</SelectItem>
            <SelectItem value="AKTIV">Aktiv</SelectItem>
            <SelectItem value="BALD_VERLAENGERBAR">Bald verlängerbar</SelectItem>
            <SelectItem value="VERLAENGERBAR">Verlängerbar</SelectItem>
            <SelectItem value="GEKUENDIGT">Gekündigt</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Kunde</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Tarif</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Typ</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Vertragsende</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Monatl. Preis</th>
                {isAdmin && <th className="text-right px-4 py-3 font-medium text-gray-600">Provision</th>}
                <th className="text-left px-4 py-3 font-medium text-gray-600">Vertriebler</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Lade...</td></tr>
              ) : contracts.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Keine Verträge</td></tr>
              ) : (
                contracts.map((c) => {
                  const days = c.contractEnd
                    ? Math.ceil((new Date(c.contractEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                    : null;
                  const urgent = days !== null && days <= 60;
                  const soon = days !== null && days <= 120;

                  return (
                    <tr key={c.id} className={`border-b border-gray-50 hover:bg-gray-50 ${urgent ? "bg-red-50/30" : soon ? "bg-yellow-50/30" : ""}`}>
                      <td className="px-4 py-3">
                        <Link href={`/kunden/${c.customer.id}`} className="font-medium hover:text-[var(--primary)]">
                          {c.customer.firstName} {c.customer.lastName}
                        </Link>
                        {c.customer.phone && (
                          <a href={`tel:${c.customer.phone}`} className="flex items-center gap-1 text-xs text-gray-400 hover:text-[var(--primary)] mt-0.5">
                            <Phone className="h-3 w-3" />{c.customer.phone}
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{c.tariffName}</p>
                        {c.deviceName && <p className="text-xs text-gray-400">{c.deviceName}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">{contractTypeLabels[c.contractType] || c.contractType}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[c.status] || "bg-gray-100"}`}>
                          {statusLabels[c.status] || c.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className={`text-sm font-medium ${urgent ? "text-red-600" : soon ? "text-orange-500" : "text-gray-900"}`}>
                          {formatDate(c.contractEnd)}
                        </p>
                        {days !== null && (
                          <p className={`text-xs ${urgent ? "text-red-500" : "text-gray-400"}`}>
                            {daysUntilLabel(c.contractEnd)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-700">
                        {formatCurrency(c.monthlyPrice)}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right text-sm">
                          <span className={c.commissionStatus === "ERHALTEN" ? "text-green-700" : "text-gray-500"}>
                            {formatCurrency(c.expectedProviderCommission)}
                          </span>
                        </td>
                      )}
                      <td className="px-4 py-3 text-xs text-gray-500">{c.assignedUser?.name || "–"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
