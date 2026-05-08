"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface OfferFormDialogProps {
  customerId?: string;
  customerName?: string;
  onClose: () => void;
  onSaved: () => void;
  initialData?: Record<string, unknown>;
}

interface CustomerOption { id: string; firstName: string; lastName: string; }

export function OfferFormDialog({ customerId: initialCustomerId, customerName: initialCustomerName, onClose, onSaved, initialData }: OfferFormDialogProps) {
  const [selectedCustomerId, setSelectedCustomerId] = useState(initialCustomerId || "");
  const [selectedCustomerName, setSelectedCustomerName] = useState(initialCustomerName || "");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>([]);
  const [form, setForm] = useState({
    productName: String(initialData?.productName || ""),
    tariffName: String(initialData?.tariffName || ""),
    deviceName: String(initialData?.deviceName || ""),
    monthlyPrice: String(initialData?.monthlyPrice || ""),
    oneTimePayment: String(initialData?.oneTimePayment || ""),
    contractDuration: String(initialData?.contractDuration || "24"),
    expectedCommission: String(initialData?.expectedCommission || ""),
    validUntil: initialData?.validUntil
      ? new Date(initialData.validUntil as string).toISOString().split("T")[0]
      : "",
    followUpDate: initialData?.followUpDate
      ? new Date(initialData.followUpDate as string).toISOString().split("T")[0]
      : "",
    status: String(initialData?.status || "ERSTELLT"),
    notes: String(initialData?.notes || ""),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!initialData?.id;
  const needsCustomer = !initialCustomerId;

  useEffect(() => {
    if (!needsCustomer) return;
    const timeout = setTimeout(async () => {
      if (customerSearch.length < 2) { setCustomerOptions([]); return; }
      const res = await fetch(`/api/kunden?search=${encodeURIComponent(customerSearch)}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        setCustomerOptions(Array.isArray(data.customers) ? data.customers : []);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [customerSearch, needsCustomer]);

  function update(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (!form.productName) {
      setError("Produktname ist ein Pflichtfeld");
      return;
    }
    const cid = selectedCustomerId;
    if (!cid) {
      setError("Bitte einen Kunden auswählen");
      return;
    }
    setLoading(true);
    setError("");

    const url = isEdit ? `/api/angebote/${initialData?.id}` : "/api/angebote";
    const method = isEdit ? "PATCH" : "POST";

    const body = {
      customerId: cid,
      productName: form.productName,
      tariffName: form.tariffName || null,
      deviceName: form.deviceName || null,
      monthlyPrice: form.monthlyPrice ? parseFloat(form.monthlyPrice) : null,
      oneTimePayment: form.oneTimePayment ? parseFloat(form.oneTimePayment) : null,
      contractDuration: form.contractDuration ? parseInt(form.contractDuration) : null,
      expectedCommission: form.expectedCommission ? parseFloat(form.expectedCommission) : null,
      validUntil: form.validUntil || null,
      followUpDate: form.followUpDate || null,
      status: form.status,
      notes: form.notes || null,
    };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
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
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Angebot bearbeiten" : "Neues Angebot erstellen"}</DialogTitle>
          {selectedCustomerName && !needsCustomer && <p className="text-sm text-gray-500">Kunde: {selectedCustomerName}</p>}
        </DialogHeader>

        <div className="space-y-4">
          {needsCustomer && (
            <div className="space-y-2">
              <Label>Kunde *</Label>
              {selectedCustomerId ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded border border-green-200 flex-1">
                    {selectedCustomerName || "Ausgewählt"}
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={() => { setSelectedCustomerId(""); setSelectedCustomerName(""); }}>
                    Ändern
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Input
                    placeholder="Kundenname suchen..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                  />
                  {customerOptions.length > 0 && (
                    <div className="absolute z-50 top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-40 overflow-y-auto">
                      {customerOptions.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                          onClick={() => { setSelectedCustomerId(c.id); setSelectedCustomerName(`${c.firstName} ${c.lastName}`); setCustomerSearch(""); setCustomerOptions([]); }}
                        >
                          {c.firstName} {c.lastName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Produkt / Tarifname *</Label>
            <Input
              placeholder="z.B. MagentaMobil S, Glasfaser 250"
              value={form.productName}
              onChange={(e) => update("productName", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Tarif (optional)</Label>
              <Input
                placeholder="Tarifbezeichnung"
                value={form.tariffName}
                onChange={(e) => update("tariffName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Gerät (optional)</Label>
              <Input
                placeholder="z.B. iPhone 16 Pro"
                value={form.deviceName}
                onChange={(e) => update("deviceName", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Monatl. Preis (€)</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="39.99"
                value={form.monthlyPrice}
                onChange={(e) => update("monthlyPrice", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Einmalig (€)</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.oneTimePayment}
                onChange={(e) => update("oneTimePayment", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Laufzeit (Mo.)</Label>
              <Input
                type="number"
                placeholder="24"
                value={form.contractDuration}
                onChange={(e) => update("contractDuration", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Erw. Provision (€)</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="80.00"
                value={form.expectedCommission}
                onChange={(e) => update("expectedCommission", e.target.value)}
              />
            </div>
            {isEdit && (
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => update("status", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GESENDET">Gesendet</SelectItem>
                    <SelectItem value="INTERESSIERT">Interessiert</SelectItem>
                    <SelectItem value="WARTET_AUF_ANTWORT">Wartet auf Antwort</SelectItem>
                    <SelectItem value="ANGENOMMEN">Angenommen</SelectItem>
                    <SelectItem value="ABGELEHNT">Abgelehnt</SelectItem>
                    <SelectItem value="ABGELAUFEN">Abgelaufen</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Gültig bis</Label>
              <Input
                type="date"
                value={form.validUntil}
                onChange={(e) => update("validUntil", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Nachfassen am</Label>
              <Input
                type="date"
                value={form.followUpDate}
                onChange={(e) => update("followUpDate", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notizen</Label>
            <Textarea
              placeholder="Interne Notizen zum Angebot..."
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              rows={3}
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
            {loading ? "Speichern..." : isEdit ? "Aktualisieren" : "Angebot erstellen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
