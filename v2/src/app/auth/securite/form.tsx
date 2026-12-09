"use client";

import { useActionState, useState } from "react";
import { beginAdminMfa, verifyAdminMfa } from "./actions";

function VerifyCode({ factorId }: { factorId: string }) {
  const [state, action, busy] = useActionState(verifyAdminMfa, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="factorId" value={factorId} />
      <label className="block text-sm font-medium" htmlFor={`code-${factorId}`}>Code à six chiffres</label>
      <input id={`code-${factorId}`} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className="block w-40 rounded-md border p-2" />
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={busy} className="rounded-md bg-slate-900 px-4 py-2 text-sm text-white">Vérifier le code</button>
    </form>
  );
}

type RegisteredFactor = { id: string; label: string };
export function AdminMfaForm({ factors }: { factors: RegisteredFactor[] }) {
  const [state, start, busy] = useActionState(beginAdminMfa, {});
  const [selectedId, selectId] = useState(factors[0]?.id);
  if (factors.length && selectedId) return (
    <div className="space-y-4">
      {factors.length > 1 ? <label className="block text-sm">
        Application d’authentification
        <select value={selectedId} onChange={(event) => selectId(event.target.value)} className="ml-2 rounded-md border p-2">
          {factors.map((factor) => <option key={factor.id} value={factor.id}>{factor.label}</option>)}
        </select>
      </label> : null}
      <VerifyCode key={selectedId} factorId={selectedId} />
    </div>
  );
  if (state.factorId && state.qrCode) {
    return (
      <div className="space-y-4">
        <p>Scanne ce code avec ton application d’authentification, puis saisis son premier code.</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- Supabase supplies an inline, per-account QR. */}
        <img src={state.qrCode} width={176} height={176} alt="QR pour configurer ton application d’authentification" />
        <details className="text-sm">
          <summary>Configurer sur ce téléphone sans scanner</summary>
          <p>Copie la clé suivante dans ton application d’authentification. Garde-la privée.</p>
          <code className="break-all">{state.secret}</code>
        </details>
        <VerifyCode factorId={state.factorId} />
      </div>
    );
  }
  return (
    <form action={start} className="space-y-3">
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={busy} className="rounded-md bg-slate-900 px-4 py-2 text-sm text-white">Configurer une application d’authentification</button>
    </form>
  );
}
