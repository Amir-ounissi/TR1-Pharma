"use client";

import { Printer } from "lucide-react";
import css from "./document.module.css";

export function PrintButton() {
  return <button type="button" className={css.print} onClick={() => window.print()}>
    <Printer size={16} aria-hidden="true" /> Imprimer ou enregistrer en PDF
  </button>;
}
