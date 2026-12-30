import WebSocket from "ws";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

if (typeof globalThis.WebSocket === "undefined") {
  (globalThis as unknown as { WebSocket: typeof WebSocket }).WebSocket = WebSocket;
}

dotenv.config({ path: ".env.local" });
dotenv.config();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const PASSWORD = process.env.SEED_DEFAULT_PASSWORD || "Treino@2026!";

const KIT1_LESSON_ID = "55555555-5555-4555-8555-555555555101";
const KIT2_LESSON_IDS = [
  "55555555-5555-4555-8555-555555555201",
  "55555555-5555-4555-8555-555555555202",
  "55555555-5555-4555-8555-555555555203",
];
const KIT2_ID = "22222222-2222-4222-8222-222222222202";

const hasEnv = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes("seu-projeto.supabase.co")
);

describe.skipIf(!hasEnv)("Segurança RLS e Persistência de Progresso", () => {
  function makeAnonClient() {
    return createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  it("usuário do Kit 1 não obtém dados nem youtube_id das aulas do Kit 2 consultando a API do Supabase direto", async () => {
    const client = makeAnonClient();
    const { data: auth, error: loginError } = await client.auth.signInWithPassword({
      email: "kit1@exemplo.com",
      password: PASSWORD,
    });
    expect(loginError).toBeNull();
    expect(auth.user).toBeTruthy();

    // 1. Consulta aberta na tabela lessons retorna apenas aulas do Kit 1
    const { data: allVisibleLessons, error: listError } = await client
      .from("lessons")
      .select("id, title, youtube_id");
    expect(listError).toBeNull();
    expect(allVisibleLessons).toBeTruthy();
    expect(allVisibleLessons!.length).toBeGreaterThan(0);

    const visibleIds = new Set(allVisibleLessons!.map((l) => l.id));
    for (const kit2LessonId of KIT2_LESSON_IDS) {
      expect(visibleIds.has(kit2LessonId)).toBe(false);
    }

    // 2. Consulta direta por ID específico de uma aula do Kit 2 retorna 0 linhas
    const { data: directKit2, error: directError } = await client
      .from("lessons")
      .select("id, youtube_id")
      .in("id", KIT2_LESSON_IDS);
    expect(directError).toBeNull();
    expect(directKit2).toEqual([]);
  });

  it("usuário comum não pode alterar o próprio role nem inserir diretamente em user_kits", async () => {
    const client = makeAnonClient();
    const { data: auth } = await client.auth.signInWithPassword({
      email: "kit1@exemplo.com",
      password: PASSWORD,
    });
    const userId = auth.user!.id;

    const { error: roleError } = await client
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", userId);
    expect(roleError).not.toBeNull();

    const { error: kitInsertError } = await client.from("user_kits").insert({
      user_id: userId,
      kit_id: KIT2_ID,
      source: "admin",
    });
    expect(kitInsertError).not.toBeNull();
  });

  it("o progresso salvo em lesson_progress permanece persistido após sair e entrar novamente", async () => {
    const client1 = makeAnonClient();
    const { data: auth1 } = await client1.auth.signInWithPassword({
      email: "kit1@exemplo.com",
      password: PASSWORD,
    });
    const userId = auth1.user!.id;

    const { error: upsertErr } = await client1.from("lesson_progress").upsert(
      {
        user_id: userId,
        lesson_id: KIT1_LESSON_ID,
        completed: true,
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" }
    );
    expect(upsertErr).toBeNull();

    await client1.auth.signOut();

    // Nova sessão limpa simulando sair e entrar novamente
    const client2 = makeAnonClient();
    await client2.auth.signInWithPassword({
      email: "kit1@exemplo.com",
      password: PASSWORD,
    });

    const { data: progressRow, error: fetchErr } = await client2
      .from("lesson_progress")
      .select("lesson_id, completed")
      .eq("user_id", userId)
      .eq("lesson_id", KIT1_LESSON_ID)
      .single();

    expect(fetchErr).toBeNull();
    expect(progressRow?.completed).toBe(true);
  });
});
