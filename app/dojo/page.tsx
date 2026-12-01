import type { Metadata } from "next";
import DojoClient from "./DojoClient";

export const metadata: Metadata = { title: "Dojo — VERSO" };

export default function DojoPage() {
  return <DojoClient />;
}
