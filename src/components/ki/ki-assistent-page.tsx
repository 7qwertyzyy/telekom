"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Bot, MessageSquare, Lightbulb, TrendingUp, Copy, CheckCircle, RefreshCw, Sparkles, Calendar } from "lucide-react";

export function KiAssistentPage() {
  const [activeType, setActiveType] = useState("whatsapp_text");
  const [input, setInput] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [briefing, setBriefing] = useState("");
  const [briefingLoading, setBriefingLoading] = useState(false);

  async function generateBriefing() {
    setBriefingLoading(true);
    setBriefing("");
    const res = await fetch("/api/ki", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "daily_briefing" }),
    });
    const data = await res.json();
    setBriefing(data.response || "");
    setBriefingLoading(false);
  }

  async function handleGenerate() {
    if (!input && !customerName) return;
    setLoading(true);
    setResponse("");

    const res = await fetch("/api/ki", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: activeType,
        input,
        customerData: { name: customerName || "Kunde" },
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

  const tools = [
    {
      type: "whatsapp_text",
      label: "WhatsApp-Text",
      icon: <MessageSquare className="h-5 w-5" />,
      description: "Professionelle Kundennachrichten in Sekunden",
      placeholder: "Situation beschreiben (z.B. 'Vertrag läuft in 90 Tagen aus, Kunde interessiert an neuem iPhone')",
    },
    {
      type: "objection_handling",
      label: "Einwandbehandlung",
      icon: <Bot className="h-5 w-5" />,
      description: "Antworten auf Kundeneinwände",
      placeholder: "Einwand des Kunden (z.B. 'Zu teuer' oder 'Ich bin zufrieden mit meinem Anbieter')",
    },
    {
      type: "summarize_notes",
      label: "Notizen zusammenfassen",
      icon: <Lightbulb className="h-5 w-5" />,
      description: "Gesprächsnotizen in CRM Text umwandeln",
      placeholder: "Stichpunkte des Gesprächs (z.B. 'will iPhone, Frau braucht Zusatzkarte, ruft Freitag zurück')",
    },
    {
      type: "upsell_analysis",
      label: "Upsell-Ideen",
      icon: <TrendingUp className="h-5 w-5" />,
      description: "Upsell-Potenziale für Kunden entdecken",
      placeholder: "Kundensituation beschreiben (z.B. 'Familie mit 2 Kindern, Mobilfunk aktiv, kein Festnetz')",
    },
  ];

  const activeTool = tools.find((t) => t.type === activeType);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Hero */}
      {/* Verlauf von einem dunklen Pink/Beere zu Ihrem Haupt-Pink #e20074 */}
      <div className="bg-gradient-to-r from-[#8a0047] to-[#e20074] rounded-2xl p-6 text-white shadow-lg shadow-pink-500/20">
        <div className="flex items-center gap-3 mb-3">
          {/* Icon-Container mit weißem Hintergrund für besseren Kontrast auf dem Pink */}
          <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
            <Bot className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">KI Sales Assistent</h2>
          </div>
        </div>
        <p className="text-pink-50 text-sm font-medium">
          Generiere WhatsApp Texte, Einwandbehandlungen, Gesprächszusammenfassungen und mehr
        </p>
      </div>



      {/* Tages-Briefing */}
      <Card className="border-[var(--primary)]/20">
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[var(--primary)]/10 rounded-xl">
                <Calendar className="h-5 w-5 text-[var(--primary)]" />
              </div>
              <div>
                <p className="font-semibold text-[var(--foreground)]">Tages-Briefing</p>
                <p className="text-xs text-[var(--muted-foreground)]">KI analysiert deine heutigen Prioritäten</p>
              </div>
            </div>
            <Button
              onClick={generateBriefing}
              disabled={briefingLoading}
              variant="outline"
              size="sm"
              className="flex-shrink-0 border-[var(--primary)]/30 text-[var(--primary)] hover:bg-[var(--primary)]/10"
            >
              {briefingLoading ? (
                <><RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />Erstelle…</>
              ) : (
                <><Sparkles className="h-3.5 w-3.5 mr-1.5" />{briefing ? "Neu generieren" : "Briefing starten"}</>
              )}
            </Button>
          </div>
          {briefing && (
            <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-1.5">
              {briefing.split("\n").filter(Boolean).map((line, i) => (
                <p key={i} className="text-sm text-[var(--foreground)] leading-relaxed">{line}</p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tool selector */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tools.map((tool) => (
          <button
            key={tool.type}
            onClick={() => { setActiveType(tool.type); setResponse(""); }}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              activeType === tool.type
                ? "border-[var(--primary)] bg-pink-100 dark:bg-[#3a0020]"
                : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)]/50"
            }`}
          >
            <div className={`mb-2 ${activeType === tool.type ? "text-[var(--primary)]" : "text-[var(--muted-foreground)]"}`}>
              {tool.icon}
            </div>
            <p className={`text-sm font-medium ${activeType === tool.type ? "text-[var(--primary)]" : "text-[var(--foreground)]"}`}>
              {tool.label}
            </p>
            <p className="text-xs text-[var(--muted-foreground)] mt-0.5 leading-tight">{tool.description}</p>
          </button>
        ))}
      </div>

      {/* Input */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <Label>Kundenname (optional)</Label>
            <Input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="z.B. Max Müller"
              className="max-w-xs"
            />
          </div>

          <div className="space-y-2">
            <Label>{activeTool?.label}</Label>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={activeTool?.placeholder}
              rows={4}
            />
          </div>

          <Button
            onClick={handleGenerate}
            disabled={loading || (!input && !customerName)}
            className="w-full bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-white disabled:opacity-40"
          >
            {loading ? (
              <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> KI arbeitet...</>
            ) : (
              <><Bot className="h-4 w-4 mr-2" /> Generieren</>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Response */}
      {response && (
        <Card className="border-[var(--primary)]/30">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-[var(--primary)]">
                <Bot className="h-5 w-5" />
                KI-Antwort
              </CardTitle>
              <Button variant="outline" size="sm" onClick={handleCopy}>
                {copied ? (
                  <><CheckCircle className="h-4 w-4 text-green-500 mr-1" /> Kopiert!</>
                ) : (
                  <><Copy className="h-4 w-4 mr-1" /> Kopieren</>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-[var(--muted)] rounded-xl p-4">
              <p className="text-[var(--foreground)] whitespace-pre-wrap leading-relaxed">{response}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
