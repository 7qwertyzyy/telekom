"use client";

import { useState } from "react";
import Papa from "papaparse";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Upload, CheckCircle, AlertCircle, XCircle } from "lucide-react";

interface ImportDialogProps {
  onClose: () => void;
  onImported: () => void;
}

type ImportResult =
  | { success: true; imported: number; skipped: number; errors: string[] }
  | { success: false; error: string };

export function ImportDialog({ onClose, onImported }: ImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);

    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      delimiter: "",
      complete: (results) => {
        setPreview((results.data as Record<string, string>[]).slice(0, 3));
      },
    });
  }

  async function handleImport() {
    if (!file) return;
    setLoading(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: "",
      complete: async (results) => {
        try {
          const res = await fetch("/api/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customers: results.data }),
          });

          const data = await res.json();

          if (!res.ok) {
            setResult({ success: false, error: data.error || `Fehler ${res.status}` });
          } else {
            setResult({ success: true, imported: data.imported, skipped: data.skipped, errors: data.errors ?? [] });
          }
        } catch (err) {
          setResult({ success: false, error: "Netzwerkfehler beim Import" });
        } finally {
          setLoading(false);
        }
      },
    });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Kunden importieren (CSV)</DialogTitle>
        </DialogHeader>

        {!result ? (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
              <Upload className="h-10 w-10 text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-600 mb-2">CSV-Datei hochladen</p>
              <p className="text-xs text-gray-400 mb-4">
                Spalten: Vorname, Nachname, E-Mail, Telefon, Stadt, PLZ
              </p>
              <input
                type="file"
                accept=".csv,.xlsx"
                onChange={handleFileChange}
                className="hidden"
                id="csvFile"
              />
              <label htmlFor="csvFile">
                <Button variant="outline" size="sm" asChild>
                  <span className="cursor-pointer">Datei auswählen</span>
                </Button>
              </label>
              {file && (
                <p className="text-sm text-green-600 mt-2">✓ {file.name} ausgewählt</p>
              )}
            </div>

            {preview.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-600 mb-2">Vorschau (erste 3 Zeilen):</p>
                <div className="overflow-x-auto rounded-lg border border-gray-100">
                  <table className="text-xs w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        {Object.keys(preview[0]).slice(0, 5).map((k) => (
                          <th key={k} className="px-2 py-1.5 text-left text-gray-600">{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((row, i) => (
                        <tr key={i} className="border-t border-gray-50">
                          {Object.values(row).slice(0, 5).map((v, j) => (
                            <td key={j} className="px-2 py-1.5 truncate max-w-[100px]">{String(v)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : result.success === false ? (
          <div className="text-center py-6">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-semibold text-lg text-gray-900 mb-2">Import fehlgeschlagen</h3>
            <p className="text-sm text-red-600">{result.error}</p>
          </div>
        ) : (
          <div className="text-center py-6">
            {result.errors.length === 0 ? (
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
            ) : (
              <AlertCircle className="h-12 w-12 text-orange-500 mx-auto mb-3" />
            )}
            <h3 className="font-semibold text-lg text-gray-900 mb-2">Import abgeschlossen</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p>{result.imported} Kunden importiert</p>
              <p>{result.skipped} übersprungen (Duplikat/unvollständig)</p>
              {result.errors.length > 0 && (
                <p className="text-red-600">{result.errors.length} Fehler</p>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          {!result ? (
            <>
              <Button variant="outline" onClick={onClose}>Abbrechen</Button>
              <Button onClick={handleImport} disabled={!file || loading}>
                {loading ? "Importieren..." : "Importieren"}
              </Button>
            </>
          ) : (
            <Button onClick={result.success && result.imported > 0 ? onImported : onClose}>
              {result.success && result.imported > 0 ? "Fertig" : "Schließen"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
