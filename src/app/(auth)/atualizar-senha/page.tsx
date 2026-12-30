import type { Metadata } from "next";
import { UpdatePasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Definir nova senha",
};

export default function UpdatePasswordPage() {
  return <UpdatePasswordForm />;
}
