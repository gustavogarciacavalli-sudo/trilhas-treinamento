"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface RedeemCodeResult {
  success?: boolean;
  kitName?: string;
  error?: string;
}

export async function redeemActivationCodeAction(
  rawCode: string
): Promise<RedeemCodeResult> {
  const code = rawCode.trim();
  if (code.length < 4) {
    return { error: "Digite um código de ativação válido." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("redeem_activation_code", {
    p_code: code,
  });

  if (error) {
    return {
      error: error.message || "Código inválido ou já utilizado.",
    };
  }

  const payload = data as { kit_name?: string } | null;

  revalidatePath("/dashboard");
  revalidatePath("/trilhas");
  revalidatePath("/conta");
  revalidatePath("/certificados");

  return {
    success: true,
    kitName: payload?.kit_name || "Kit",
  };
}
