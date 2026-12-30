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
  // Kit 1 — Vending Machine
  kit1: "22222222-2222-4222-8222-222222222201",
  trail1: "33333333-3333-4333-8333-333333333301",
  mod1_1: "44444444-4444-4444-8444-444444444101",
  mod1_2: "44444444-4444-4444-8444-444444444102",
  mod1_3: "44444444-4444-4444-8444-444444444103",
  mod1_4: "44444444-4444-4444-8444-444444444104",
  mod1_5: "44444444-4444-4444-8444-444444444105",

  // Kit 2 — Micromarket
  kit2: "22222222-2222-4222-8222-222222222202",
  trail2: "33333333-3333-4333-8333-333333333302",
  mod2_1: "44444444-4444-4444-8444-444444444201",
  mod2_2: "44444444-4444-4444-8444-444444444202",

  // Kit 3 — Lavanderias
  kit3: "22222222-2222-4222-8222-222222222203",
  trail3: "33333333-3333-4333-8333-333333333303",
  mod3_1: "44444444-4444-4444-8444-444444444301",
  mod3_2: "44444444-4444-4444-8444-444444444302",

  // Kit 4 — App Payblu
  kit4: "22222222-2222-4222-8222-222222222204",
  trail4: "33333333-3333-4333-8333-333333333304",
  mod4_1: "44444444-4444-4444-8444-444444444401",
  mod4_2: "44444444-4444-4444-8444-444444444402",

  // Kit 5 — Payblu EV
  kit5: "22222222-2222-4222-8222-222222222205",
  trail5: "33333333-3333-4333-8333-333333333305",
  mod5_1: "44444444-4444-4444-8444-444444444501",
  mod5_2: "44444444-4444-4444-8444-444444444502",

  // Kit 6 — Vendpix
  kit6: "22222222-2222-4222-8222-222222222206",
  trail6: "33333333-3333-4333-8333-333333333306",
  mod6_1: "44444444-4444-4444-8444-444444444601",
  mod6_2: "44444444-4444-4444-8444-444444444602",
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

  // Kits (6 kits oficiais da Vendpago Academy)
  const { error: kitsError } = await supabase.from("kits").upsert([
    {
      id: IDS.kit1,
      slug: "kit-vending-machine",
      name: "Kit para Vending Machine",
      description:
        "Libera a trilha completa para Vending Machine: introdução básica, instalação do Payblu, configuração da maquininha, navegação no ERP e configurações avançadas.",
      badge_label: "Vending Machine",
      is_active: true,
    },
    {
      id: IDS.kit2,
      slug: "kit-micromarket",
      name: "Kit para Micromarket",
      description:
        "Treinamento completo para montagem, configuração de pagamentos, gestão de estoque e operação do seu Micromarket.",
      badge_label: "Micromarket",
      is_active: true,
    },
    {
      id: IDS.kit3,
      slug: "kit-lavanderias",
      name: "Kit Lavanderias",
      description:
        "Capacitação prática para instalação em lavanderias autônomas, configuração de ciclos, preços e acompanhamento remoto.",
      badge_label: "Lavanderias",
      is_active: true,
    },
    {
      id: IDS.kit4,
      slug: "kit-app-payblu",
      name: "Kit App Payblu",
      description:
        "Aprenda a configurar, personalizar e gerenciar toda a experiência de pagamento e autoatendimento pelo App Payblu.",
      badge_label: "App Payblu",
      is_active: true,
    },
    {
      id: IDS.kit5,
      slug: "kit-payblu-ev",
      name: "Kit Payblu EV",
      description:
        "Guia completo de instalação, parametrização e operação de carregadores de veículos elétricos com Payblu EV.",
      badge_label: "Payblu EV",
      is_active: true,
    },
    {
      id: IDS.kit6,
      slug: "kit-vendpix",
      name: "Kit Vendpix",
      description:
        "Instalação, geração de QR Code, integração Pix instantânea e acompanhamento de vendas com o Vendpix.",
      badge_label: "Vendpix",
      is_active: true,
    },
  ]);
  if (kitsError) throw kitsError;

  // Trilhas
  const { error: trailsError } = await supabase.from("trails").upsert([
    {
      id: IDS.trail1,
      slug: "kit-para-vending-machine",
      title: "Kit para Vending Machine",
      description:
        "Passo a passo completo do zero ao avançado: introdução básica, instalação do Payblu, configuração da maquininha, navegação no ERP e configurações avançadas.",
      order_index: 1,
      is_published: true,
    },
    {
      id: IDS.trail2,
      slug: "kit-para-micromarket",
      title: "Kit para Micromarket",
      description:
        "Aprenda a instalar, configurar o autoatendimento, controlar estoque e acompanhar vendas do seu Micromarket.",
      order_index: 2,
      is_published: true,
    },
    {
      id: IDS.trail3,
      slug: "kit-lavanderias",
      title: "Kit Lavanderias",
      description:
        "Do unboxing à operação: ligação em lavadoras e secadoras, tabela de ciclos, pagamentos e gestão diária.",
      order_index: 3,
      is_published: true,
    },
    {
      id: IDS.trail4,
      slug: "kit-app-payblu",
      title: "Kit App Payblu",
      description:
        "Configure seu aplicativo, cadastre equipamentos, acompanhe transações e ofereça uma experiência simples ao cliente final.",
      order_index: 4,
      is_published: true,
    },
    {
      id: IDS.trail5,
      slug: "kit-payblu-ev",
      title: "Kit Payblu EV",
      description:
        "Instalação elétrica e comunicação, tarifas por kWh/tempo e monitoramento de recargas para veículos elétricos.",
      order_index: 5,
      is_published: true,
    },
    {
      id: IDS.trail6,
      slug: "kit-vendpix",
      title: "Kit Vendpix",
      description:
        "Configuração rápida do módulo Vendpix, vinculação da conta Pix, testes de pagamento e conferência de recebimentos.",
      order_index: 6,
      is_published: true,
    },
  ]);
  if (trailsError) throw trailsError;

  // Relação N:N kit_trails
  const { error: ktError } = await supabase.from("kit_trails").upsert([
    { kit_id: IDS.kit1, trail_id: IDS.trail1 },
    { kit_id: IDS.kit2, trail_id: IDS.trail2 },
    { kit_id: IDS.kit3, trail_id: IDS.trail3 },
    { kit_id: IDS.kit4, trail_id: IDS.trail4 },
    { kit_id: IDS.kit5, trail_id: IDS.trail5 },
    { kit_id: IDS.kit6, trail_id: IDS.trail6 },
  ]);
  if (ktError) throw ktError;

  // Cursos (tabela modules)
  const { error: modError } = await supabase.from("modules").upsert([
    // Kit 1 — Vending Machine (5 cursos exatos)
    {
      id: IDS.mod1_1,
      trail_id: IDS.trail1,
      title: "Introdução Básica",
      description: "Visão geral do funcionamento da solução e conferência dos itens do kit.",
      order_index: 1,
    },
    {
      id: IDS.mod1_2,
      trail_id: IDS.trail1,
      title: "Como Instalar seu Payblu",
      description: "Montagem física, alimentação elétrica, chicotes e verificação inicial.",
      order_index: 2,
    },
    {
      id: IDS.mod1_3,
      trail_id: IDS.trail1,
      title: "Como Configurar sua Maquininha",
      description: "Ativação, conexão de rede, pareamento e teste real de pagamento.",
      order_index: 3,
    },
    {
      id: IDS.mod1_4,
      trail_id: IDS.trail1,
      title: "Como Navegar no ERP",
      description: "Acompanhamento de máquinas, vendas em tempo real e relatórios.",
      order_index: 4,
    },
    {
      id: IDS.mod1_5,
      trail_id: IDS.trail1,
      title: "Configurações Avançadas",
      description: "Parâmetros finos, diagnóstico de falhas e boas práticas de operação.",
      order_index: 5,
    },

    // Kit 2 — Micromarket
    {
      id: IDS.mod2_1,
      trail_id: IDS.trail2,
      title: "Introdução e Montagem do Micromarket",
      description: "Estruturação do ponto, equipamentos e checklist inicial.",
      order_index: 1,
    },
    {
      id: IDS.mod2_2,
      trail_id: IDS.trail2,
      title: "Pagamentos, Estoque e Operação",
      description: "Configuração do checkout, cadastro de produtos e gestão no ERP.",
      order_index: 2,
    },

    // Kit 3 — Lavanderias
    {
      id: IDS.mod3_1,
      trail_id: IDS.trail3,
      title: "Instalação em Lavadoras e Secadoras",
      description: "Preparação elétrica, conexão de pulso e verificação dos cabos.",
      order_index: 1,
    },
    {
      id: IDS.mod3_2,
      trail_id: IDS.trail3,
      title: "Ciclos, Preços e Operação Remota",
      description: "Parametrização de valores, testes de acionamento e monitoramento.",
      order_index: 2,
    },

    // Kit 4 — App Payblu
    {
      id: IDS.mod4_1,
      trail_id: IDS.trail4,
      title: "Primeiros Passos no App Payblu",
      description: "Configuração da conta, permissões e vinculação dos equipamentos.",
      order_index: 1,
    },
    {
      id: IDS.mod4_2,
      trail_id: IDS.trail4,
      title: "Gestão de Vendas e Recursos Avançados",
      description: "Acompanhamento diário, notificações e otimização do atendimento.",
      order_index: 2,
    },

    // Kit 5 — Payblu EV
    {
      id: IDS.mod5_1,
      trail_id: IDS.trail5,
      title: "Instalação e Segurança Payblu EV",
      description: "Requisitos elétricos, fixação e comunicação com o carregador.",
      order_index: 1,
    },
    {
      id: IDS.mod5_2,
      trail_id: IDS.trail5,
      title: "Tarifação e Gestão de Recargas",
      description: "Regras de cobrança, liberação de sessão e relatórios de consumo.",
      order_index: 2,
    },

    // Kit 6 — Vendpix
    {
      id: IDS.mod6_1,
      trail_id: IDS.trail6,
      title: "Instalação e Ativação do Vendpix",
      description: "Conferência do módulo, ligação elétrica e cadastro da chave Pix.",
      order_index: 1,
    },
    {
      id: IDS.mod6_2,
      trail_id: IDS.trail6,
      title: "Testes de QR Code e Conciliação",
      description: "Validação de recebimentos instantâneos e acompanhamento de vendas.",
      order_index: 2,
    },
  ]);
  if (modError) throw modError;

  // Aulas (substitua os youtube_id pelos seus vídeos não listados no painel Admin -> Trilhas)
  const { error: lessonsError } = await supabase.from("lessons").upsert([
    // Kit 1 — Vending Machine
    {
      id: "55555555-5555-4555-8555-555555555101",
      module_id: IDS.mod1_1,
      title: "Boas-vindas e visão geral da Vending Machine",
      description:
        "Apresentação do treinamento e de como todos os módulos se conectam na operação do dia a dia.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 1,
      duration_seconds: 210,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555102",
      module_id: IDS.mod1_1,
      title: "Conferência completa dos itens do Kit",
      description:
        "Checklist de cabos, conectores, Payblu e acessórios antes de iniciar a instalação em campo.",
      youtube_id: "Tn6-PIqc4UM",
      order_index: 2,
      duration_seconds: 300,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555103",
      module_id: IDS.mod1_2,
      title: "Instalação física e elétrica do Payblu",
      description:
        "Passo a passo de fixação, ligação da alimentação e conexão dos chicotes na vending machine.",
      youtube_id: "SqcY0GlETPk",
      order_index: 1,
      duration_seconds: 500,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555104",
      module_id: IDS.mod1_2,
      title: "Verificação dos LEDs e primeiro acionamento",
      description:
        "Como interpretar o status dos LEDs e confirmar que o Payblu está pronto para comunicar.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 2,
      duration_seconds: 280,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555105",
      module_id: IDS.mod1_3,
      title: "Ativação e conexão de rede da maquininha",
      description:
        "Configuração inicial de Wi-Fi/4G, pareamento com o equipamento e validação de sinal.",
      youtube_id: "Tn6-PIqc4UM",
      order_index: 1,
      duration_seconds: 375,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555106",
      module_id: IDS.mod1_3,
      title: "Realizando o primeiro teste de pagamento",
      description:
        "Simulação de compra completa para garantir aprovação do pagamento e liberação do produto.",
      youtube_id: "SqcY0GlETPk",
      order_index: 2,
      duration_seconds: 250,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555107",
      module_id: IDS.mod1_4,
      title: "Tour pelo painel principal e status das máquinas",
      description:
        "Aprenda a localizar seus equipamentos, acompanhar status online e consultar vendas em tempo real.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 1,
      duration_seconds: 450,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555108",
      module_id: IDS.mod1_4,
      title: "Relatórios financeiros e gestão de alertas",
      description:
        "Como extrair fechamentos, conferir recebimentos e configurar notificações no ERP.",
      youtube_id: "Tn6-PIqc4UM",
      order_index: 2,
      duration_seconds: 360,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555109",
      module_id: IDS.mod1_5,
      title: "Ajustes avançados de operação e parâmetros",
      description:
        "Configurações específicas de comunicação, tabela de valores e comportamento sob demanda.",
      youtube_id: "SqcY0GlETPk",
      order_index: 1,
      duration_seconds: 540,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555110",
      module_id: IDS.mod1_5,
      title: "Diagnóstico rápido e resolução de ocorrências",
      description:
        "Checklist prático para identificar e resolver as dúvidas mais comuns em campo.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 2,
      duration_seconds: 465,
      is_published: true,
    },

    // Kit 2 — Micromarket (mantém IDs 201..203 para compatibilidade com tests/rls-access.test.ts)
    {
      id: "55555555-5555-4555-8555-555555555201",
      module_id: IDS.mod2_1,
      title: "Visão geral e itens do Kit para Micromarket",
      description:
        "Conhecendo os equipamentos do totem de autoatendimento e preparação do ambiente.",
      youtube_id: "W6NZfCO5SIk",
      order_index: 1,
      duration_seconds: 480,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555202",
      module_id: IDS.mod2_1,
      title: "Instalação do leitor, rede e terminal de pagamento",
      description:
        "Passo a passo para deixar seu ponto de venda pronto e conectado.",
      youtube_id: "Mus_vwhTCq0",
      order_index: 2,
      duration_seconds: 540,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555203",
      module_id: IDS.mod2_2,
      title: "Cadastro de produtos, estoque e acompanhamento no ERP",
      description:
        "Como organizar SKUs, preços e reposição do seu Micromarket.",
      youtube_id: "PkZNo7MFNFg",
      order_index: 1,
      duration_seconds: 600,
      is_published: true,
    },

    // Kit 3 — Lavanderias
    {
      id: "55555555-5555-4555-8555-555555555301",
      module_id: IDS.mod3_1,
      title: "Preparação elétrica e conexão nas máquinas",
      description:
        "Boas práticas de segurança e ligação dos cabos nas lavadoras e secadoras.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 1,
      duration_seconds: 450,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555302",
      module_id: IDS.mod3_2,
      title: "Configuração de ciclos, valores e teste de liberação",
      description:
        "Como definir preços por ciclo e validar o disparo completo.",
      youtube_id: "Tn6-PIqc4UM",
      order_index: 1,
      duration_seconds: 420,
      is_published: true,
    },

    // Kit 4 — App Payblu
    {
      id: "55555555-5555-4555-8555-555555555401",
      module_id: IDS.mod4_1,
      title: "Acesso inicial e vinculação de equipamentos no App",
      description:
        "Configuração da conta e como cadastrar seus dispositivos Payblu no aplicativo.",
      youtube_id: "SqcY0GlETPk",
      order_index: 1,
      duration_seconds: 390,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555402",
      module_id: IDS.mod4_2,
      title: "Relatórios, alertas e suporte direto pelo App Payblu",
      description:
        "Acompanhe transações em tempo real e configure notificações importantes.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 1,
      duration_seconds: 360,
      is_published: true,
    },

    // Kit 5 — Payblu EV
    {
      id: "55555555-5555-4555-8555-555555555501",
      module_id: IDS.mod5_1,
      title: "Introdução e instalação do módulo Payblu EV",
      description:
        "Cuidados elétricos, fixação e conexão de comunicação com o carregador VE.",
      youtube_id: "Tn6-PIqc4UM",
      order_index: 1,
      duration_seconds: 510,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555502",
      module_id: IDS.mod5_2,
      title: "Configuração de tarifas e monitoramento de recargas",
      description:
        "Defina cobrança por tempo ou kWh e acompanhe sessões ativas.",
      youtube_id: "SqcY0GlETPk",
      order_index: 1,
      duration_seconds: 480,
      is_published: true,
    },

    // Kit 6 — Vendpix
    {
      id: "55555555-5555-4555-8555-555555555601",
      module_id: IDS.mod6_1,
      title: "Instalação física e ativação da chave Pix no Vendpix",
      description:
        "Como ligar o módulo e vincular sua conta recebedora com segurança.",
      youtube_id: "M7lc1UVf-VE",
      order_index: 1,
      duration_seconds: 360,
      is_published: true,
    },
    {
      id: "55555555-5555-4555-8555-555555555602",
      module_id: IDS.mod6_2,
      title: "Teste de QR Code instantâneo e conferência de vendas",
      description:
        "Realize uma venda via Pix e confira a confirmação imediata no painel.",
      youtube_id: "Tn6-PIqc4UM",
      order_index: 1,
      duration_seconds: 330,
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

  // Códigos de ativação de demonstração (1 por kit)
  const { error: codesError } = await supabase.from("activation_codes").upsert(
    [
      { code: "VEND-DEMO-2026", kit_id: IDS.kit1, is_active: true, created_by: adminId },
      { code: "MICRO-DEMO-2026", kit_id: IDS.kit2, is_active: true, created_by: adminId },
      { code: "LAVAN-DEMO-2026", kit_id: IDS.kit3, is_active: true, created_by: adminId },
      { code: "APPPB-DEMO-2026", kit_id: IDS.kit4, is_active: true, created_by: adminId },
      { code: "PBEV-DEMO-2026", kit_id: IDS.kit5, is_active: true, created_by: adminId },
      { code: "VPIX-DEMO-2026", kit_id: IDS.kit6, is_active: true, created_by: adminId },
      { code: "KIT1-DEMO-2026", kit_id: IDS.kit1, is_active: true, created_by: adminId },
      { code: "KIT2-DEMO-2026", kit_id: IDS.kit2, is_active: true, created_by: adminId },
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
