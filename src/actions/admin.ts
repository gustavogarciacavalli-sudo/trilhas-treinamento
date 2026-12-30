"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { extractYoutubeId, parseDurationToSeconds, slugify } from "@/lib/utils";
import type { UserRole } from "@/types/database";

export interface AdminActionResult<T = undefined> {
  success?: boolean;
  message?: string;
  error?: string;
  data?: T;
}

function revalidateAllAcademyPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/trilhas");
  revalidatePath("/conta");
  revalidatePath("/admin");
  revalidatePath("/admin/kits");
  revalidatePath("/admin/trilhas");
  revalidatePath("/admin/codigos");
  revalidatePath("/admin/usuarios");
}

function generateReadableCode(prefix: string): string {
  const cleanPrefix = prefix
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8) || "VP";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I para evitar confusão no WhatsApp
  const pick = (len: number) => {
    const bytes = crypto.randomBytes(len);
    let out = "";
    for (let i = 0; i < len; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  };
  return `${cleanPrefix}-${pick(4)}-${pick(4)}`;
}

// ============================================================================
// KITS & VÍNCULO N:N COM TRILHAS
// ============================================================================
export async function saveKitAction(input: {
  id?: string;
  name: string;
  slug?: string;
  description: string;
  badge_label: string;
  is_active: boolean;
  trail_ids: string[];
}): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const name = input.name.trim();
    if (name.length < 2) {
      return { error: "Informe o nome do kit." };
    }

    const slug = slugify(input.slug?.trim() || name);
    if (!slug) {
      return { error: "Não foi possível gerar um identificador válido para o kit." };
    }

    const supabase = await createClient();
    let kitId = input.id;

    if (kitId) {
      const { error } = await supabase
        .from("kits")
        .update({
          name,
          slug,
          description: input.description.trim(),
          badge_label: input.badge_label.trim() || "Kit",
          is_active: input.is_active,
        })
        .eq("id", kitId);

      if (error) {
        return { error: error.code === "23505" ? "Já existe um kit com esse identificador (slug)." : "Não foi possível atualizar o kit." };
      }
    } else {
      const { data, error } = await supabase
        .from("kits")
        .insert({
          name,
          slug,
          description: input.description.trim(),
          badge_label: input.badge_label.trim() || "Kit",
          is_active: input.is_active,
        })
        .select("id")
        .single();

      if (error || !data) {
        return { error: error?.code === "23505" ? "Já existe um kit com esse identificador (slug)." : "Não foi possível criar o kit." };
      }
      kitId = data.id;
    }

    // Sincroniza kit_trails (N:N)
    const { error: deleteErr } = await supabase
      .from("kit_trails")
      .delete()
      .eq("kit_id", kitId);
    if (deleteErr) {
      return { error: "Kit salvo, mas houve erro ao atualizar as trilhas vinculadas." };
    }

    const uniqueTrailIds = Array.from(new Set(input.trail_ids.filter(Boolean)));
    if (uniqueTrailIds.length > 0) {
      const { error: insertErr } = await supabase.from("kit_trails").insert(
        uniqueTrailIds.map((trail_id) => ({
          kit_id: kitId!,
          trail_id,
        }))
      );
      if (insertErr) {
        return { error: "Kit salvo, mas houve erro ao vincular as trilhas selecionadas." };
      }
    }

    revalidateAllAcademyPaths();
    return { success: true, message: input.id ? "Kit atualizado!" : "Kit criado!" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao salvar kit." };
  }
}

export async function deleteKitAction(kitId: string): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("kits").delete().eq("id", kitId);
    if (error) {
      return { error: "Não foi possível excluir o kit." };
    }
    revalidateAllAcademyPaths();
    return { success: true, message: "Kit excluído." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao excluir kit." };
  }
}

// ============================================================================
// TRILHAS
// ============================================================================
export async function saveTrailAction(input: {
  id?: string;
  title: string;
  slug?: string;
  description: string;
  thumbnail_url?: string | null;
  order_index: number;
  is_published: boolean;
}): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const title = input.title.trim();
    if (title.length < 2) {
      return { error: "Informe o título da trilha." };
    }
    const slug = slugify(input.slug?.trim() || title);
    if (!slug) {
      return { error: "Identificador (slug) inválido." };
    }

    const supabase = await createClient();
    const payload = {
      title,
      slug,
      description: input.description.trim(),
      thumbnail_url: input.thumbnail_url || null,
      order_index: Number.isFinite(input.order_index) ? Math.round(input.order_index) : 0,
      is_published: input.is_published,
    };

    if (input.id) {
      const { error } = await supabase.from("trails").update(payload).eq("id", input.id);
      if (error) {
        return { error: error.code === "23505" ? "Já existe uma trilha com esse slug." : "Erro ao atualizar trilha." };
      }
    } else {
      const { error } = await supabase.from("trails").insert(payload);
      if (error) {
        return { error: error.code === "23505" ? "Já existe uma trilha com esse slug." : "Erro ao criar trilha." };
      }
    }

    revalidateAllAcademyPaths();
    return { success: true, message: input.id ? "Trilha atualizada!" : "Trilha criada!" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao salvar trilha." };
  }
}

export async function deleteTrailAction(trailId: string): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("trails").delete().eq("id", trailId);
    if (error) {
      return { error: "Não foi possível excluir a trilha." };
    }
    revalidateAllAcademyPaths();
    return { success: true, message: "Trilha excluída." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao excluir trilha." };
  }
}

// ============================================================================
// CURSOS (TABELA MODULES)
// ============================================================================
export async function saveCourseAction(input: {
  id?: string;
  trail_id: string;
  title: string;
  description: string;
  thumbnail_url?: string | null;
  order_index: number;
}): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const title = input.title.trim();
    if (title.length < 2) {
      return { error: "Informe o nome do curso." };
    }
    if (!input.trail_id) {
      return { error: "Selecione a trilha do curso." };
    }

    const supabase = await createClient();
    const payload = {
      trail_id: input.trail_id,
      title,
      description: input.description.trim(),
      thumbnail_url: input.thumbnail_url || null,
      order_index: Number.isFinite(input.order_index) ? Math.round(input.order_index) : 0,
    };

    if (input.id) {
      const { error } = await supabase.from("modules").update(payload).eq("id", input.id);
      if (error) return { error: "Não foi possível atualizar o curso." };
    } else {
      const { error } = await supabase.from("modules").insert(payload);
      if (error) return { error: "Não foi possível criar o curso." };
    }

    revalidateAllAcademyPaths();
    return { success: true, message: input.id ? "Curso atualizado!" : "Curso criado!" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao salvar curso." };
  }
}

export async function deleteCourseAction(courseId: string): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("modules").delete().eq("id", courseId);
    if (error) return { error: "Não foi possível excluir o curso." };
    revalidateAllAcademyPaths();
    return { success: true, message: "Curso excluído." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao excluir curso." };
  }
}

// ============================================================================
// AULAS (TABELA LESSONS)
// ============================================================================
export async function saveLessonAction(input: {
  id?: string;
  module_id: string;
  title: string;
  description: string;
  youtube_input: string;
  duration_input: string;
  order_index: number;
  is_published: boolean;
}): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const title = input.title.trim();
    if (title.length < 2) {
      return { error: "Informe o título da aula." };
    }
    if (!input.module_id) {
      return { error: "Selecione o curso desta aula." };
    }

    const youtube_id = extractYoutubeId(input.youtube_input);
    if (youtube_id.length < 5) {
      return { error: "Informe um ID ou link válido do YouTube." };
    }

    const duration_seconds = parseDurationToSeconds(input.duration_input);
    const supabase = await createClient();

    const payload = {
      module_id: input.module_id,
      title,
      description: input.description.trim(),
      youtube_id,
      duration_seconds,
      order_index: Number.isFinite(input.order_index) ? Math.round(input.order_index) : 0,
      is_published: input.is_published,
    };

    if (input.id) {
      const { error } = await supabase.from("lessons").update(payload).eq("id", input.id);
      if (error) return { error: "Não foi possível atualizar a aula." };
    } else {
      const { error } = await supabase.from("lessons").insert(payload);
      if (error) return { error: "Não foi possível criar a aula." };
    }

    revalidateAllAcademyPaths();
    return { success: true, message: input.id ? "Aula atualizada!" : "Aula criada!" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao salvar aula." };
  }
}

export async function deleteLessonAction(lessonId: string): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
    if (error) return { error: "Não foi possível excluir a aula." };
    revalidateAllAcademyPaths();
    return { success: true, message: "Aula excluída." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao excluir aula." };
  }
}

// ============================================================================
// CÓDIGOS DE ATIVAÇÃO
// ============================================================================
export async function generateActivationCodesAction(input: {
  kit_id: string;
  quantity: number;
  prefix: string;
  custom_code?: string;
  expires_at?: string | null;
}): Promise<AdminActionResult<string[]>> {
  try {
    const admin = await requireAdmin();
    if (!input.kit_id) {
      return { error: "Selecione o kit que este código irá liberar." };
    }

    const supabase = await createClient();
    const expiresAtIso = input.expires_at
      ? new Date(`${input.expires_at}T23:59:59-03:00`).toISOString()
      : null;

    const customCode = input.custom_code
      ?.toUpperCase()
      .replace(/\s+/g, "")
      .trim();

    if (customCode) {
      if (customCode.length < 4) {
        return { error: "O código personalizado precisa ter ao menos 4 caracteres." };
      }
      const { error } = await supabase.from("activation_codes").insert({
        code: customCode,
        kit_id: input.kit_id,
        is_active: true,
        expires_at: expiresAtIso,
        created_by: admin.userId,
      });

      if (error) {
        return {
          error:
            error.code === "23505"
              ? `O código "${customCode}" já existe.`
              : "Não foi possível criar o código.",
        };
      }

      revalidateAllAcademyPaths();
      return {
        success: true,
        message: `Código ${customCode} criado com sucesso!`,
        data: [customCode],
      };
    }

    const qty = Math.max(1, Math.min(100, Math.round(input.quantity || 1)));
    const generated = new Set<string>();
    while (generated.size < qty) {
      generated.add(generateReadableCode(input.prefix || "VP"));
    }

    const codesList = Array.from(generated);
    const rows = codesList.map((code) => ({
      code,
      kit_id: input.kit_id,
      is_active: true,
      expires_at: expiresAtIso,
      created_by: admin.userId,
    }));

    const { error } = await supabase.from("activation_codes").insert(rows);
    if (error) {
      return { error: "Não foi possível gerar os códigos. Tente novamente." };
    }

    revalidateAllAcademyPaths();
    return {
      success: true,
      message: `${codesList.length} ${codesList.length === 1 ? "código gerado" : "códigos gerados"} com sucesso!`,
      data: codesList,
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao gerar códigos." };
  }
}

export async function toggleActivationCodeStatusAction(
  codeId: string,
  isActive: boolean
): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("activation_codes")
      .update({ is_active: isActive })
      .eq("id", codeId);

    if (error) return { error: "Não foi possível atualizar o status do código." };
    revalidateAllAcademyPaths();
    return {
      success: true,
      message: isActive ? "Código reativado." : "Código desativado.",
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao atualizar código." };
  }
}

export async function deleteActivationCodeAction(
  codeId: string
): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("activation_codes")
      .delete()
      .eq("id", codeId)
      .is("redeemed_by", null);

    if (error) return { error: "Apenas códigos não utilizados podem ser excluídos." };
    revalidateAllAcademyPaths();
    return { success: true, message: "Código removido." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao remover código." };
  }
}

// ============================================================================
// GESTÃO DE USUÁRIOS E KITS MANUAIS
// ============================================================================
export async function grantUserKitAction(
  targetUserId: string,
  kitId: string
): Promise<AdminActionResult> {
  try {
    const admin = await requireAdmin();
    const supabase = await createClient();

    const { error } = await supabase.from("user_kits").upsert(
      {
        user_id: targetUserId,
        kit_id: kitId,
        source: "admin",
        granted_by: admin.userId,
        granted_at: new Date().toISOString(),
      },
      { onConflict: "user_id,kit_id" }
    );

    if (error) return { error: "Não foi possível conceder o kit ao usuário." };
    revalidateAllAcademyPaths();
    return { success: true, message: "Kit concedido com sucesso!" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao conceder kit." };
  }
}

export async function revokeUserKitAction(
  targetUserId: string,
  kitId: string
): Promise<AdminActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();

    const { error } = await supabase
      .from("user_kits")
      .delete()
      .eq("user_id", targetUserId)
      .eq("kit_id", kitId);

    if (error) return { error: "Não foi possível revogar o kit do usuário." };
    revalidateAllAcademyPaths();
    return { success: true, message: "Kit revogado." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao revogar kit." };
  }
}

export async function updateUserRoleAction(
  targetUserId: string,
  role: UserRole
): Promise<AdminActionResult> {
  try {
    const admin = await requireAdmin();
    if (admin.userId === targetUserId && role !== "admin") {
      return { error: "Você não pode remover o seu próprio acesso de administrador." };
    }

    const adminClient = createAdminClient();
    const { error } = await adminClient
      .from("profiles")
      .update({ role })
      .eq("id", targetUserId);

    if (error) return { error: "Não foi possível atualizar o perfil do usuário." };
    revalidateAllAcademyPaths();
    return {
      success: true,
      message: role === "admin" ? "Usuário promovido a administrador." : "Perfil alterado para aluno.",
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao alterar perfil." };
  }
}
