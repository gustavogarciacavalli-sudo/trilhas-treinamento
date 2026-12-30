"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export interface AuthActionResult {
  error?: string;
  success?: string;
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos. Verifique seus dados e tente novamente.";
  }
  if (lower.includes("user already registered") || lower.includes("already exists")) {
    return "Este e-mail já possui cadastro. Faça login ou recupere sua senha.";
  }
  if (lower.includes("email not confirmed")) {
    return "Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada.";
  }
  if (lower.includes("password should be at least")) {
    return "A senha deve ter no mínimo 6 caracteres.";
  }
  if (lower.includes("same password") || lower.includes("different from the old")) {
    return "A nova senha deve ser diferente da senha anterior.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Muitas tentativas em sequência. Aguarde alguns instantes antes de tentar novamente.";
  }
  return "Não foi possível concluir a solicitação. Verifique os dados informados.";
}

async function resolveOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function signInAction(formData: FormData): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "O Supabase ainda não está configurado neste ambiente (.env.local ausente).",
    };
  }

  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const nextPath = String(formData.get("next") || "/dashboard");

  if (!email || !password) {
    return { error: "Preencha seu e-mail e sua senha." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//")
    ? nextPath
    : "/dashboard";

  redirect(safeNext);
}

export async function signUpAction(formData: FormData): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "O Supabase ainda não está configurado neste ambiente (.env.local ausente).",
    };
  }

  const fullName = String(formData.get("fullName") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  const nextPath = String(formData.get("next") || "/dashboard");
  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/dashboard";

  if (fullName.length < 2) {
    return { error: "Informe seu nome completo." };
  }
  if (!email) {
    return { error: "Informe um e-mail válido." };
  }
  if (password.length < 6) {
    return { error: "A senha deve ter pelo menos 6 caracteres." };
  }
  if (password !== confirmPassword) {
    return { error: "As senhas digitadas não conferem." };
  }

  const origin = await resolveOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
    },
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  // Caso a confirmação de e-mail esteja desativada no projeto Supabase, já há sessão ativa
  if (data.session) {
    redirect(safeNext);
  }

  return {
    success:
      "Conta criada com sucesso! Enviamos um link de confirmação para o seu e-mail.",
  };
}

export async function requestPasswordResetAction(
  formData: FormData
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "O Supabase ainda não está configurado neste ambiente (.env.local ausente).",
    };
  }

  const email = String(formData.get("email") || "").trim();
  if (!email) {
    return { error: "Informe o e-mail cadastrado na sua conta." };
  }

  const origin = await resolveOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/atualizar-senha`,
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  return {
    success:
      "Se o e-mail estiver cadastrado, você receberá em instantes um link para redefinir sua senha.",
  };
}

export async function updatePasswordAction(
  formData: FormData
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "O Supabase ainda não está configurado neste ambiente (.env.local ausente).",
    };
  }

  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (password.length < 6) {
    return { error: "A nova senha deve ter pelo menos 6 caracteres." };
  }
  if (password !== confirmPassword) {
    return { error: "As senhas digitadas não conferem." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  redirect("/dashboard");
}

export async function signInWithMagicLinkAction(
  formData: FormData
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      error: "O serviço de autenticação não está disponível neste ambiente.",
    };
  }

  const email = String(formData.get("email") || "").trim();
  const nextPath = String(formData.get("next") || "/dashboard");
  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/dashboard";

  if (!email) {
    return { error: "Informe seu e-mail cadastrado." };
  }

  const origin = await resolveOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
    },
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  return {
    success:
      "Enviamos um link de acesso rápido para o seu e-mail. Abra sua caixa de entrada para entrar sem senha.",
  };
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
