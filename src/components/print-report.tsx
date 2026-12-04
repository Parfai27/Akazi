"use client";

import { PrinterIcon } from "@/components/console/icons";
import { buttonQuiet } from "@/components/console/ui";

export function PrintReport() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`${buttonQuiet} print:hidden`}
    >
      <PrinterIcon className="size-4" />
      Print
    </button>
  );
}
