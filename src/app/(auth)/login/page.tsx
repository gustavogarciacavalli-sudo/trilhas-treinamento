import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Entrar",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erro?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.erro === "link-invalido-ou-expirado"
      ? "O link de confirmação ou recuperação expirou. Solicite um novo link."
      : undefined;

  return <LoginForm nextPath={params.next || "/dashboard"} initialError={initialError} />;
}
