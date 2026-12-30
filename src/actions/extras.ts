"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { CertificateRecord } from "@/types/database";

function makeValidationCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (len: number) => {
    const bytes = crypto.randomBytes(len);
    let out = "";
    for (let i = 0; i < len; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  };
  return `VP-${pick(4)}-${pick(4)}-${pick(4)}`;
}

// ============================================================================
// AVALIAÇÃO "ISSO RESOLVEU?" POR AULA
// ============================================================================
export async function submitLessonFeedbackAction(input: {
  lesson_id: string;
  helpful: boolean;
  comment?: string;
}): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase.from("lesson_feedback").upsert(
    {
      user_id: user.id,
      lesson_id: input.lesson_id,
      helpful: input.helpful,
      comment: (input.comment || "").trim().slice(0, 500),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" }
  );

  if (error) {
    if (error.code === "PGRST205" || error.message?.includes("lesson_feedback")) {
      return {
        error:
          "Avaliações ainda não foram ativadas no banco (execute a migration 0006).",
      };
    }
    return { error: "Não foi possível salvar sua avaliação." };
  }

  revalidatePath("/admin/relatorios");
  return { success: true };
}

// ============================================================================
// EMISSÃO DE CERTIFICADO COM CÓDIGO DE VALIDAÇÃO ÚNICO
// ============================================================================
export async function issueCertificateAction(input: {
  trail_id: string;
  trail_title: string;
  student_name: string;
  lesson_count: number;
  total_duration_seconds: number;
}): Promise<{
  success?: boolean;
  certificate?: CertificateRecord;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada." };

  // Verifica se já existe certificado emitido para esta trilha
  const { data: existing, error: existingErr } = await supabase
    .from("certificates")
    .select("*")
    .eq("user_id", user.id)
    .eq("trail_id", input.trail_id)
    .maybeSingle<CertificateRecord>();

  if (existingErr && (existingErr.code === "PGRST205" || existingErr.message?.includes("certificates"))) {
    return {
      error:
        "Execute a migration 0006 no Supabase para habilitar certificados com código de validação.",
    };
  }

  if (existing) {
    return { success: true, certificate: existing };
  }

  const validationCode = makeValidationCode();
  const { data: created, error } = await supabase
    .from("certificates")
    .insert({
      user_id: user.id,
      trail_id: input.trail_id,
      validation_code: validationCode,
      student_name: input.student_name.trim() || "Aluno",
      trail_title: input.trail_title,
      lesson_count: input.lesson_count,
      total_duration_seconds: input.total_duration_seconds,
    })
    .select("*")
    .single<CertificateRecord>();

  if (error || !created) {
    return { error: "Não foi possível emitir o certificado agora." };
  }

  revalidatePath("/certificados");
  return { success: true, certificate: created };
}

// ============================================================================
// LGPD: EXCLUSÃO DA PRÓPRIA CONTA PELO USUÁRIO
// ============================================================================
export async function deleteOwnAccountAction(confirmationText: string): Promise<{
  error?: string;
}> {
  if (confirmationText.trim().toUpperCase() !== "EXCLUIR") {
    return { error: 'Digite "EXCLUIR" em maiúsculas para confirmar.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient.auth.admin.deleteUser(user.id);

  if (error) {
    return {
      error: "Não foi possível excluir sua conta agora. Tente novamente ou fale com o suporte.",
    };
  }

  await supabase.auth.signOut();
  redirect("/login");
}
