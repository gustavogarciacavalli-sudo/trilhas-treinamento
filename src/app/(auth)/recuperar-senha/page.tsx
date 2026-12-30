import type { Metadata } from "next";
import { RecoverPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Recuperar senha",
};

export default function RecoverPasswordPage() {
  return <RecoverPasswordForm />;
}
