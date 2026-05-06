"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface TaskFormDialogProps {
  customerId?: string;
  onClose: () => void;
  onSaved: () => void;
}

export function TaskFormDialog({ customerId, onClose, onSaved }: TaskFormDialogProps) {
  const [form, setForm] = useState({
    title: "",
    taskType: "ANRUF",
    priority: "MITTEL",
    dueDate: new Date().toISOString().split("T")[0],
    dueTime: "",
    resultNote: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!form.title) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/aufgaben", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, customerId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || "Fehler beim Erstellen der Aufgabe");
        return;
      }
      onSaved();
    } catch {
      setError("Netzwerkfehler. Bitte erneut versuchen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Neue Aufgabe</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Titel *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="z.B. Kunde anrufen wegen VVL"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Aufgabentyp</Label>
              <Select value={form.taskType} onValueChange={(v) => setForm({ ...form, taskType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ANRUF">Anruf</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  <SelectItem value="EMAIL">E-Mail</SelectItem>
                  <SelectItem value="ANGEBOT_SENDEN">Angebot senden</SelectItem>
                  <SelectItem value="NACHFASSEN">Nachfassen</SelectItem>
                  <SelectItem value="VERTRAG_PRUEFEN">Vertrag prüfen</SelectItem>
                  <SelectItem value="PROVISION_PRUEFEN">Provision prüfen</SelectItem>
                  <SelectItem value="DOKUMENT_NACHREICHEN">Dokument nachreichen</SelectItem>
                  <SelectItem value="SONSTIGES">Sonstiges</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Priorität</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NIEDRIG">Niedrig</SelectItem>
                  <SelectItem value="MITTEL">Mittel</SelectItem>
                  <SelectItem value="HOCH">Hoch</SelectItem>
                  <SelectItem value="SEHR_HOCH">Sehr Hoch</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Fälligkeitsdatum</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>

            <div className="space-y-2">
              <Label>Uhrzeit (optional)</Label>
              <Input type="time" value={form.dueTime} onChange={(e) => setForm({ ...form, dueTime: e.target.value })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notiz (optional)</Label>
            <Textarea
              value={form.resultNote}
              onChange={(e) => setForm({ ...form, resultNote: e.target.value })}
              placeholder="Zusätzliche Informationen..."
              rows={2}
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 px-1">{error}</p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading || !form.title}>
            {loading ? "Speichern..." : "Aufgabe erstellen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
