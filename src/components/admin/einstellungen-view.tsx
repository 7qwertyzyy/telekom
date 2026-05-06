"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Key, Settings, Bell, Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface ReminderRule {
  id: string;
  name: string;
  triggerType: string;
  daysOffset: number;
  taskTitle: string;
  taskType: string;
  active: boolean;
}

const taskTypeLabels: Record<string, string> = {
  ANRUF: "Anruf",
  WHATSAPP: "WhatsApp",
  EMAIL: "E-Mail",
  ANGEBOT_SENDEN: "Angebot senden",
  NACHFASSEN: "Nachfassen",
  VERTRAG_PRUEFEN: "Vertrag prüfen",
  PROVISION_PRUEFEN: "Provision prüfen",
  DOKUMENT_NACHREICHEN: "Dokument nachreichen",
  SONSTIGES: "Sonstiges",
};

const triggerTypeLabels: Record<string, string> = {
  DAYS_BEFORE_CONTRACT_END: "Tage vor Vertragsende",
  DAYS_AFTER_CONTRACT_END: "Tage nach Vertragsende",
  DAYS_AFTER_OFFER_SENT: "Tage nach Angebotssendung",
  DAYS_WITHOUT_CONTACT: "Tage ohne Kontakt",
  DAYS_AFTER_CLOSE: "Tage nach Abschluss",
};

export function EinstellungenView() {
  const [openaiKey, setOpenaiKey] = useState("");
  const [keySaved, setKeySaved] = useState(false);
  const [rules, setRules] = useState<ReminderRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [newRule, setNewRule] = useState({
    name: "",
    triggerType: "DAYS_BEFORE_CONTRACT_END",
    daysOffset: "120",
    taskTitle: "",
    taskType: "ANRUF",
  });
  const [showNewRuleForm, setShowNewRuleForm] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("openai_api_key");
    if (stored) setOpenaiKey(stored);
  }, []);

  useEffect(() => {
    fetch("/api/admin/reminder-regeln")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setRules(data);
        setRulesLoading(false);
      })
      .catch(() => setRulesLoading(false));
  }, []);

  function saveOpenAIKey() {
    localStorage.setItem("openai_api_key", openaiKey);
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 2000);
  }

  async function toggleRule(id: string, active: boolean) {
    await fetch(`/api/admin/reminder-regeln/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !active }),
    });
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, active: !active } : r)));
  }

  async function deleteRule(id: string) {
    if (!confirm("Regel wirklich löschen?")) return;
    await fetch(`/api/admin/reminder-regeln/${id}`, { method: "DELETE" });
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  async function createRule() {
    if (!newRule.name || !newRule.taskTitle) return;
    const res = await fetch("/api/admin/reminder-regeln", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newRule),
    });
    if (res.ok) {
      const rule = await res.json();
      setRules((prev) => [...prev, rule]);
      setNewRule({ name: "", triggerType: "DAYS_BEFORE_CONTRACT_END", daysOffset: "120", taskTitle: "", taskType: "ANRUF" });
      setShowNewRuleForm(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Systemeinstellungen</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Zentrale Konfiguration für KI, Automatisierungen und Darstellung.
        </p>
      </div>

      <Tabs defaultValue="ki">
        <TabsList className="grid h-auto grid-cols-1 gap-1 sm:grid-cols-3">
          <TabsTrigger value="ki">KI-Einstellungen</TabsTrigger>
          <TabsTrigger value="reminder">Reminder-Regeln</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
        </TabsList>

        <TabsContent value="ki">
          <Card className="border-gray-200 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                KI-Konfiguration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>OpenAI API-Key</Label>
                <Input
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-..."
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Für KI Funktionen: WhatsApp-Texte, Lead-Scoring, Einwandbehandlung.
                  Den Key erhalten Sie unter platform.openai.com
                </p>
              </div>

              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                <p className="font-medium mb-2">KI-Funktionen ohne API-Key:</p>
                <p className="text-xs">Das System enthält Fallback-Antworten für alle KI Funktionen.
                  Mit einem eigenem API Key werden die Antworten personalisierter und präziser.
                  Der Key wird lokal im Browser gespeichert.</p>
              </div>

              <Button onClick={saveOpenAIKey}>
                <Save className="h-4 w-4 mr-2" />
                {keySaved ? "Gespeichert!" : "Speichern"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reminder">
          <Card className="border-gray-200 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Automatische Reminder Regeln
              </CardTitle>
              <Button size="sm" onClick={() => setShowNewRuleForm(true)}>
                <Plus className="h-4 w-4 mr-1" /> Neue Regel
              </Button>
            </CardHeader>
            <CardContent>
              {rulesLoading ? (
                <p className="text-sm text-gray-400 text-center py-4">Lade Regeln...</p>
              ) : (
                <div className="space-y-3">
                  {rules.length === 0 && (
                    <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800 dark:border-yellow-900/60 dark:bg-yellow-950/40">
                      <p className="font-medium">Keine Regeln konfiguriert</p>
                      <p className="text-xs mt-1">Das System verwendet Standard-Regeln (180/120/90/60/30 Tage vor Vertragsende). Erstellen Sie eigene Regeln um diese zu überschreiben.</p>
                    </div>
                  )}
                  {rules.map((rule) => (
                    <div key={rule.id} className={`flex items-center justify-between rounded-lg p-3 border ${
                      rule.active
                        ? "bg-green-50 border-green-200 dark:bg-green-950/30 dark:border-green-900/60"
                        : "bg-gray-50 border-gray-200 dark:bg-gray-800/40 dark:border-gray-700"
                    }`}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{rule.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {rule.daysOffset} {triggerTypeLabels[rule.triggerType] || rule.triggerType}
                        </p>
                        <p className="text-xs text-gray-400">{rule.taskTitle} · {taskTypeLabels[rule.taskType] || rule.taskType}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-3">
                        <button
                          onClick={() => toggleRule(rule.id, rule.active)}
                          className={`text-sm ${rule.active ? "text-green-700" : "text-gray-400"}`}
                          title={rule.active ? "Deaktivieren" : "Aktivieren"}
                        >
                          {rule.active
                            ? <ToggleRight className="h-5 w-5" />
                            : <ToggleLeft className="h-5 w-5" />
                          }
                        </button>
                        <button
                          onClick={() => deleteRule(rule.id)}
                          className="text-red-400 hover:text-red-600"
                          title="Löschen"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {showNewRuleForm && (
                    <div className="border border-[var(--primary)]/30 rounded-lg p-4 space-y-3 bg-[var(--primary)]/5">
                      <p className="text-sm font-medium">Neue Reminder-Regel</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">Regelname *</Label>
                          <Input
                            className="mt-1 h-8 text-sm"
                            placeholder="z.B. VVL-Warnung"
                            value={newRule.name}
                            onChange={(e) => setNewRule((p) => ({ ...p, name: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Tage (Offset) *</Label>
                          <Input
                            className="mt-1 h-8 text-sm"
                            type="number"
                            placeholder="120"
                            value={newRule.daysOffset}
                            onChange={(e) => setNewRule((p) => ({ ...p, daysOffset: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs">Aufgaben-Titel *</Label>
                        <Input
                          className="mt-1 h-8 text-sm"
                          placeholder="z.B. Kunden wegen VVL kontaktieren"
                          value={newRule.taskTitle}
                          onChange={(e) => setNewRule((p) => ({ ...p, taskTitle: e.target.value }))}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={createRule}>Erstellen</Button>
                        <Button size="sm" variant="outline" onClick={() => setShowNewRuleForm(false)}>Abbrechen</Button>
                      </div>
                    </div>
                  )}

                  {rules.length === 0 && !showNewRuleForm && (
                    <p className="text-center text-xs text-gray-400 dark:text-gray-500 pt-2">
                      Standard-Regeln sind aktiv (180/120/90/60/30 Tage vor Vertragsende)
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system">
          <Card className="border-gray-200 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Systeminfo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Darstellung</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Dark Mode</p>
                  </div>
                  <ThemeToggle />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Version</p>
                  <p className="font-medium">TelecomSales OS 1.0.0</p>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Stack</p>
                  <p className="font-medium">Next.js 16 + Prisma 7 + PostgreSQL</p>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Authentifizierung</p>
                  <p className="font-medium">JWT (HttpOnly Cookie)</p>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <p className="text-xs text-gray-500 dark:text-gray-400">KI-Modell</p>
                  <p className="font-medium">GPT-4o-mini (OpenAI)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
