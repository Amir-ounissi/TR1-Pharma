"use client";

import { useState } from "react";
import { fichePublique } from "@/lib/fiche-publique";

type Office = NonNullable<Awaited<ReturnType<typeof fichePublique>>>;
type Props = { siret?: string | null; name?: string | null; city?: string | null; create?: boolean };

function normalize(value?: string | null) {
  return (value || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
}

export function Annuaire({ siret, name, city, create = false }: Props) {
  const [record, setRecord] = useState<Office | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [entered, setEntered] = useState("");

  async function check() {
    const id = (siret || entered).replace(/\s/g, "");
    if (busy) return;
    if (!/^\d{14}$/.test(id)) {
      setMessage("Saisir les 14 chiffres du SIRET.");
      return;
    }
    setBusy(true);
    setRecord(null);
    setMessage("");
    try {
      const result = await fichePublique(id);
      setRecord(result);
      if (!result) setMessage("Aucune officine publique confirmée pour ce SIRET.");
      else if (result.closed) setMessage("Établissement fermé dans l’annuaire. Contrôler la reprise.");
      else if (!create && (normalize(result.legalName) !== normalize(name) || normalize(result.city) !== normalize(city))) {
        setMessage("Écart de nom ou de ville à vérifier avant toute modification.");
      }
    } catch {
      setMessage("Annuaire indisponible. Réessayer plus tard.");
    } finally {
      setBusy(false);
    }
  }

  function prefill(form: HTMLFormElement | null) {
    if (!form || !create || !record || record.closed) return;
    if (new FormData(form).get("existingPharmacyId")) {
      setMessage("Une pharmacie existante est déjà sélectionnée pour le rattachement.");
      return;
    }
    const inputs = Object.entries(record).flatMap(([key, value]) => {
      const field = form.elements.namedItem(key);
      return field instanceof HTMLInputElement && typeof value === "string" && value
        ? [{ field, value }] : [];
    });
    if (inputs.some(({ field, value }) => field.value && normalize(field.value) !== normalize(value))) {
      setMessage("Une valeur saisie diffère de l’annuaire. Vérifier la fiche avant de réessayer.");
      return;
    }
    for (const { field, value } of inputs) {
      if (!field.value) field.value = value;
    }
    setMessage("Champs préremplis. Vérifier avant de créer la fiche.");
  }

  return <div className="space-y-2 rounded-lg border p-3 text-sm sm:col-span-2">
    <div className="flex flex-wrap items-center gap-2">
      {!siret && <input aria-label="Identifiant de l’établissement à rechercher"
        className="h-9 max-w-full rounded-lg border px-3" placeholder="SIRET à vérifier"
        inputMode="numeric" disabled={busy} value={entered}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void check(); } }}
        onChange={(e) => { setEntered(e.target.value); setRecord(null); setMessage(""); }} />}
      <button type="button" className="min-h-9 font-semibold underline" disabled={busy} onClick={check}>
        {busy ? "Recherche…" : siret ? "Vérifier le SIRET" : "Consulter l’annuaire"}
      </button>
    </div>
    <p className="text-xs text-muted-foreground">Seul le SIRET est transmis à l’Annuaire des entreprises lors de la recherche.</p>
    <div role="status">{message}</div>
    {record && <div className="break-words">
      <strong>{record.legalName}</strong> {record.tradeName} · {record.siret}
      <p>{record.addressLine1} {record.postalCode} {record.city} {record.finessCode && " · FINESS " + record.finessCode}</p>
      {create && !record.closed && <button type="button" className="mt-2 min-h-9 font-semibold underline"
        onClick={(event) => prefill(event.currentTarget.form)}>Préremplir les champs vides</button>}
    </div>}
  </div>;
}
