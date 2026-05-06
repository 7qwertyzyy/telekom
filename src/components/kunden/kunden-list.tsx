"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  UserPlus, Search, Upload, Download, Phone, Mail, ChevronRight,
  Users, RefreshCw, Brain, Sparkles,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { KundeFormDialog } from "./kunde-form-dialog";
import { ImportDialog } from "./import-dialog";

interface Customer {
  id: string;
  internalNumber: string | null;
  firstName: string;
  lastName: string;
  companyName: string | null;
  customerType: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  status: string;
  tags: string[];
  lastContactAt: string | null;
  nextContactAt: string | null;
  aiLeadScore: number | null;
  assignedUser: { id: string; name: string } | null;
  _count: {
    contracts: number;
    tasks: number;
    opportunities: number;
  };
}

const statusLabels: Record<string, { label: string; color: string }> = {
  AKTIV: { label: "Aktiv", color: "bg-green-100 text-green-800" },
  INAKTIV: { label: "Inaktiv", color: "bg-gray-100 text-gray-600" },
  POTENZIELL: { label: "Potenziell", color: "bg-blue-100 text-blue-800" },
  VERLOREN: { label: "Verloren", color: "bg-red-100 text-red-800" },
  GESPERRT: { label: "Gesperrt", color: "bg-orange-100 text-orange-800" },
};

const typeLabels: Record<string, string> = {
  PRIVATKUNDE: "Privatkunde",
  FAMILIE: "Familie",
  FIRMA: "Firma",
  SELBSTSTAENDIG: "Selbstständig",
};

export function KundenList({ userRole, userId }: { userRole: string; userId: string }) {
  const searchParams = useSearchParams();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [scoreFilter, setScoreFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchResult, setBatchResult] = useState<string | null>(null);

  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  async function runBatchScore() {
    setBatchLoading(true);
    setBatchResult(null);
    try {
      const res = await fetch("/api/admin/ki-batch-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: false }),
      });
      const d = await res.json();
      setBatchResult(`${d.processed} Kunden bewertet${d.failed ? `, ${d.failed} fehlgeschlagen` : ""}`);
      fetchCustomers();
    } catch {
      setBatchResult("Fehler beim Berechnen");
    } finally {
      setBatchLoading(false);
    }
  }

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    const minScore = scoreFilter === "HOT" ? "70" : scoreFilter === "WARM" ? "50" : undefined;
    const params = new URLSearchParams({
      page: String(page),
      limit: "25",
      ...(search ? { search } : {}),
      ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      ...(typeFilter !== "ALL" ? { type: typeFilter } : {}),
      ...(minScore ? { minScore } : {}),
    });

    const res = await fetch(`/api/kunden?${params}`);
    const data = await res.json();
    setCustomers(data.customers || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, search, statusFilter, typeFilter, scoreFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchCustomers, 300);
    return () => clearTimeout(timer);
  }, [fetchCustomers]);

  async function exportCSV() {
    const params = new URLSearchParams({
      limit: "10000",
      ...(search ? { search } : {}),
      ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
    });
    const res = await fetch(`/api/kunden?${params}`);
    const data = await res.json();

    const rows = data.customers.map((c: Customer) => [
      c.internalNumber,
      c.firstName,
      c.lastName,
      c.companyName || "",
      typeLabels[c.customerType] || c.customerType,
      c.phone || "",
      c.email || "",
      c.city || "",
      statusLabels[c.status]?.label || c.status,
      c.assignedUser?.name || "",
      c.tags.join(", "),
    ]);

    const header = ["Nr.", "Vorname", "Nachname", "Firma", "Typ", "Telefon", "E-Mail", "Stadt", "Status", "Vertriebler", "Tags"];
    const csv = [header, ...rows].map((r) => r.map((v: string | null) => `"${v || ""}"`).join(";")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kunden_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 flex-wrap items-center flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Name, Telefon, E-Mail suchen..."
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>

          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Alle Status</SelectItem>
              <SelectItem value="AKTIV">Aktiv</SelectItem>
              <SelectItem value="POTENZIELL">Potenziell</SelectItem>
              <SelectItem value="INAKTIV">Inaktiv</SelectItem>
              <SelectItem value="VERLOREN">Verloren</SelectItem>
            </SelectContent>
          </Select>

          <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1); }}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Typ" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Alle Typen</SelectItem>
              <SelectItem value="PRIVATKUNDE">Privatkunde</SelectItem>
              <SelectItem value="FAMILIE">Familie</SelectItem>
              <SelectItem value="FIRMA">Firma</SelectItem>
              <SelectItem value="SELBSTSTAENDIG">Selbstständig</SelectItem>
            </SelectContent>
          </Select>

          <Select value={scoreFilter} onValueChange={(v) => { setScoreFilter(v); setPage(1); }}>
            <SelectTrigger className="w-40">
              <Brain className="h-3.5 w-3.5 mr-1.5 text-[var(--primary)]" />
              <SelectValue placeholder="KI Score" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Alle Scores</SelectItem>
              <SelectItem value="HOT">Hot Leads (≥70)</SelectItem>
              <SelectItem value="WARM">Warm (≥50)</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="ghost" size="icon" onClick={fetchCustomers} title="Aktualisieren">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex gap-2 flex-wrap">
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={runBatchScore}
              disabled={batchLoading}
              title="KI-Scores für Kunden ohne Score berechnen"
              className="border-[var(--primary)]/30 text-[var(--primary)] hover:bg-[var(--primary)]/10"
            >
              {batchLoading ? (
                <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Berechne…</>
              ) : (
                <><Sparkles className="h-4 w-4 mr-2" />KI-Scores</>
              )}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setShowImport(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          <Button variant="outline" size="sm" onClick={exportCSV}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button size="sm" onClick={() => setShowNewDialog(true)}>
            <UserPlus className="h-4 w-4 mr-2" />
            Neuer Kunde
          </Button>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-3 text-sm text-gray-500">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4" />
          <span>{total} Kunden gefunden</span>
        </div>
        {batchResult && (
          <span className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-[var(--primary)]/10 text-[var(--primary)] rounded-full">
            <Sparkles className="h-3 w-3" />{batchResult}
          </span>
        )}
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Kunde</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Kontakt</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Typ</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Vertriebler</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Verträge</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">
                  <span className="flex items-center gap-1"><Brain className="h-3.5 w-3.5 text-[var(--primary)]" />KI Score</span>
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Letzter Kontakt</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-400">
                    Lade Kunden...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-400">
                    Keine Kunden gefunden
                  </td>
                </tr>
              ) : (
                customers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div>
                        <Link
                          href={`/kunden/${customer.id}`}
                          className="font-medium text-gray-900 hover:text-[var(--primary)]"
                        >
                          {customer.firstName} {customer.lastName}
                        </Link>
                        {customer.companyName && (
                          <p className="text-xs text-gray-500">{customer.companyName}</p>
                        )}
                        {customer.internalNumber && (
                          <p className="text-xs text-gray-400">{customer.internalNumber}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        {customer.phone && (
                          <a
                            href={`tel:${customer.phone}`}
                            className="flex items-center gap-1 text-xs text-gray-600 hover:text-[var(--primary)]"
                          >
                            <Phone className="h-3 w-3" />
                            {customer.phone}
                          </a>
                        )}
                        {customer.email && (
                          <a
                            href={`mailto:${customer.email}`}
                            className="flex items-center gap-1 text-xs text-gray-600 hover:text-[var(--primary)]"
                          >
                            <Mail className="h-3 w-3" />
                            <span className="truncate max-w-[140px]">{customer.email}</span>
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-600">{typeLabels[customer.customerType] || customer.customerType}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusLabels[customer.status]?.color || "bg-gray-100"}`}
                      >
                        {statusLabels[customer.status]?.label || customer.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {customer.assignedUser?.name || "–"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {customer._count.contracts > 0 && (
                          <span className="text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">
                            {customer._count.contracts} V
                          </span>
                        )}
                        {customer._count.tasks > 0 && (
                          <span className="text-xs bg-yellow-50 text-yellow-700 px-1.5 py-0.5 rounded">
                            {customer._count.tasks} A
                          </span>
                        )}
                        {customer._count.opportunities > 0 && (
                          <span className="text-xs bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded">
                            {customer._count.opportunities} O
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {customer.aiLeadScore != null ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-10 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                customer.aiLeadScore >= 70 ? "bg-red-500" :
                                customer.aiLeadScore >= 50 ? "bg-orange-400" : "bg-gray-400"
                              }`}
                              style={{ width: `${customer.aiLeadScore}%` }}
                            />
                          </div>
                          <span className={`text-xs font-bold ${
                            customer.aiLeadScore >= 70 ? "text-red-600" :
                            customer.aiLeadScore >= 50 ? "text-orange-500" : "text-gray-500"
                          }`}>
                            {customer.aiLeadScore}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-300">–</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      {formatDate(customer.lastContactAt)}
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/kunden/${customer.id}`}>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 25 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              {(page - 1) * 25 + 1}–{Math.min(page * 25, total)} von {total}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Zurück
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page * 25 >= total}
              >
                Weiter
              </Button>
            </div>
          </div>
        )}
      </Card>

      {showNewDialog && (
        <KundeFormDialog
          onClose={() => setShowNewDialog(false)}
          onSaved={() => { setShowNewDialog(false); fetchCustomers(); }}
          isAdmin={isAdmin}
        />
      )}

      {showImport && (
        <ImportDialog
          onClose={() => setShowImport(false)}
          onImported={() => { setShowImport(false); fetchCustomers(); }}
        />
      )}
    </div>
  );
}
