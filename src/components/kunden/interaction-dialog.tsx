"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface InteractionDialogProps {
  customerId: string;
  onClose: () => void;
  onSaved: () => void;
}

const typeLabels: Record<string, string> = {
  ANRUF: "Anruf",
  WHATSAPP: "WhatsApp",
  EMAIL: "E-Mail",
  MEETING: "Meeting / persönlich",
  NOTIZ: "Notiz",
};

export function InteractionDialog({ customerId, onClose, onSaved }: InteractionDialogProps) {
  const [type, setType] = useState("ANRUF");
  const [summary, setSummary] = useState("");
  const [result, setResult] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (!summary.trim()) {
      setError("Zusammenfassung ist ein Pflichtfeld");
      return;
    }
    setLoading(true);
    setError("");

    const res = await fetch("/api/interaktionen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId,
        type,
        summary: summary.trim(),
        result: result.trim() || null,
        nextStep: nextStep.trim() || null,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Fehler beim Speichern");
      setLoading(false);
      return;
    }

    onSaved();
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Kontakt dokumentieren</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Kontakttyp</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(typeLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Zusammenfassung *</Label>
            <Textarea
              placeholder="Was wurde besprochen? (z.B. Vertrag besprochen, Interesse an VVL gezeigt...)"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>Ergebnis (optional)</Label>
            <Textarea
              placeholder="Was ist das Ergebnis? (z.B. Angebot zugesagt, Termin vereinbart...)"
              value={result}
              onChange={(e) => setResult(e.target.value)}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label>Nächster Schritt (optional)</Label>
            <Textarea
              placeholder="Was passiert als nächstes? (z.B. Rückruf am Freitag, Angebot senden...)"
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              rows={2}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Speichern..." : "Kontakt speichern"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
