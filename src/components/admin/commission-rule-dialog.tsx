"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface CommissionRuleDialogProps {
  userId: string;
  userName: string;
  onClose: () => void;
  onSaved: () => void;
}

export function CommissionRuleDialog({ userId, userName, onClose, onSaved }: CommissionRuleDialogProps) {
  const [form, setForm] = useState({
    ruleName: "",
    ruleType: "FIXED",
    productType: "",
    fixedAmount: "",
    percentage: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (!form.ruleName || !form.ruleType) {
      setError("Regelname und Typ sind Pflicht");
      return;
    }
    if (form.ruleType === "FIXED" && !form.fixedAmount) {
      setError("Fixbetrag erforderlich");
      return;
    }
    if ((form.ruleType === "PERCENTAGE" || form.ruleType === "PRODUCT_PERCENTAGE") && !form.percentage) {
      setError("Prozentsatz erforderlich");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/admin/provisionsregeln", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, userId }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Fehler");
      setLoading(false);
      return;
    }

    onSaved();
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Provisionsregel für {userName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Regelname *</Label>
            <Input
              value={form.ruleName}
              onChange={(e) => setForm({ ...form, ruleName: e.target.value })}
              placeholder="z.B. Standard-Provision Mobilfunk"
            />
          </div>

          <div className="space-y-2">
            <Label>Regeltyp *</Label>
            <Select value={form.ruleType} onValueChange={(v) => setForm({ ...form, ruleType: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="FIXED">Fixbetrag pro Produkt</SelectItem>
                <SelectItem value="PERCENTAGE">Prozentualer Anteil (von Gesamtprovision)</SelectItem>
                <SelectItem value="PRODUCT_PERCENTAGE">Produktabhängiger Prozentwert</SelectItem>
                <SelectItem value="MANUAL">Manuelle Sonderregel</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.ruleType === "PRODUCT_PERCENTAGE" && (
            <div className="space-y-2">
              <Label>Produkt</Label>
              <Select value={form.productType} onValueChange={(v) => setForm({ ...form, productType: v })}>
                <SelectTrigger><SelectValue placeholder="Alle Produkte" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MOBILFUNK">Mobilfunk</SelectItem>
                  <SelectItem value="FESTNETZ">Festnetz</SelectItem>
                  <SelectItem value="GLASFASER">Glasfaser</SelectItem>
                  <SelectItem value="MAGENTA_TV">MagentaTV</SelectItem>
                  <SelectItem value="ZUSATZKARTE">Zusatzkarte</SelectItem>
                  <SelectItem value="BUSINESS_MOBILFUNK">Business Mobilfunk</SelectItem>
                  <SelectItem value="BUSINESS_FESTNETZ">Business Festnetz</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {form.ruleType === "FIXED" && (
            <div className="space-y-2">
              <Label>Fixbetrag (€) *</Label>
              <Input
                type="number"
                step="0.01"
                value={form.fixedAmount}
                onChange={(e) => setForm({ ...form, fixedAmount: e.target.value })}
                placeholder="z.B. 40.00"
              />
            </div>
          )}

          {(form.ruleType === "PERCENTAGE" || form.ruleType === "PRODUCT_PERCENTAGE") && (
            <div className="space-y-2">
              <Label>Prozentsatz (%) *</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={form.percentage}
                onChange={(e) => setForm({ ...form, percentage: e.target.value })}
                placeholder="z.B. 30"
              />
            </div>
          )}

          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
            <strong>Beispiel:</strong>
            {form.ruleType === "FIXED" && " Vertriebler bekommt für jeden Mobilfunkvertrag 40 € Provision."}
            {form.ruleType === "PERCENTAGE" && " Wenn der Shop 200 € Provision erhält, bekommt der Vertriebler 30% = 60 €."}
            {form.ruleType === "PRODUCT_PERCENTAGE" && " Glasfaser = 35%, Mobilfunk = 25% — je nach Produkt unterschiedlich."}
            {form.ruleType === "MANUAL" && " Admin kann bei jedem einzelnen Deal manuell eintragen."}
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Speichern..." : "Regel speichern"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
