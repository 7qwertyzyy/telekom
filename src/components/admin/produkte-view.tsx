"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Package, Edit2, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { formatCurrency, contractTypeLabels } from "@/lib/utils";

interface Product {
  id: string;
  productType: string;
  name: string;
  provider: string;
  defaultExpectedCommission: number | null;
  active: boolean;
  notes: string | null;
}

const typeGroups: Record<string, string[]> = {
  "Mobilfunk": ["MOBILFUNK", "ZUSATZKARTE", "BUSINESS_MOBILFUNK"],
  "Festnetz & Internet": ["FESTNETZ", "GLASFASER", "BUSINESS_FESTNETZ"],
  "Entertainment": ["MAGENTA_TV"],
  "Geräte & Zubehör": ["GERAET", "VERSICHERUNG", "ZUBEHOER"],
  "Sonstiges": ["SONSTIGES"],
};

export function ProdukteView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  async function fetchProducts() {
    const res = await fetch("/api/produkte");
    const data = await res.json();
    setProducts(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { fetchProducts(); }, []);

  async function toggleActive(product: Product) {
    await fetch(`/api/produkte/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !product.active }),
    });
    fetchProducts();
  }

  async function deleteProduct(id: string) {
    if (!confirm("Produkt wirklich löschen?")) return;
    await fetch(`/api/produkte/${id}`, { method: "DELETE" });
    fetchProducts();
  }

  const groupedProducts = Object.entries(typeGroups).map(([group, types]) => ({
    group,
    items: products.filter((p) => types.includes(p.productType)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{products.length} Produkte / Tarife</p>
        </div>
        <Button onClick={() => { setEditProduct(null); setShowForm(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Neues Produkt
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Lade Produkte...</div>
      ) : products.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-4">Noch keine Produkte angelegt</p>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" /> Erstes Produkt anlegen
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedProducts.map(({ group, items }) => (
            <div key={group}>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{group}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((product) => (
                  <Card
                    key={product.id}
                    className={`transition-opacity ${!product.active ? "opacity-50" : ""}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-gray-900 truncate">{product.name}</p>
                            {!product.active && (
                              <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded flex-shrink-0">
                                Inaktiv
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {contractTypeLabels[product.productType] || product.productType} · {product.provider}
                          </p>
                          {product.defaultExpectedCommission && (
                            <p className="text-sm font-medium text-green-700 mt-1">
                              Provision: {formatCurrency(product.defaultExpectedCommission)}
                            </p>
                          )}
                          {product.notes && (
                            <p className="text-xs text-gray-400 mt-1 truncate">{product.notes}</p>
                          )}
                        </div>

                        <div className="flex gap-1 flex-shrink-0 ml-2">
                          <button
                            onClick={() => toggleActive(product)}
                            className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-700 transition-colors"
                            title={product.active ? "Deaktivieren" : "Aktivieren"}
                          >
                            {product.active
                              ? <ToggleRight className="h-4 w-4 text-green-500" />
                              : <ToggleLeft className="h-4 w-4" />}
                          </button>
                          <button
                            onClick={() => { setEditProduct(product); setShowForm(true); }}
                            className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-700 transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => deleteProduct(product.id)}
                            className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <ProduktFormDialog
          product={editProduct}
          onClose={() => { setShowForm(false); setEditProduct(null); }}
          onSaved={() => { setShowForm(false); setEditProduct(null); fetchProducts(); }}
        />
      )}
    </div>
  );
}

function ProduktFormDialog({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    productType: product?.productType || "MOBILFUNK",
    name: product?.name || "",
    provider: product?.provider || "Telekom",
    defaultExpectedCommission: product?.defaultExpectedCommission
      ? String(product.defaultExpectedCommission)
      : "",
    notes: product?.notes || "",
    active: product?.active ?? true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    if (!form.name) { setError("Name ist Pflichtfeld"); return; }
    setLoading(true);
    setError("");

    const url = product ? `/api/produkte/${product.id}` : "/api/produkte";
    const method = product ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{product ? "Produkt bearbeiten" : "Neues Produkt"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Produkttyp *</Label>
            <Select
              value={form.productType}
              onValueChange={(v) => setForm({ ...form, productType: v })}
            >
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
            <Label>Tarifname / Produktname *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="z.B. MagentaMobil M 2025"
            />
          </div>

          <div className="space-y-2">
            <Label>Anbieter</Label>
            <Input
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
              placeholder="Telekom"
            />
          </div>

          <div className="space-y-2">
            <Label>Standard-Provision Anbieter (€)</Label>
            <Input
              type="number"
              step="0.01"
              value={form.defaultExpectedCommission}
              onChange={(e) => setForm({ ...form, defaultExpectedCommission: e.target.value })}
              placeholder="z.B. 150.00"
            />
            <p className="text-xs text-gray-400">
              Wird automatisch beim Anlegen eines Vertrags dieses Typs vorgeschlagen.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Notizen</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Interne Hinweise..."
              rows={2}
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="accent-[var(--primary)]"
            />
            Produkt aktiv
          </label>

          {error && <p className="text-red-600 text-sm">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Speichern..." : product ? "Änderungen speichern" : "Produkt anlegen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
