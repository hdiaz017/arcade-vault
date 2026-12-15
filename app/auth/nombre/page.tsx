import type { Metadata } from "next";
import ChooseNameForm from "@/components/choose-name-form";

export const metadata: Metadata = { title: "Elige tu nombre" };

export default function ChooseNamePage() {
  return <ChooseNameForm />;
}
