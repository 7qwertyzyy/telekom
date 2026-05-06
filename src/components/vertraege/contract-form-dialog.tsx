"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface ContractFormDialogProps {
  customerId: string;
  onClose: () => void;
  onSaved: () => void;
  initialData?: Record<string, unknown>;
}

export function ContractFormDialog({ customerId, onClose, onSaved, initialData }: ContractFormDialogProps) {
  const [form, setForm] = useState({
    contractType: String(initialData?.contractType || "MOBILFUNK"),
    tariffName: String(initialData?.tariffName || ""),
    contractNumber: String(initialData?.contractNumber || ""),
    contractStart: initialData?.contractStart
      ? new Date(initialData.contractStart as string).toISOString().split("T")[0]
      : "",
    contractEnd: initialData?.contractEnd
      ? new Date(initialData.contractEnd as string).toISOString().split("T")[0]
      : "",
    cancellationPeriodDays: String(initialData?.cancellationPeriodDays || "90"),
    monthlyPrice: String(initialData?.monthlyPrice || ""),
    oneTimePayment: String(initialData?.oneTimePayment || ""),
    devicePurchased: Boolean(initialData?.devicePurchased || false),
    deviceName: String(initialData?.deviceName || ""),
    magentaEins: Boolean(initialData?.magentaEins || false),
    expectedProviderCommission: String(initialData?.expectedProviderCommission || ""),
    status: String(initialData?.status || "AKTIV"),
    notes: String(initialData?.notes || ""),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!initialData?.id;

  function update(key: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (!form.tariffName || !form.contractType) {
      setError("Tarifname und Vertragstyp sind Pflichtfelder");
      return;
    }
    setLoading(true);
    setError("");

    const url = isEdit ? `/api/vertraege/${initialData?.id}` : "/api/vertraege";
    const method = isEdit ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, customerId }),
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
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Vertrag bearbeiten" : "Neuer Vertrag"}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Vertragstyp *</Label>
            <Select value={form.contractType} onValueChange={(v) => update("contractType", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="MOBILFUNK">Mobilfunk</SelectItem>
                <SelectItem value="FESTNETZ">Festnetz</SelectItem>
                <SelectItem value="GLASFASER">Glasfaser</SelectItem>
                <SelectItem value="MAGENTA_TV">MagentaTV</SelectItem>
                <SelectItem value="ZUSATZKARTE">Zusatzkarte</SelectItem>
                <SelectItem value="BUSINESS_MOBILFUNK">Business Mobilfunk</SelectItem>
                <SelectItem value="BUSINESS_FESTNETZ">Business Festnetz</SelectItem>
                <SelectItem value="GERAET">Gerät</SelectItem>
                <SelectItem value="VERSICHERUNG">Versicherung</SelectItem>
                <SelectItem value="ZUBEHOER">Zubehör</SelectItem>
                <SelectItem value="SONSTIGES">Sonstiges</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Tarifname *</Label>
            <Input value={form.tariffName} onChange={(e) => update("tariffName", e.target.value)} placeholder="z.B. MagentaMobil M" />
          </div>

          <div className="space-y-2">
            <Label>Vertragsnummer</Label>
            <Input value={form.contractNumber} onChange={(e) => update("contractNumber", e.target.value)} placeholder="Optional" />
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => update("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="AKTIV">Aktiv</SelectItem>
                <SelectItem value="BALD_VERLAENGERBAR">Bald verlängerbar</SelectItem>
                <SelectItem value="VERLAENGERBAR">Verlängerbar</SelectItem>
                <SelectItem value="GEKUENDIGT">Gekündigt</SelectItem>
                <SelectItem value="VERLAENGERT">Verlängert</SelectItem>
                <SelectItem value="VERLOREN">Verloren</SelectItem>
                <SelectItem value="UNKLAR">Unklar</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Vertragsbeginn</Label>
            <Input type="date" value={form.contractStart} onChange={(e) => update("contractStart", e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Vertragsende</Label>
            <Input type="date" value={form.contractEnd} onChange={(e) => update("contractEnd", e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Kündigungsfrist (Tage)</Label>
            <Input
              type="number"
              value={form.cancellationPeriodDays}
              onChange={(e) => update("cancellationPeriodDays", e.target.value)}
              placeholder="90"
            />
          </div>

          <div className="space-y-2">
            <Label>Monatlicher Preis (€)</Label>
            <Input
              type="number"
              step="0.01"
              value={form.monthlyPrice}
              onChange={(e) => update("monthlyPrice", e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label>Einmalzahlung (€)</Label>
            <Input
              type="number"
              step="0.01"
              value={form.oneTimePayment}
              onChange={(e) => update("oneTimePayment", e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label>Erwartete Anbieterprovision (€)</Label>
            <Input
              type="number"
              step="0.01"
              value={form.expectedProviderCommission}
              onChange={(e) => update("expectedProviderCommission", e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label>Gerät</Label>
            <Input value={form.deviceName} onChange={(e) => update("deviceName", e.target.value)} placeholder="z.B. iPhone 16 Pro" />
          </div>

          <div className="flex items-center gap-4 pt-6">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.devicePurchased} onChange={(e) => update("devicePurchased", e.target.checked)} className="accent-[var(--primary)]" />
              Gerät gekauft
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.magentaEins} onChange={(e) => update("magentaEins", e.target.checked)} className="accent-[var(--primary)]" />
              MagentaEINS
            </label>
          </div>

          <div className="col-span-2 space-y-2">
            <Label>Notizen</Label>
            <Textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} rows={2} placeholder="Interne Notizen..." />
          </div>
        </div>

        {form.contractEnd && (
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
            <strong>Automatisch berechnet:</strong> Kündigungsfrist und Vertragsverlängerungs Datum werden automatisch berechnet
            Reminder Aufgaben werden für den Vertriebler erstellt
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Speichern..." : isEdit ? "Änderungen speichern" : "Vertrag anlegen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
