"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, MessageSquare, Lightbulb, TrendingUp, RefreshCw, Copy, CheckCircle, AlertTriangle, Brain } from "lucide-react";

interface KiAssistentPanelProps {
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    currentMobileProvider: string | null;
    interestedInGlasfaser: boolean | null;
    interestedInMagentaTV: boolean | null;
    hasChildren: boolean | null;
    aiLeadScore: number | null;
    tags: string[];
    contracts?: { contractType: string; contractEnd: string | null; status: string }[];
  };
}

type KiType = "whatsapp_text" | "next_action" | "upsell_analysis" | "objection_handling" | "summarize_notes" | "lead_score" | "churn_risk";

export function KiAssistentPanel({ customer }: KiAssistentPanelProps) {
  const [activeType, setActiveType] = useState<KiType>("next_action");
  const [input, setInput] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const customerData = {
    name: `${customer.firstName} ${customer.lastName}`,
    phone: customer.phone,
    currentProvider: customer.currentMobileProvider,
    glasfaserInterest: customer.interestedInGlasfaser,
    magentaTVInterest: customer.interestedInMagentaTV,
    hasChildren: customer.hasChildren,
    currentLeadScore: customer.aiLeadScore,
    tags: customer.tags,
    contracts: customer.contracts?.map(c => ({
      type: c.contractType,
      end: c.contractEnd,
      status: c.status,
    })),
  };

  async function handleGenerate() {
    setLoading(true);
    setResponse("");

    const res = await fetch("/api/ki", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: activeType,
        customerId: customer.id,
        input,
        customerData,
      }),
    });

    const data = await res.json();
    setResponse(data.response || "Fehler beim Generieren");
    setLoading(false);
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const actions = [
    { type: "next_action" as KiType, label: "Nächste Aktion", icon: <Lightbulb className="h-4 w-4" />, placeholder: "" },
    { type: "whatsapp_text" as KiType, label: "WhatsApp-Text", icon: <MessageSquare className="h-4 w-4" />, placeholder: "Anlass beschreiben (z.B. VVL in 90 Tagen)..." },
    { type: "upsell_analysis" as KiType, label: "Upsell-Analyse", icon: <TrendingUp className="h-4 w-4" />, placeholder: "" },
    { type: "objection_handling" as KiType, label: "Einwandbehandlung", icon: <Bot className="h-4 w-4" />, placeholder: "Einwand des Kunden (z.B. 'Zu teuer')..." },
    { type: "summarize_notes" as KiType, label: "Notizen zusammenfassen", icon: <Bot className="h-4 w-4" />, placeholder: "Stichpunkte des Gesprächs eingeben..." },
    { type: "lead_score" as KiType, label: "Lead-Score berechnen", icon: <Brain className="h-4 w-4" />, placeholder: "" },
    { type: "churn_risk" as KiType, label: "Churn-Risiko", icon: <AlertTriangle className="h-4 w-4" />, placeholder: "" },
  ];

  const activeAction = actions.find(a => a.type === activeType);

  return (
    <div className="space-y-4">
      {/* KI-Funktionen */}
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action.type}
            onClick={() => { setActiveType(action.type); setResponse(""); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeType === action.type
                ? "bg-[var(--primary)] text-white"
                : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
            }`}
          >
            {action.icon}
            {action.label}
          </button>
        ))}
      </div>

      {/* Input */}
      {activeAction?.placeholder && (
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={activeAction.placeholder}
          rows={3}
          className="text-sm"
        />
      )}

      <Button onClick={handleGenerate} disabled={loading} className="w-full bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white disabled:opacity-40">
        {loading ? (
          <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Generiere...</>
        ) : (
          <><Bot className="h-4 w-4 mr-2" /> KI-Antwort generieren</>
        )}
      </Button>

      {/* Response */}
      {response && (
        <Card className="border-[var(--primary)]/30 bg-[var(--card)]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Bot className="h-4 w-4 text-[var(--primary)]" />
                KI-Empfehlung
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={handleCopy}>
                {copied ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">{response}</p>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-gray-400 text-center">
        KI-Empfehlungen sind Vorschläge und sollten vom Vertriebler geprüft werden.
      </p>
    </div>
  );
}
