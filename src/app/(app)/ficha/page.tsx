import type { Metadata } from "next";
import { VisitSheet } from "@/features/visit/components/VisitSheet";

export const metadata: Metadata = { title: "Ficha de visita" };

// La ficha vive solo en el navegador: no lee ni escribe nada en la base (RGPD).
export default function Page() {
  return <VisitSheet />;
}
