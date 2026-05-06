import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { differenceInDays, format, addDays } from "date-fns";
import { de } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "–";
  return format(new Date(date), "dd.MM.yyyy", { locale: de });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "–";
  return format(new Date(date), "dd.MM.yyyy HH:mm", { locale: de });
}

export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount == null) return "–";
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(Number(amount));
}

export function daysUntil(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  return differenceInDays(new Date(date), new Date());
}

export function daysUntilLabel(date: Date | string | null | undefined): string {
  const days = daysUntil(date);
  if (days === null) return "–";
  if (days < 0) return `Vor ${Math.abs(days)} Tagen`;
  if (days === 0) return "Heute";
  if (days === 1) return "Morgen";
  return `In ${days} Tagen`;
}

export function calcCancellationDeadline(
  contractEnd: Date,
  cancellationPeriodDays: number = 90
): Date {
  return addDays(new Date(contractEnd), -cancellationPeriodDays);
}

export function calcRenewalPossibleFrom(
  contractEnd: Date,
  monthsBefore: number = 6
): Date {
  const d = new Date(contractEnd);
  d.setMonth(d.getMonth() - monthsBefore);
  return d;
}

export function getContractUrgency(
  contractEnd: Date | null | undefined
): "critical" | "urgent" | "soon" | "normal" | "none" {
  const days = daysUntil(contractEnd);
  if (days === null) return "none";
  if (days <= 30) return "critical";
  if (days <= 60) return "urgent";
  if (days <= 120) return "soon";
  if (days <= 180) return "normal";
  return "none";
}

export function generateInternalNumber(): string {
  const prefix = "KD";
  const num = Math.floor(Math.random() * 90000) + 10000;
  return `${prefix}-${num}`;
}

export const contractTypeLabels: Record<string, string> = {
  MOBILFUNK: "Mobilfunk",
  FESTNETZ: "Festnetz",
  GLASFASER: "Glasfaser",
  MAGENTA_TV: "MagentaTV",
  ZUSATZKARTE: "Zusatzkarte",
  BUSINESS_MOBILFUNK: "Business Mobilfunk",
  BUSINESS_FESTNETZ: "Business Festnetz",
  GERAET: "Gerät",
  VERSICHERUNG: "Versicherung",
  ZUBEHOER: "Zubehör",
  SONSTIGES: "Sonstiges",
};

export const opportunityTypeLabels: Record<string, string> = {
  VERTRAGSVERLAENGERUNG: "Vertragsverlängerung",
  NEUVERTRAG: "Neuvertrag",
  GLASFASER: "Glasfaser",
  FESTNETZ: "Festnetz",
  MAGENTA_TV: "MagentaTV",
  ZUSATZKARTE: "Zusatzkarte",
  GERAETEVERKAUF: "Geräteverkauf",
  ZUBEHOERVERKAUF: "Zubehörverkauf",
  VERSICHERUNG: "Versicherung",
  BUSINESS_TARIF: "Business-Tarif",
  TARIFWECHSEL: "Tarifwechsel",
  WINBACK: "Winback",
  EMPFEHLUNG: "Empfehlung",
  SONSTIGER_UPSELL: "Sonstiger Upsell",
};

export const taskTypeLabels: Record<string, string> = {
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

export const statusColors: Record<string, string> = {
  AKTIV: "bg-green-100 text-green-800",
  INAKTIV: "bg-gray-100 text-gray-800",
  POTENZIELL: "bg-blue-100 text-blue-800",
  VERLOREN: "bg-red-100 text-red-800",
  GESPERRT: "bg-orange-100 text-orange-800",
  OFFEN: "bg-yellow-100 text-yellow-800",
  ERLEDIGT: "bg-green-100 text-green-800",
  UEBERFAELLIG: "bg-red-100 text-red-800",
  VERSCHOBEN: "bg-gray-100 text-gray-800",
  NEU: "bg-blue-100 text-blue-800",
  KONTAKTIERT: "bg-purple-100 text-purple-800",
  ANGEBOT_ERSTELLT: "bg-indigo-100 text-indigo-800",
  WARTET_AUF_ANTWORT: "bg-yellow-100 text-yellow-800",
  NACHFASSEN_NOETIG: "bg-orange-100 text-orange-800",
  GEWONNEN: "bg-green-100 text-green-800",
  STORNIERT: "bg-gray-100 text-gray-800",
  ERHALTEN: "bg-green-100 text-green-800",
  TEILWEISE_ERHALTEN: "bg-yellow-100 text-yellow-800",
  ABWEICHEND: "bg-orange-100 text-orange-800",
  FREIGEGEBEN: "bg-blue-100 text-blue-800",
  AUSGEZAHLT: "bg-green-100 text-green-800",
  GESPERRT_PAY: "bg-red-100 text-red-800",
};
