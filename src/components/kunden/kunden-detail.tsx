"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { KundeFormDialog } from "./kunde-form-dialog";
import { InteractionDialog } from "./interaction-dialog";
import { ContractFormDialog } from "@/components/vertraege/contract-form-dialog";
import { TaskFormDialog } from "@/components/aufgaben/task-form-dialog";
import { OfferFormDialog } from "@/components/angebote/offer-form-dialog";
import { KiAssistentPanel } from "@/components/ki/ki-assistent-panel";
import {
  Phone, Mail, MapPin, Tag, Edit, Plus,
  MessageCircle, User, Building2, Tv, Smartphone, Monitor,
  CheckCircle2, XCircle, FileText, Pencil, Brain, AlertTriangle, RefreshCw, Sparkles,
} from "lucide-react";
import { formatDate, formatCurrency, daysUntilLabel, contractTypeLabels } from "@/lib/utils";
import Link from "next/link";

interface CustomerDetail {
  id: string;
  internalNumber: string | null;
  firstName: string;
  lastName: string;
  companyName: string | null;
  customerType: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  zip: string | null;
  city: string | null;
  preferredContact: string;
  source: string;
  status: string;
  tags: string[];
  notes: string | null;
  gdprConsent: boolean;
  gdprConsentDate: string | null;
  lastContactAt: string | null;
  nextContactAt: string | null;
  // Persönlich
  birthDate: string | null;
  maritalStatus: string | null;
  householdSize: number | null;
  hasChildren: boolean | null;
  potentialAdditionalCards: boolean | null;
  // Anbieter
  currentMobileProvider: string | null;
  currentLandlineProvider: string | null;
  // Interessen
  aiLeadScore: number | null;
  reactivatedAt: string | null;
  interestedInGlasfaser: boolean | null;
  interestedInMagentaTV: boolean | null;
  interestedInDevice: boolean | null;
  // Business
  contactPerson: string | null;
  industry: string | null;
  employeeCount: number | null;
  possibleSimCards: number | null;
  currentProvider: string | null;
  businessPotential: string | null;
  needsLandline: boolean | null;
  needsInternet: boolean | null;
  needsMobile: boolean | null;
  needsDevices: boolean | null;
  assignedUser: { id: string; name: string; email: string } | null;
  contracts: ContractItem[];
  opportunities: OpportunityItem[];
  tasks: TaskItem[];
  interactions: InteractionItem[];
  offers: OfferItem[];
  commissions: CommissionItem[];
}

interface ContractItem {
  id: string;
  contractType: string;
  tariffName: string;
  contractEnd: string | null;
  contractStart: string | null;
  status: string;
  monthlyPrice: number | null;
  deviceName: string | null;
  assignedUser: { name: string } | null;
}

interface OpportunityItem {
  id: string;
  type: string;
  status: string;
  priority: string;
  estimatedRevenue: number | null;
  nextActionDate: string | null;
  assignedUser: { name: string } | null;
}

interface TaskItem {
  id: string;
  title: string;
  taskType: string;
  status: string;
  priority: string;
  dueDate: string | null;
  autoCreated: boolean;
  assignedUser: { name: string } | null;
}

interface InteractionItem {
  id: string;
  type: string;
  summary: string;
  result: string | null;
  nextStep: string | null;
  createdAt: string;
  user: { name: string };
}

interface OfferItem {
  id: string;
  productName: string;
  tariffName: string | null;
  monthlyPrice: number | null;
  status: string;
  offerDate: string;
  followUpDate: string | null;
  user: { name: string };
}

interface CommissionItem {
  id: string;
  productType: string;
  dealDate: string;
  finalSalesCommission: number | null;
  payoutStatus: string;
  user: { name: string };
}

const contractStatusColors: Record<string, string> = {
  AKTIV: "bg-green-100 text-green-800",
  BALD_VERLAENGERBAR: "bg-yellow-100 text-yellow-800",
  VERLAENGERBAR: "bg-orange-100 text-orange-800",
  GEKUENDIGT: "bg-red-100 text-red-800",
  VERLAENGERT: "bg-blue-100 text-blue-800",
  VERLOREN: "bg-gray-100 text-gray-600",
  UNKLAR: "bg-gray-100 text-gray-600",
};

const contractStatusLabels: Record<string, string> = {
  AKTIV: "Aktiv",
  BALD_VERLAENGERBAR: "Bald verlängerbar",
  VERLAENGERBAR: "Verlängerbar",
  GEKUENDIGT: "Gekündigt",
  VERLAENGERT: "Verlängert",
  VERLOREN: "Verloren",
  UNKLAR: "Unklar",
};

export function KundenDetail({
  customerId,
  userRole,
  userId,
}: {
  customerId: string;
  userRole: string;
  userId: string;
}) {
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showContractDialog, setShowContractDialog] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showOfferDialog, setShowOfferDialog] = useState(false);
  const [showInteractionDialog, setShowInteractionDialog] = useState(false);
  const [editNotes, setEditNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");
  const [churnRisk, setChurnRisk] = useState<string | null>(null);
  const [churnLoading, setChurnLoading] = useState(false);
  const [scoreLoading, setScoreLoading] = useState(false);

  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  async function fetchCustomer() {
    const res = await fetch(`/api/kunden/${customerId}`);
    if (res.ok) {
      setCustomer(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => { fetchCustomer(); }, [customerId]);

  async function analyzeChurnRisk() {
    if (!customer) return;
    setChurnLoading(true);
    try {
      const res = await fetch("/api/ki", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "churn_risk",
          customerId: customer.id,
          customerData: {
            name: `${customer.firstName} ${customer.lastName}`,
            status: customer.status,
            customerType: customer.customerType,
            lastContact: customer.lastContactAt,
            tags: customer.tags,
            contracts: customer.contracts.map(c => ({ type: c.contractType, end: c.contractEnd, status: c.status })),
            openDeals: customer.opportunities.filter(o => !["GEWONNEN","VERLOREN","STORNIERT"].includes(o.status)).length,
          },
        }),
      });
      const d = await res.json();
      setChurnRisk(d.response || null);
    } finally {
      setChurnLoading(false);
    }
  }

  async function recalculateScore() {
    if (!customer) return;
    setScoreLoading(true);
    try {
      const res = await fetch("/api/ki", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "lead_score",
          customerId: customer.id,
          customerData: {
            name: `${customer.firstName} ${customer.lastName}`,
            status: customer.status,
            customerType: customer.customerType,
            lastContact: customer.lastContactAt,
            tags: customer.tags,
            contracts: customer.contracts.map(c => ({ type: c.contractType, end: c.contractEnd, status: c.status })),
            openDeals: customer.opportunities.filter(o => !["GEWONNEN","VERLOREN","STORNIERT"].includes(o.status)).length,
          },
        }),
      });
      if (res.ok) fetchCustomer();
    } finally {
      setScoreLoading(false);
    }
  }

  async function completeTask(taskId: string) {
    await fetch(`/api/aufgaben/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ERLEDIGT" }),
    });
    fetchCustomer();
  }

  async function patchCustomer(payload: Record<string, unknown>) {
    await fetch(`/api/kunden/${customerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    fetchCustomer();
  }

  async function saveNotes() {
    await patchCustomer({ notes: notesValue });
    setEditNotes(false);
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400 animate-pulse">Lade Kundenakte...</div>;
  }

  if (!customer) {
    return <div className="text-red-500 text-center mt-8">Kunde nicht gefunden</div>;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[var(--primary)] flex items-center justify-center text-white font-bold text-lg">
              {customer.firstName.charAt(0)}{customer.lastName.charAt(0)}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {customer.firstName} {customer.lastName}
              </h2>
              {customer.companyName && <p className="text-gray-500">{customer.companyName}</p>}
              <div className="flex items-center gap-2 mt-1">
                {customer.internalNumber && (
                  <span className="text-xs text-gray-400">{customer.internalNumber}</span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  customer.status === "AKTIV" ? "bg-green-100 text-green-800" :
                  customer.status === "POTENZIELL" ? "bg-blue-100 text-blue-800" :
                  "bg-gray-100 text-gray-600"
                }`}>{customer.status}</span>
                {customer.reactivatedAt && customer.status !== "INAKTIV" && (
                  <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    <RefreshCw className="h-2.5 w-2.5" />
                    Reaktiviert
                  </span>
                )}
                {customer.aiLeadScore != null ? (
                  <span className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                    customer.aiLeadScore >= 70 ? "bg-red-100 text-red-700" :
                    customer.aiLeadScore >= 50 ? "bg-orange-100 text-orange-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    <Brain className="h-3 w-3" />
                    KI {customer.aiLeadScore}/100
                  </span>
                ) : (
                  <button
                    onClick={recalculateScore}
                    disabled={scoreLoading}
                    className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 hover:bg-[var(--primary)]/10 hover:text-[var(--primary)] transition-colors"
                  >
                    <Brain className="h-3 w-3" />
                    {scoreLoading ? "Berechne…" : "Score berechnen"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowTaskDialog(true)}>
            <Plus className="h-4 w-4 mr-1" /> Aufgabe
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowContractDialog(true)}>
            <Plus className="h-4 w-4 mr-1" /> Vertrag
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowOfferDialog(true)}>
            <FileText className="h-4 w-4 mr-1" /> Angebot
          </Button>
          <Button size="sm" onClick={() => setShowEditDialog(true)}>
            <Edit className="h-4 w-4 mr-1" /> Bearbeiten
          </Button>
        </div>
      </div>

      {/* Reactivation banner */}
      {customer.reactivatedAt && customer.status !== "INAKTIV" && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-700 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <RefreshCw className="h-4 w-4 text-amber-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                Kunde reaktiviert
              </p>
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Reaktiviert am {formatDate(customer.reactivatedAt)} — Wie hat sich der Kunde entschieden?
              </p>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={() => patchCustomer({ status: "INAKTIV" })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 text-xs font-medium transition-colors"
            >
              <XCircle className="h-3.5 w-3.5" />
              Hat abgelehnt
            </button>
            <button
              onClick={() => patchCustomer({ reactivatedAt: null })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 text-xs font-medium transition-colors"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Aktiv bestätigen
            </button>
          </div>
        </div>
      )}

      {/* Quick Info */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {customer.phone && (
          <a href={`tel:${customer.phone}`} className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg hover:border-[var(--primary)] transition-colors">
            <Phone className="h-4 w-4 text-[var(--primary)]" />
            <span className="text-sm">{customer.phone}</span>
          </a>
        )}
        {customer.email && (
          <a href={`mailto:${customer.email}`} className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg hover:border-[var(--primary)] transition-colors">
            <Mail className="h-4 w-4 text-[var(--primary)]" />
            <span className="text-sm truncate">{customer.email}</span>
          </a>
        )}
        {(customer.city || customer.zip) && (
          <div className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg">
            <MapPin className="h-4 w-4 text-gray-400" />
            <span className="text-sm">{customer.zip} {customer.city}</span>
          </div>
        )}
        {customer.tags.length > 0 && (
          <div className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg">
            <Tag className="h-4 w-4 text-gray-400" />
            <div className="flex flex-wrap gap-1">
              {customer.tags.slice(0, 2).map((tag) => (
                <span key={tag} className="text-xs bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">{tag}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="uebersicht">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="uebersicht">Übersicht</TabsTrigger>
          <TabsTrigger value="vertraege">
            Verträge ({customer.contracts.length})
          </TabsTrigger>
          <TabsTrigger value="aufgaben">
            Aufgaben ({customer.tasks.filter(t => t.status !== "ERLEDIGT").length})
          </TabsTrigger>
          <TabsTrigger value="opportunities">
            Deals ({customer.opportunities.length})
          </TabsTrigger>
          <TabsTrigger value="angebote">
            Angebote ({customer.offers.length})
          </TabsTrigger>
          <TabsTrigger value="kontakte">
            Kontakte ({customer.interactions.length})
          </TabsTrigger>
          {(isAdmin || customer.commissions.length > 0) && (
            <TabsTrigger value="provisionen">Provisionen</TabsTrigger>
          )}
          <TabsTrigger value="notizen">Notizen</TabsTrigger>
          <TabsTrigger value="ki">KI-Assistent</TabsTrigger>
        </TabsList>

        {/* Übersicht */}
        <TabsContent value="uebersicht">
          <div className="space-y-4">
            {/* KPI-Zeile */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-gray-900">{customer.contracts.filter(c => c.status === "AKTIV").length}</p>
                <p className="text-xs text-gray-500 mt-0.5">Aktive Verträge</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {customer.tasks.filter(t => ["OFFEN","UEBERFAELLIG"].includes(t.status)).length}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Offene Aufgaben</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {customer.opportunities.filter(o => !["GEWONNEN","VERLOREN","STORNIERT"].includes(o.status)).length}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Offene Deals</p>
              </div>
            </div>

            {/* KI-Insights */}
            <Card className="border-[var(--primary)]/20 bg-gradient-to-r from-[var(--primary)]/5 to-transparent">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-[var(--primary)]/10 rounded-lg">
                      <Sparkles className="h-4 w-4 text-[var(--primary)]" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">KI-Analyse</p>
                      <p className="text-xs text-gray-500">Lead-Score & Churn-Risiko</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={recalculateScore}
                      disabled={scoreLoading}
                      className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-[var(--primary)]/30 text-[var(--primary)] hover:bg-[var(--primary)]/10 transition-colors disabled:opacity-40"
                    >
                      <RefreshCw className={`h-3 w-3 ${scoreLoading ? "animate-spin" : ""}`} />
                      Score
                    </button>
                    <button
                      onClick={analyzeChurnRisk}
                      disabled={churnLoading}
                      className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-orange-300 text-orange-600 hover:bg-orange-50 transition-colors disabled:opacity-40"
                    >
                      <AlertTriangle className={`h-3 w-3 ${churnLoading ? "animate-pulse" : ""}`} />
                      {churnLoading ? "Analyse…" : "Churn-Risiko"}
                    </button>
                  </div>
                </div>

                {/* Score-Anzeige */}
                {customer.aiLeadScore != null && (
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500">Lead-Score</span>
                        <span className={`text-xs font-bold ${
                          customer.aiLeadScore >= 70 ? "text-red-600" :
                          customer.aiLeadScore >= 50 ? "text-orange-500" : "text-gray-600"
                        }`}>{customer.aiLeadScore}/100</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            customer.aiLeadScore >= 70 ? "bg-red-500" :
                            customer.aiLeadScore >= 50 ? "bg-orange-400" : "bg-gray-400"
                          }`}
                          style={{ width: `${customer.aiLeadScore}%` }}
                        />
                      </div>
                    </div>
                    <div className={`text-xs font-semibold px-2 py-1 rounded-lg ${
                      customer.aiLeadScore >= 70 ? "bg-red-100 text-red-700" :
                      customer.aiLeadScore >= 50 ? "bg-orange-100 text-orange-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {customer.aiLeadScore >= 70 ? "Hot Lead" : customer.aiLeadScore >= 50 ? "Warm Lead" : "Cold Lead"}
                    </div>
                  </div>
                )}

                {/* Churn-Risiko Ergebnis */}
                {churnRisk && (
                  <div className="mt-3 pt-3 border-t border-[var(--primary)]/10">
                    <p className="text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-orange-500" /> Churn-Risiko-Analyse
                    </p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{churnRisk}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Stammdaten — Privat */}
              {(customer.customerType === "PRIVATKUNDE" || customer.customerType === "FAMILIE") && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400" /> Persönliche Daten
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <Row label="Kundentyp" value={customerTypeLabels[customer.customerType]} />
                    {customer.birthDate && <Row label="Geburtsdatum" value={formatDate(customer.birthDate)} />}
                    {customer.maritalStatus && <Row label="Familienstand" value={maritalStatusLabels[customer.maritalStatus] || customer.maritalStatus} />}
                    {customer.householdSize && <Row label="Haushaltsgröße" value={`${customer.householdSize} Person${customer.householdSize !== 1 ? "en" : ""}`} />}
                    {customer.hasChildren != null && <Row label="Kinder" value={customer.hasChildren ? "Ja" : "Nein"} />}
                    {customer.potentialAdditionalCards != null && (
                      <Row label="Potenz. Zusatzkarten" value={customer.potentialAdditionalCards ? "Ja" : "Nein"} />
                    )}
                    {customer.address && <Row label="Adresse" value={`${customer.address}, ${customer.zip || ""} ${customer.city || ""}`.trim()} />}
                  </CardContent>
                </Card>
              )}

              {/* Stammdaten — Business */}
              {(customer.customerType === "FIRMA" || customer.customerType === "SELBSTSTAENDIG") && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-gray-400" /> Business-Daten
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <Row label="Kundentyp" value={customerTypeLabels[customer.customerType]} />
                    {customer.contactPerson && <Row label="Ansprechpartner" value={customer.contactPerson} />}
                    {customer.industry && <Row label="Branche" value={customer.industry} />}
                    {customer.employeeCount != null && <Row label="Mitarbeiter" value={String(customer.employeeCount)} />}
                    {customer.possibleSimCards != null && <Row label="Mögl. SIM-Karten" value={String(customer.possibleSimCards)} />}
                    {customer.businessPotential && (
                      <Row label="Geschäftspotenzial" value={businessPotentialLabels[customer.businessPotential] || customer.businessPotential} />
                    )}
                    {customer.currentProvider && <Row label="Aktueller Anbieter" value={customer.currentProvider} />}
                    {customer.address && <Row label="Adresse" value={`${customer.address}, ${customer.zip || ""} ${customer.city || ""}`.trim()} />}
                  </CardContent>
                </Card>
              )}

              {/* Kontakt & Kommunikation */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-gray-400" /> Kontakt & Kommunikation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <Row label="Bevorzugter Kontakt" value={contactMethodLabels[customer.preferredContact] || customer.preferredContact} />
                  <Row label="Quelle" value={sourceLabels[customer.source] || customer.source} />
                  <Row label="Vertriebler" value={customer.assignedUser?.name} />
                  <Row label="Letzter Kontakt" value={formatDate(customer.lastContactAt)} />
                  {customer.nextContactAt && (
                    <Row label="Nächster Kontakt" value={`${formatDate(customer.nextContactAt)} (${daysUntilLabel(customer.nextContactAt)})`} />
                  )}
                  <div className="flex items-start justify-between gap-4 pt-1">
                    <span className="text-gray-500 text-xs flex-shrink-0">DSGVO</span>
                    <span className={`text-xs font-medium flex items-center gap-1 ${customer.gdprConsent ? "text-green-700" : "text-red-600"}`}>
                      {customer.gdprConsent
                        ? <><CheckCircle2 className="h-3 w-3" /> Einwilligung vorhanden</>
                        : <><XCircle className="h-3 w-3" /> Keine Einwilligung</>
                      }
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Anbieter & Interessen / Bedarf */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-gray-400" /> Aktuelle Anbieter
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {customer.currentMobileProvider
                    ? <Row label="Mobilfunk" value={customer.currentMobileProvider} />
                    : <p className="text-xs text-gray-400">Kein Mobilfunk-Anbieter hinterlegt</p>
                  }
                  {customer.currentLandlineProvider && (
                    <Row label="Festnetz" value={customer.currentLandlineProvider} />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    {customer.customerType === "FIRMA" || customer.customerType === "SELBSTSTAENDIG"
                      ? <><Monitor className="h-4 w-4 text-gray-400" /> Bedarf</>
                      : <><Tv className="h-4 w-4 text-gray-400" /> Interessen</>
                    }
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  {(customer.customerType === "FIRMA" || customer.customerType === "SELBSTSTAENDIG") ? (
                    <div className="grid grid-cols-2 gap-2">
                      <BoolBadge label="Mobilfunk" value={customer.needsMobile} />
                      <BoolBadge label="Festnetz" value={customer.needsLandline} />
                      <BoolBadge label="Internet / Glasfaser" value={customer.needsInternet} />
                      <BoolBadge label="Geräte / Hardware" value={customer.needsDevices} />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <BoolBadge label="MagentaTV" value={customer.interestedInMagentaTV} />
                      <BoolBadge label="Glasfaser" value={customer.interestedInGlasfaser} />
                      <BoolBadge label="Gerätekauf" value={customer.interestedInDevice} />
                      <BoolBadge label="Zusatzkarten" value={customer.potentialAdditionalCards} />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Notizen (Vorschau) */}
            {customer.notes && (
              <Card>
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm">Notizen</CardTitle>
                  <button
                    onClick={() => { setNotesValue(customer.notes || ""); setEditNotes(true); }}
                    className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1"
                  >
                    <Pencil className="h-3 w-3" /> Bearbeiten
                  </button>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{customer.notes}</p>
                </CardContent>
              </Card>
            )}

            {/* Tags */}
            {customer.tags.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <Tag className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                {customer.tags.map((tag) => (
                  <span key={tag} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">{tag}</span>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Verträge */}
        <TabsContent value="vertraege">
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setShowContractDialog(true)}>
                <Plus className="h-4 w-4 mr-1" /> Neuer Vertrag
              </Button>
            </div>
            {customer.contracts.length === 0 ? (
              <Card><CardContent className="text-center py-8 text-gray-400">Keine Verträge</CardContent></Card>
            ) : (
              customer.contracts.map((c) => (
                <Card key={c.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">{c.tariffName}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${contractStatusColors[c.status] || "bg-gray-100"}`}>
                            {contractStatusLabels[c.status] || c.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{contractTypeLabels[c.contractType] || c.contractType}</p>
                        {c.deviceName && <p className="text-xs text-gray-500">{c.deviceName}</p>}
                      </div>
                      <div className="text-right">
                        {c.monthlyPrice && (
                          <p className="font-medium text-gray-900">{formatCurrency(c.monthlyPrice)}/Monat</p>
                        )}
                        {c.contractEnd && (
                          <p className="text-xs text-gray-500 mt-1">
                            Ende: {formatDate(c.contractEnd)} ({daysUntilLabel(c.contractEnd)})
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Aufgaben */}
        <TabsContent value="aufgaben">
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setShowTaskDialog(true)}>
                <Plus className="h-4 w-4 mr-1" /> Neue Aufgabe
              </Button>
            </div>
            {customer.tasks.filter(t => t.status !== "ERLEDIGT").length === 0 ? (
              <Card><CardContent className="text-center py-8 text-gray-400">Keine offenen Aufgaben</CardContent></Card>
            ) : (
              customer.tasks.filter(t => t.status !== "ERLEDIGT").map((task) => (
                <Card key={task.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                            task.status === "UEBERFAELLIG" ? "bg-red-100 text-red-700" :
                            task.status === "OFFEN" ? "bg-yellow-100 text-yellow-700" :
                            "bg-gray-100 text-gray-600"
                          }`}>{task.status}</span>
                          {task.dueDate && (
                            <span className="text-xs text-gray-400">{formatDate(task.dueDate)}</span>
                          )}
                          {task.autoCreated && (
                            <span className="text-xs text-blue-500">Automatisch</span>
                          )}
                        </div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => completeTask(task.id)}>
                        Erledigt
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Opportunities */}
        <TabsContent value="opportunities">
          <div className="space-y-3">
            {customer.opportunities.length === 0 ? (
              <Card><CardContent className="text-center py-8 text-gray-400">Keine Deals</CardContent></Card>
            ) : (
              customer.opportunities.map((opp) => (
                <Card key={opp.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{opp.type.replace(/_/g, " ")}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                            opp.status === "GEWONNEN" ? "bg-green-100 text-green-700" :
                            opp.status === "VERLOREN" ? "bg-red-100 text-red-700" :
                            "bg-blue-100 text-blue-700"
                          }`}>{opp.status}</span>
                          <span className={`text-xs ${
                            opp.priority === "SEHR_HOCH" ? "text-red-600" :
                            opp.priority === "HOCH" ? "text-orange-500" :
                            "text-gray-500"
                          }`}>{opp.priority}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        {opp.estimatedRevenue && (
                          <p className="font-medium text-gray-900">{formatCurrency(opp.estimatedRevenue)}</p>
                        )}
                        {opp.nextActionDate && (
                          <p className="text-xs text-gray-400">{formatDate(opp.nextActionDate)}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Angebote */}
        <TabsContent value="angebote">
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setShowOfferDialog(true)}>
                <Plus className="h-4 w-4 mr-1" /> Neues Angebot
              </Button>
            </div>
            {customer.offers.length === 0 ? (
              <Card><CardContent className="text-center py-8 text-gray-400">Keine Angebote</CardContent></Card>
            ) : (
              customer.offers.map((o) => (
                <Card key={o.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{o.productName}</p>
                        {o.tariffName && <p className="text-xs text-gray-500">{o.tariffName}</p>}
                        <p className="text-xs text-gray-400 mt-1">{o.user.name} · {formatDate(o.offerDate)}</p>
                        {o.followUpDate && (
                          <p className="text-xs text-blue-600 mt-0.5">Nachfassen: {formatDate(o.followUpDate)}</p>
                        )}
                      </div>
                      <div className="text-right">
                        {o.monthlyPrice && (
                          <p className="font-medium text-gray-900">{formatCurrency(o.monthlyPrice)}/Mo.</p>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          o.status === "ANGENOMMEN" ? "bg-green-100 text-green-700" :
                          o.status === "ABGELEHNT" ? "bg-red-100 text-red-700" :
                          o.status === "GESENDET" ? "bg-blue-100 text-blue-700" :
                          "bg-gray-100 text-gray-600"
                        }`}>{o.status}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Kontakte */}
        <TabsContent value="kontakte">
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setShowInteractionDialog(true)}>
                <Plus className="h-4 w-4 mr-1" /> Kontakt dokumentieren
              </Button>
            </div>
            {customer.interactions.length === 0 ? (
              <Card><CardContent className="text-center py-8 text-gray-400">Keine Kontakte</CardContent></Card>
            ) : (
              customer.interactions.map((i) => (
                <Card key={i.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <MessageCircle className="h-4 w-4 text-gray-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-gray-600">{i.type}</span>
                          <span className="text-xs text-gray-400">{formatDate(i.createdAt)}</span>
                          <span className="text-xs text-gray-400">• {i.user.name}</span>
                        </div>
                        <p className="text-sm text-gray-900 mt-1">{i.summary}</p>
                        {i.result && <p className="text-xs text-gray-500 mt-1">Ergebnis: {i.result}</p>}
                        {i.nextStep && <p className="text-xs text-blue-600 mt-1">Nächster Schritt: {i.nextStep}</p>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Provisionen */}
        {(isAdmin || customer.commissions.length > 0) && (
          <TabsContent value="provisionen">
            <div className="space-y-3">
              {customer.commissions.length === 0 ? (
                <Card><CardContent className="text-center py-8 text-gray-400">Keine Provisionen</CardContent></Card>
              ) : (
                customer.commissions.map((c) => (
                  <Card key={c.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{contractTypeLabels[c.productType] || c.productType}</p>
                          <p className="text-xs text-gray-500">{formatDate(c.dealDate)} • {c.user.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">{formatCurrency(c.finalSalesCommission)}</p>
                          <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                            c.payoutStatus === "AUSGEZAHLT" ? "bg-green-100 text-green-700" :
                            c.payoutStatus === "FREIGEGEBEN" ? "bg-blue-100 text-blue-700" :
                            "bg-yellow-100 text-yellow-700"
                          }`}>{c.payoutStatus}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        )}

        {/* Notizen */}
        <TabsContent value="notizen">
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Notizen</CardTitle>
              {!editNotes && (
                <button
                  onClick={() => { setNotesValue(customer.notes || ""); setEditNotes(true); }}
                  className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1"
                >
                  <Pencil className="h-3 w-3" /> Bearbeiten
                </button>
              )}
            </CardHeader>
            <CardContent>
              {editNotes ? (
                <div className="space-y-3">
                  <textarea
                    className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
                    rows={8}
                    value={notesValue}
                    onChange={(e) => setNotesValue(e.target.value)}
                    placeholder="Interne Notizen zu diesem Kunden..."
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveNotes}>Speichern</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditNotes(false)}>Abbrechen</Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {customer.notes || <span className="text-gray-400 italic">Noch keine Notizen.</span>}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* KI-Assistent */}
        <TabsContent value="ki">
          <KiAssistentPanel customer={customer} />
        </TabsContent>
      </Tabs>

      {showEditDialog && (
        <KundeFormDialog
          onClose={() => setShowEditDialog(false)}
          onSaved={() => { setShowEditDialog(false); fetchCustomer(); }}
          isAdmin={isAdmin}
          initialData={customer as unknown as Record<string, unknown>}
        />
      )}

      {showContractDialog && (
        <ContractFormDialog
          customerId={customerId}
          onClose={() => setShowContractDialog(false)}
          onSaved={() => { setShowContractDialog(false); fetchCustomer(); }}
        />
      )}

      {showTaskDialog && (
        <TaskFormDialog
          customerId={customerId}
          onClose={() => setShowTaskDialog(false)}
          onSaved={() => { setShowTaskDialog(false); fetchCustomer(); }}
        />
      )}

      {showOfferDialog && (
        <OfferFormDialog
          customerId={customerId}
          customerName={`${customer.firstName} ${customer.lastName}`}
          onClose={() => setShowOfferDialog(false)}
          onSaved={() => { setShowOfferDialog(false); fetchCustomer(); }}
        />
      )}

      {showInteractionDialog && (
        <InteractionDialog
          customerId={customerId}
          onClose={() => setShowInteractionDialog(false)}
          onSaved={() => { setShowInteractionDialog(false); fetchCustomer(); }}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-gray-500 text-xs flex-shrink-0">{label}</span>
      <span className="text-gray-900 text-xs text-right">{value}</span>
    </div>
  );
}

function BoolBadge({ label, value }: { label: string; value: boolean | null | undefined }) {
  return (
    <div className={`flex items-center gap-1.5 text-xs px-2 py-1.5 rounded-lg border ${
      value === true
        ? "bg-green-50 border-green-200 text-green-800"
        : value === false
        ? "bg-gray-50 border-gray-200 text-gray-400"
        : "bg-gray-50 border-gray-100 text-gray-300"
    }`}>
      {value === true
        ? <CheckCircle2 className="h-3 w-3 flex-shrink-0" />
        : <XCircle className="h-3 w-3 flex-shrink-0" />
      }
      {label}
    </div>
  );
}

const customerTypeLabels: Record<string, string> = {
  PRIVATKUNDE: "Privatkunde",
  FAMILIE: "Familie",
  FIRMA: "Firma",
  SELBSTSTAENDIG: "Selbstständig",
};

const maritalStatusLabels: Record<string, string> = {
  ledig: "Ledig",
  verheiratet: "Verheiratet",
  in_partnerschaft: "In Partnerschaft",
  geschieden: "Geschieden",
  verwitwet: "Verwitwet",
};

const contactMethodLabels: Record<string, string> = {
  TELEFON: "Telefon",
  WHATSAPP: "WhatsApp",
  EMAIL: "E-Mail",
  PERSOENLICH: "Persönlich",
};

const sourceLabels: Record<string, string> = {
  SHOP: "Shop",
  EMPFEHLUNG: "Empfehlung",
  AUSSENDIENST: "Außendienst",
  WEBSITE: "Website",
  SOCIAL_MEDIA: "Social Media",
  BESTANDSKUNDE: "Bestandskunde",
  SONSTIGE: "Sonstige",
};

const businessPotentialLabels: Record<string, string> = {
  NIEDRIG: "Niedrig",
  MITTEL: "Mittel",
  HOCH: "Hoch",
};
