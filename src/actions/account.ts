"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface UpdateProfileResult {
  success?: string;
  error?: string;
}

export async function updateProfileNameAction(
  formData: FormData
): Promise<UpdateProfileResult> {
  const fullName = String(formData.get("fullName") || "").trim();
  if (fullName.length < 2) {
    return { error: "Informe um nome com pelo menos 2 caracteres." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName })
    .eq("id", user.id);

  if (error) {
    return { error: "Não foi possível atualizar seu nome agora." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/conta");
  revalidatePath("/certificados");

  return { success: "Nome atualizado com sucesso!" };
}
