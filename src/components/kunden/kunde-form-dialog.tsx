"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface KundeFormDialogProps {
  onClose: () => void;
  onSaved: () => void;
  isAdmin: boolean;
  initialData?: Record<string, unknown>;
}

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="col-span-2 pt-2">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-100 pb-1">
        {title}
      </p>
    </div>
  );
}

function CheckField({
  id, label, checked, onChange,
}: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--primary)]"
      />
      <Label htmlFor={id} className="font-normal cursor-pointer">{label}</Label>
    </div>
  );
}

export function KundeFormDialog({ onClose, onSaved, isAdmin, initialData }: KundeFormDialogProps) {
  const toDate = (v: unknown) =>
    v ? new Date(v as string).toISOString().split("T")[0] : "";

  const [form, setForm] = useState({
    // Grunddaten
    firstName: String(initialData?.firstName || ""),
    lastName: String(initialData?.lastName || ""),
    companyName: String(initialData?.companyName || ""),
    customerType: String(initialData?.customerType || "PRIVATKUNDE"),
    phone: String(initialData?.phone || ""),
    email: String(initialData?.email || ""),
    address: String(initialData?.address || ""),
    zip: String(initialData?.zip || ""),
    city: String(initialData?.city || ""),

    // Persönliche Details
    birthDate: toDate(initialData?.birthDate),
    maritalStatus: String(initialData?.maritalStatus || ""),
    householdSize: String(initialData?.householdSize || ""),
    hasChildren: initialData?.hasChildren === true,
    potentialAdditionalCards: initialData?.potentialAdditionalCards === true,

    // Kontakt
    preferredContact: String(initialData?.preferredContact || "TELEFON"),
    source: String(initialData?.source || "BESTANDSKUNDE"),
    nextContactAt: toDate(initialData?.nextContactAt),

    // Anbieter
    currentMobileProvider: String(initialData?.currentMobileProvider || ""),
    currentLandlineProvider: String(initialData?.currentLandlineProvider || ""),

    // Interessen
    interestedInMagentaTV: initialData?.interestedInMagentaTV === true,
    interestedInGlasfaser: initialData?.interestedInGlasfaser === true,
    interestedInDevice: initialData?.interestedInDevice === true,

    // Business
    contactPerson: String(initialData?.contactPerson || ""),
    industry: String(initialData?.industry || ""),
    employeeCount: String(initialData?.employeeCount || ""),
    possibleSimCards: String(initialData?.possibleSimCards || ""),
    currentProvider: String(initialData?.currentProvider || ""),
    needsLandline: initialData?.needsLandline === true,
    needsInternet: initialData?.needsInternet === true,
    needsMobile: initialData?.needsMobile === true,
    needsDevices: initialData?.needsDevices === true,
    businessPotential: String(initialData?.businessPotential || ""),

    // Verwaltung
    status: String(initialData?.status || "AKTIV"),
    tags: Array.isArray(initialData?.tags) ? (initialData.tags as string[]).join(", ") : "",
    notes: String(initialData?.notes || ""),
    gdprConsent: Boolean(initialData?.gdprConsent || false),
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!initialData?.id;
  const isBusiness = form.customerType === "FIRMA" || form.customerType === "SELBSTSTAENDIG";
  const isPrivate = form.customerType === "PRIVATKUNDE" || form.customerType === "FAMILIE";

  function update(key: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (!form.firstName || !form.lastName) {
      setError("Vor- und Nachname sind Pflichtfelder");
      return;
    }
    setLoading(true);
    setError("");

    const payload = {
      ...form,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      birthDate: form.birthDate ? new Date(form.birthDate).toISOString() : null,
      nextContactAt: form.nextContactAt ? new Date(form.nextContactAt).toISOString() : null,
      householdSize: form.householdSize ? parseInt(form.householdSize) : null,
      employeeCount: form.employeeCount ? parseInt(form.employeeCount) : null,
      possibleSimCards: form.possibleSimCards ? parseInt(form.possibleSimCards) : null,
      businessPotential: form.businessPotential || null,
      maritalStatus: form.maritalStatus || null,
      currentProvider: form.currentProvider || null,
      currentLandlineProvider: form.currentLandlineProvider || null,
      currentMobileProvider: form.currentMobileProvider || null,
    };

    const url = isEdit ? `/api/kunden/${initialData?.id}` : "/api/kunden";
    const method = isEdit ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Kunde bearbeiten" : "Neuer Kunde"}</DialogTitle>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 pr-1">
          <div className="grid grid-cols-2 gap-4 pb-2">

            {/* ── Grunddaten ── */}
            <SectionTitle title="Grunddaten" />

            <div className="space-y-2">
              <Label>Vorname *</Label>
              <Input value={form.firstName} onChange={(e) => update("firstName", e.target.value)} placeholder="Max" />
            </div>
            <div className="space-y-2">
              <Label>Nachname *</Label>
              <Input value={form.lastName} onChange={(e) => update("lastName", e.target.value)} placeholder="Mustermann" />
            </div>

            <div className="space-y-2">
              <Label>Kundentyp</Label>
              <Select value={form.customerType} onValueChange={(v) => update("customerType", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRIVATKUNDE">Privatkunde</SelectItem>
                  <SelectItem value="FAMILIE">Familie</SelectItem>
                  <SelectItem value="FIRMA">Firma</SelectItem>
                  <SelectItem value="SELBSTSTAENDIG">Selbstständig</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Firma / Organisation</Label>
              <Input value={form.companyName} onChange={(e) => update("companyName", e.target.value)} placeholder="Firma GmbH" />
            </div>

            <div className="space-y-2">
              <Label>Telefon</Label>
              <Input value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+49 171 1234567" />
            </div>
            <div className="space-y-2">
              <Label>E-Mail</Label>
              <Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="max@beispiel.de" />
            </div>

            <div className="space-y-2">
              <Label>Straße & Nr.</Label>
              <Input value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="Musterstraße 1" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>PLZ</Label>
                <Input value={form.zip} onChange={(e) => update("zip", e.target.value)} placeholder="12345" />
              </div>
              <div className="space-y-2">
                <Label>Stadt</Label>
                <Input value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Berlin" />
              </div>
            </div>

            {/* ── Persönliche Details (nur Privat/Familie) ── */}
            {isPrivate && (
              <>
                <SectionTitle title="Persönliche Details" />

                <div className="space-y-2">
                  <Label>Geburtsdatum</Label>
                  <Input type="date" value={form.birthDate} onChange={(e) => update("birthDate", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Familienstand</Label>
                  <Select value={form.maritalStatus} onValueChange={(v) => update("maritalStatus", v)}>
                    <SelectTrigger><SelectValue placeholder="Bitte wählen" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ledig">Ledig</SelectItem>
                      <SelectItem value="verheiratet">Verheiratet</SelectItem>
                      <SelectItem value="in_partnerschaft">In Partnerschaft</SelectItem>
                      <SelectItem value="geschieden">Geschieden</SelectItem>
                      <SelectItem value="verwitwet">Verwitwet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Haushaltsgröße</Label>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    value={form.householdSize}
                    onChange={(e) => update("householdSize", e.target.value)}
                    placeholder="z.B. 4"
                  />
                </div>
                <div className="space-y-2 flex flex-col justify-end gap-3">
                  <CheckField id="hasChildren" label="Hat Kinder" checked={form.hasChildren} onChange={(v) => update("hasChildren", v)} />
                  <CheckField id="potentialAdditionalCards" label="Potenzielle Zusatzkarten" checked={form.potentialAdditionalCards} onChange={(v) => update("potentialAdditionalCards", v)} />
                </div>
              </>
            )}

            {/* ── Business-Details (nur Firma/Selbstständig) ── */}
            {isBusiness && (
              <>
                <SectionTitle title="Business-Details" />

                <div className="space-y-2">
                  <Label>Ansprechpartner</Label>
                  <Input value={form.contactPerson} onChange={(e) => update("contactPerson", e.target.value)} placeholder="Max Mustermann" />
                </div>
                <div className="space-y-2">
                  <Label>Branche</Label>
                  <Input value={form.industry} onChange={(e) => update("industry", e.target.value)} placeholder="z.B. Einzelhandel, IT, ..." />
                </div>

                <div className="space-y-2">
                  <Label>Mitarbeiteranzahl</Label>
                  <Input
                    type="number"
                    min="1"
                    value={form.employeeCount}
                    onChange={(e) => update("employeeCount", e.target.value)}
                    placeholder="z.B. 25"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mögliche SIM-Karten</Label>
                  <Input
                    type="number"
                    min="1"
                    value={form.possibleSimCards}
                    onChange={(e) => update("possibleSimCards", e.target.value)}
                    placeholder="z.B. 10"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Geschäftspotenzial</Label>
                  <Select value={form.businessPotential} onValueChange={(v) => update("businessPotential", v)}>
                    <SelectTrigger><SelectValue placeholder="Bitte wählen" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NIEDRIG">Niedrig</SelectItem>
                      <SelectItem value="MITTEL">Mittel</SelectItem>
                      <SelectItem value="HOCH">Hoch</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Aktueller Anbieter (allgemein)</Label>
                  <Input value={form.currentProvider} onChange={(e) => update("currentProvider", e.target.value)} placeholder="z.B. Vodafone, O2, ..." />
                </div>

                <div className="col-span-2 space-y-2">
                  <Label className="text-sm text-gray-600">Bedarf</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <CheckField id="needsMobile" label="Mobilfunk" checked={form.needsMobile} onChange={(v) => update("needsMobile", v)} />
                    <CheckField id="needsLandline" label="Festnetz" checked={form.needsLandline} onChange={(v) => update("needsLandline", v)} />
                    <CheckField id="needsInternet" label="Internet / Glasfaser" checked={form.needsInternet} onChange={(v) => update("needsInternet", v)} />
                    <CheckField id="needsDevices" label="Geräte / Hardware" checked={form.needsDevices} onChange={(v) => update("needsDevices", v)} />
                  </div>
                </div>
              </>
            )}

            {/* ── Kontakt & Herkunft ── */}
            <SectionTitle title="Kontakt & Herkunft" />

            <div className="space-y-2">
              <Label>Bevorzugter Kontaktweg</Label>
              <Select value={form.preferredContact} onValueChange={(v) => update("preferredContact", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="TELEFON">Telefon</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  <SelectItem value="EMAIL">E-Mail</SelectItem>
                  <SelectItem value="PERSOENLICH">Persönlich</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quelle / Herkunft</Label>
              <Select value={form.source} onValueChange={(v) => update("source", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SHOP">Shop</SelectItem>
                  <SelectItem value="EMPFEHLUNG">Empfehlung</SelectItem>
                  <SelectItem value="AUSSENDIENST">Außendienst</SelectItem>
                  <SelectItem value="WEBSITE">Website</SelectItem>
                  <SelectItem value="SOCIAL_MEDIA">Social Media</SelectItem>
                  <SelectItem value="BESTANDSKUNDE">Bestandskunde</SelectItem>
                  <SelectItem value="SONSTIGE">Sonstige</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Nächster Kontakt (geplant)</Label>
              <Input type="date" value={form.nextContactAt} onChange={(e) => update("nextContactAt", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => update("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="AKTIV">Aktiv</SelectItem>
                  <SelectItem value="POTENZIELL">Potenziell</SelectItem>
                  <SelectItem value="INAKTIV">Inaktiv</SelectItem>
                  <SelectItem value="VERLOREN">Verloren</SelectItem>
                  <SelectItem value="GESPERRT">Gesperrt</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* ── Aktuelle Anbieter ── */}
            <SectionTitle title="Aktuelle Anbieter" />

            <div className="space-y-2">
              <Label>Mobilfunk-Anbieter</Label>
              <Input value={form.currentMobileProvider} onChange={(e) => update("currentMobileProvider", e.target.value)} placeholder="z.B. Vodafone, O2, ..." />
            </div>
            <div className="space-y-2">
              <Label>Festnetz-Anbieter</Label>
              <Input value={form.currentLandlineProvider} onChange={(e) => update("currentLandlineProvider", e.target.value)} placeholder="z.B. Vodafone, 1&1, ..." />
            </div>

            {/* ── Interessen ── */}
            <SectionTitle title="Interessen & Potenzial" />

            <div className="col-span-2 grid grid-cols-3 gap-3">
              <CheckField id="interestedInMagentaTV" label="MagentaTV" checked={form.interestedInMagentaTV} onChange={(v) => update("interestedInMagentaTV", v)} />
              <CheckField id="interestedInGlasfaser" label="Glasfaser" checked={form.interestedInGlasfaser} onChange={(v) => update("interestedInGlasfaser", v)} />
              <CheckField id="interestedInDevice" label="Gerätekauf" checked={form.interestedInDevice} onChange={(v) => update("interestedInDevice", v)} />
            </div>

            {/* ── Verwaltung ── */}
            <SectionTitle title="Verwaltung" />

            <div className="space-y-2">
              <Label>Tags (kommagetrennt)</Label>
              <Input value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder="Familie, Glasfaser, Business" />
            </div>
            <div className="space-y-2 flex flex-col justify-end">
              <CheckField id="gdpr" label="DSGVO-Einwilligung vorhanden" checked={form.gdprConsent} onChange={(v) => update("gdprConsent", v)} />
            </div>

            <div className="col-span-2 space-y-2">
              <Label>Notizen</Label>
              <Textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Interne Notizen..." rows={3} />
            </div>

          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mt-2">
            {error}
          </div>
        )}

        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Speichern..." : isEdit ? "Änderungen speichern" : "Kunde anlegen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
