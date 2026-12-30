import type { Metadata } from "next";
import { Brand } from "../../brand";
import { EnrolForm } from "./enrol-form";

export const metadata: Metadata = { title: "Two-step verification" };

export default function TwoStepPage() {
  return (
    <main className="page">
      <Brand sub="Leaders" />
      <EnrolForm />
    </main>
  );
}
