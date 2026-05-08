"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, Phone, Edit, Trash2 } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";
import { OfferFormDialog } from "./offer-form-dialog";

interface Offer {
  id: string;
  productName: string;
  tariffName: string | null;
  deviceName: string | null;
  monthlyPrice: number | null;
  oneTimePayment: number | null;
  status: string;
  offerDate: string;
  validUntil: string | null;
  followUpDate: string | null;
  customer: { id: string; firstName: string; lastName: string; phone: string | null };
  user: { name: string };
}

const statusColors: Record<string, string> = {
  ERSTELLT: "bg-gray-100 text-gray-700",
  GESENDET: "bg-blue-100 text-blue-700",
  INTERESSIERT: "bg-purple-100 text-purple-700",
  WARTET_AUF_ANTWORT: "bg-yellow-100 text-yellow-700",
  ANGENOMMEN: "bg-green-100 text-green-700",
  ABGELEHNT: "bg-red-100 text-red-700",
  ABGELAUFEN: "bg-gray-100 text-gray-400",
};

export function AngeboteList({ userRole }: { userRole: string }) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editOffer, setEditOffer] = useState<Offer | null>(null);
  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  async function fetchOffers() {
    const res = await fetch("/api/angebote");
    const data = await res.json();
    setOffers(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { fetchOffers(); }, []);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/angebote/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchOffers();
  }

  async function deleteOffer(id: string) {
    if (!confirm("Angebot wirklich löschen?")) return;
    await fetch(`/api/angebote/${id}`, { method: "DELETE" });
    fetchOffers();
  }

  return (
    <>
    <div className="space-y-4">
      <div className="flex justify-between">
        <p className="text-sm text-gray-500">{offers.length} Angebote</p>
        <Button size="sm" onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-1" /> Neues Angebot
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Kunde</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Produkt</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Preis</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Angebotsdatum</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Nachfassen</th>
                {isAdmin && <th className="text-left px-4 py-3 font-medium text-gray-600">Vertriebler</th>}
                <th className="text-left px-4 py-3 font-medium text-gray-600">Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Lade...</td></tr>
              ) : offers.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Keine Angebote</td></tr>
              ) : (
                offers.map((o) => (
                  <tr key={o.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/kunden/${o.customer.id}`} className="font-medium hover:text-[var(--primary)]">
                        {o.customer.firstName} {o.customer.lastName}
                      </Link>
                      {o.customer.phone && (
                        <a href={`tel:${o.customer.phone}`} className="flex items-center gap-1 text-xs text-gray-400 hover:text-[var(--primary)] mt-0.5">
                          <Phone className="h-3 w-3" />{o.customer.phone}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.productName}</p>
                      {o.tariffName && <p className="text-xs text-gray-400">{o.tariffName}</p>}
                      {o.deviceName && <p className="text-xs text-gray-400">{o.deviceName}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[o.status] || "bg-gray-100"}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {o.monthlyPrice && <p className="text-sm font-medium">{formatCurrency(o.monthlyPrice)}/Mo.</p>}
                      {o.oneTimePayment && <p className="text-xs text-gray-400">{formatCurrency(o.oneTimePayment)} einmalig</p>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDate(o.offerDate)}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDate(o.followUpDate)}</td>
                    {isAdmin && <td className="px-4 py-3 text-xs text-gray-500">{o.user.name}</td>}
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="text-xs h-7 px-2"
                          onClick={() => setEditOffer(o)}>
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-xs h-7 px-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => deleteOffer(o.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                        {(o.status === "GESENDET" || o.status === "WARTET_AUF_ANTWORT" || o.status === "INTERESSIERT") && (
                          <>
                            <Button size="sm" variant="success" className="text-xs h-7"
                              onClick={() => updateStatus(o.id, "ANGENOMMEN")}>
                              ✓
                            </Button>
                            <Button size="sm" variant="outline" className="text-xs h-7"
                              onClick={() => updateStatus(o.id, "ABGELEHNT")}>
                              ✗
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>

    {showCreateDialog && (
      <OfferFormDialog
        onClose={() => setShowCreateDialog(false)}
        onSaved={() => { setShowCreateDialog(false); fetchOffers(); }}
      />
    )}

    {editOffer && (
      <OfferFormDialog
        customerId={editOffer.customer.id}
        customerName={`${editOffer.customer.firstName} ${editOffer.customer.lastName}`}
        initialData={{ ...editOffer, customerId: editOffer.customer.id }}
        onClose={() => setEditOffer(null)}
        onSaved={() => { setEditOffer(null); fetchOffers(); }}
      />
    )}
    </>
  );
}
