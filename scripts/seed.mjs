/**
 * Script idempotente de seed via Supabase Admin SDK (ideal para projetos Supabase Cloud).
 * Uso: npm run db:seed (requer NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local)
 */
import WebSocket from "ws";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

if (typeof globalThis.WebSocket === "undefined") {
  globalThis.WebSocket = WebSocket;
}

dotenv.config({ path: ".env.local" });
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (
  !supabaseUrl ||
  !serviceRoleKey ||
  supabaseUrl.includes("seu-projeto.supabase.co") ||
  serviceRoleKey === "sua-chave-service-role-secreta"
) {
  console.error(
    "\n⚠️  As credenciais reais do Supabase ainda não foram preenchidas em .env.local!\n" +
      "Abra o arquivo .env.local e substitua pelos valores do seu projeto no Supabase (Project Settings > API):\n" +
      "  1. NEXT_PUBLIC_SUPABASE_URL=https://<seu-project-ref>.supabase.co\n" +
      "  2. NEXT_PUBLIC_SUPABASE_ANON_KEY=<sua-anon-public-key>\n" +
      "  3. SUPABASE_SERVICE_ROLE_KEY=<sua-service-role-secret-key>\n\n" +
      "Depois, execute o SQL de supabase/setup_completo.sql no SQL Editor do Supabase e rode novamente: npm run db:seed\n"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || "Treino@2026!";

const IDS = {
  kit1: "22222222-2222-4222-8222-222222222201",
  kit2: "22222222-2222-4222-8222-222222222202",
  trail1: "33333333-3333-4333-8333-333333333301",
  trail2: "33333333-3333-4333-8333-333333333302",
  mod1_1: "44444444-4444-4444-8444-444444444101",
  mod1_2: "44444444-4444-4444-8444-444444444102",
  mod2_1: "44444444-4444-4444-8444-444444444201",
  mod2_2: "44444444-4444-4444-8444-444444444202",
};

async function ensureUser({ email, fullName, role }) {
  const { data: listData, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listError) throw listError;

  let user = listData.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());

  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: DEFAULT_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    user = data.user;
    console.log(`✓ Usuário criado: ${email}`);
  } else {
    await supabase.auth.admin.updateUserById(user.id, {
      password: DEFAULT_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    console.log(`• Usuário atualizado: ${email}`);
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: fullName,
    role,
  });
  if (profileError) throw profileError;

  return user.id;
}

async function main() {
  console.log("Iniciando seed do banco de dados...");

  const { error: schemaCheckError } = await supabase
    .from("kits")
    .select("id")
    .limit(1);

  if (schemaCheckError) {
    console.error(
      "\n⚠️  As tabelas ainda não existem no seu projeto Supabase (" +
        schemaCheckError.message +
        ").\n" +
        "Copie e execute todo o conteúdo do arquivo supabase/setup_completo.sql no SQL Editor do painel Supabase e depois rode: npm run db:seed\n"
    );
    process.exit(1);
  }

  const userKit1Id = await ensureUser({
    email: "kit1@exemplo.com",
    fullName: "Lucas Mendes (Kit 1)",
    role: "aluno",
  });
  const userKit2Id = await ensureUser({
    email: "kit2@exemplo.com",
    fullName: "Marina Costa (Kit 2)",
    role: "aluno",
  });
  const userAmbosId = await ensureUser({
    email: "ambos@exemplo.com",
    fullName: "Rafael Oliveira (Kits 1 e 2)",
    role: "aluno",
  });
  const adminId = await ensureUser({
    email: "admin@exemplo.com",
    fullName: "Administrador Geral",
    role: "admin",
  });

  // Kits
  const { error: kitsError } = await supabase.from("kits").upsert([
    {
      id: IDS.kit1,
      slug: "kit-1-essencial",
      name: "Kit 1 — Instalação Essencial",
      description:
        "Libera a trilha completa de preparação, montagem física e configuração inicial do equipamento em campo.",
      badge_label: "Kit 1",
      is_active: true,
    },
    {
      id: IDS.kit2,
      slug: "kit-2-avancado",
      name: "Kit 2 — Operação e Diagnóstico Avançado",
      description:
        "Libera a trilha avançada de calibração fina, telemetria, manutenção preventiva e solução de falhas.",
      badge_label: "Kit 2",
      is_active: true,
    },
  ]);
  if (kitsError) throw kitsError;

  // Trilhas
  const { error: trailsError } = await supabase.from("trails").upsert([
    {
      id: IDS.trail1,
      slug: "instalacao-e-configuracao-inicial",
      title: "Trilha 1: Instalação e Configuração Inicial",
      description:
        "Aprenda passo a passo desde a conferência dos componentes na bancada até o primeiro acionamento seguro e validação de rede.",
      order_index: 1,
      is_published: true,
    },
    {
      id: IDS.trail2,
      slug: "operacao-avancada-e-manutencao",
      title: "Trilha 2: Operação Avançada e Manutenção Preventiva",
      description:
        "Domine diagnósticos em tempo real, ajustes de performance sob carga, protocolos de segurança e substituição rápida de módulos.",
      order_index: 2,
      is_published: true,
    },
  ]);
  if (trailsError) throw trailsError;

  // Relação N:N kit_trails
  const { error: ktError } = await supabase.from("kit_trails").upsert([
    { kit_id: IDS.kit1, trail_id: IDS.trail1 },
    { kit_id: IDS.kit2, trail_id: IDS.trail2 },
  ]);
  if (ktError) throw ktError;

  // Módulos
  const { error: modError } = await supabase.from("modules").upsert([
    {
      id: IDS.mod1_1,
      trail_id: IDS.trail1,
      title: "Módulo 1 — Desembalagem e Segurança na Bancada",
      description: "Checklist físico dos itens do Kit 1 e preparação elétrica.",
      order_index: 1,
    },
    {
      id: IDS.mod1_2,
      trail_id: IDS.trail1,
      title: "Módulo 2 — Montagem e Primeiro Acionamento",
      description: "Conexões principais, pareamento e teste funcional.",
      order_index: 2,
    },
    {
      id: IDS.mod2_1,
      trail_id: IDS.trail2,
      title: "Módulo 1 — Calibração e Telemetria Avançada",
      description: "Leitura de sensores, logs e otimização de parâmetros.",
      order_index: 1,
    },
    {
      id: IDS.mod2_2,
      trail_id: IDS.trail2,
      title: "Módulo 2 — Manutenção Preventiva e Diagnóstico",
      description: "Rotinas periódicas e resolução rápida de anomalias.",
      order_index: 2,
    },
  ]);
  if (modError) throw modError;

  // Aulas
  const { error: lessonsError } = await supabase.from("lessons").upsert([
    {
      id: "55555555-5555-4555-8555-555555555101",
      module_id: IDS.mod1_1,
      title: "Boas-vindas e conferência completa dos itens do Kit 1",
      description:
        "Conheça cada item que acompanha o Kit 1 e como organizar sua bancada antes da instalação.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 1,
      duration_seconds: 420,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555102",
      module_id: IDS.mod1_1,
      title: "Normas de segurança elétrica e EPIs recomendados",
      description:
        "Procedimentos indispensáveis para evitar curto-circuito e danos aos conectores durante a montagem.",
      youtube_id: "Tn6-PIqc4UM",
      order_index: 2,
      duration_seconds: 540,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555103",
      module_id: IDS.mod1_2,
      title: "Fixação mecânica, cabeamento e primeiro boot guiado",
      description:
        "Sequência correta de conexão dos cabos, alimentação estabilizada e verificação dos LEDs de status.",
      youtube_id: "SqcY0GlETPk",
      order_index: 1,
      duration_seconds: 780,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555201",
      module_id: IDS.mod2_1,
      title: "Calibração multiponto e leitura de telemetria em carga",
      description:
        "Como ajustar curvas de operação e validar estabilidade térmica com os recursos exclusivos do Kit 2.",
      youtube_id: "W6NZfCO5SIk",
      order_index: 1,
      duration_seconds: 690,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555202",
      module_id: IDS.mod2_1,
      title: "Configuração de alertas preventivos e perfis personalizados",
      description:
        "Parametrização fina de limites operacionais para diferentes cenários de campo.",
      youtube_id: "Mus_vwhTCq0",
      order_index: 2,
      duration_seconds: 610,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555203",
      module_id: IDS.mod2_2,
      title: "Diagnóstico rápido de falhas e plano de manutenção de 90 dias",
      description:
        "Árvore de decisão para isolar falhas em minutos e checklist preventivo trimestral.",
      youtube_id: "PkZNo7MFNFg",
      order_index: 1,
      duration_seconds: 840,
      is_published: true,
    },
  ]);
  if (lessonsError) throw lessonsError;

  // Vínculos user_kits (limpa e recria os vínculos padrão dos 3 alunos do seed)
  await supabase
    .from("user_kits")
    .delete()
    .in("user_id", [userKit1Id, userKit2Id, userAmbosId]);

  const { error: ukError } = await supabase.from("user_kits").insert([
    { user_id: userKit1Id, kit_id: IDS.kit1, source: "seed", granted_by: adminId },
    { user_id: userKit2Id, kit_id: IDS.kit2, source: "seed", granted_by: adminId },
    { user_id: userAmbosId, kit_id: IDS.kit1, source: "seed", granted_by: adminId },
    { user_id: userAmbosId, kit_id: IDS.kit2, source: "seed", granted_by: adminId },
  ]);
  if (ukError) throw ukError;

  // Códigos de ativação de demonstração
  const { error: codesError } = await supabase.from("activation_codes").upsert(
    [
      { code: "KIT1-DEMO-2026", kit_id: IDS.kit1, is_active: true, created_by: adminId },
      { code: "KIT1-EXTRA-001", kit_id: IDS.kit1, is_active: true, created_by: adminId },
      { code: "KIT2-DEMO-2026", kit_id: IDS.kit2, is_active: true, created_by: adminId },
      { code: "KIT2-EXTRA-001", kit_id: IDS.kit2, is_active: true, created_by: adminId },
    ],
    { onConflict: "code", ignoreDuplicates: true }
  );
  if (codesError) throw codesError;

  console.log("\n✅ Seed concluído com sucesso!");
  console.log("Credenciais de acesso (senha padrão: " + DEFAULT_PASSWORD + "):");
  console.log("  • Só Kit 1 : kit1@exemplo.com");
  console.log("  • Só Kit 2 : kit2@exemplo.com");
  console.log("  • Kits 1+2 : ambos@exemplo.com");
  console.log("  • Admin    : admin@exemplo.com");
}

main().catch((err) => {
  console.error("Falha ao executar seed:", err);
  process.exit(1);
});
