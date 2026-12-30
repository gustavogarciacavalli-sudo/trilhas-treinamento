-- ============================================================================
-- SEED OFICIAL: 2 KITS, 2 TRILHAS, MÓDULOS, AULAS, CÓDIGOS E 4 USUÁRIOS
-- Senha padrão dos 4 usuários de teste: Treino@2026!
-- ============================================================================

DO $$
DECLARE
  v_user_kit1  uuid := '11111111-1111-4111-8111-111111111101';
  v_user_kit2  uuid := '11111111-1111-4111-8111-111111111102';
  v_user_ambos uuid := '11111111-1111-4111-8111-111111111103';
  v_user_admin uuid := '11111111-1111-4111-8111-111111111104';

  v_kit_1      uuid := '22222222-2222-4222-8222-222222222201';
  v_kit_2      uuid := '22222222-2222-4222-8222-222222222202';

  v_trail_1    uuid := '33333333-3333-4333-8333-333333333301';
  v_trail_2    uuid := '33333333-3333-4333-8333-333333333302';

  v_mod_1_1    uuid := '44444444-4444-4444-8444-444444444101';
  v_mod_1_2    uuid := '44444444-4444-4444-8444-444444444102';
  v_mod_2_1    uuid := '44444444-4444-4444-8444-444444444201';
  v_mod_2_2    uuid := '44444444-4444-4444-8444-444444444202';

  v_pw_hash    text := crypt('Treino@2026!', gen_salt('bf'));
BEGIN
  -- 1. USUÁRIOS EM AUTH.USERS + AUTH.IDENTITIES (compatível com GoTrue / Supabase Auth)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
  )
  VALUES
    (
      v_user_kit1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'kit1@exemplo.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Lucas Mendes (Kit 1)"}'::jsonb,
      now(), now(), '', '', '', ''
    ),
    (
      v_user_kit2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'kit2@exemplo.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Marina Costa (Kit 2)"}'::jsonb,
      now(), now(), '', '', '', ''
    ),
    (
      v_user_ambos, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'ambos@exemplo.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Rafael Oliveira (Kits 1 e 2)"}'::jsonb,
      now(), now(), '', '', '', ''
    ),
    (
      v_user_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'admin@exemplo.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Administrador Geral"}'::jsonb,
      now(), now(), '', '', '', ''
    )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  )
  VALUES
    (
      gen_random_uuid(), v_user_kit1, v_user_kit1::text,
      jsonb_build_object('sub', v_user_kit1::text, 'email', 'kit1@exemplo.com', 'email_verified', true),
      'email', now(), now(), now()
    ),
    (
      gen_random_uuid(), v_user_kit2, v_user_kit2::text,
      jsonb_build_object('sub', v_user_kit2::text, 'email', 'kit2@exemplo.com', 'email_verified', true),
      'email', now(), now(), now()
    ),
    (
      gen_random_uuid(), v_user_ambos, v_user_ambos::text,
      jsonb_build_object('sub', v_user_ambos::text, 'email', 'ambos@exemplo.com', 'email_verified', true),
      'email', now(), now(), now()
    ),
    (
      gen_random_uuid(), v_user_admin, v_user_admin::text,
      jsonb_build_object('sub', v_user_admin::text, 'email', 'admin@exemplo.com', 'email_verified', true),
      'email', now(), now(), now()
    )
  ON CONFLICT DO NOTHING;

  -- Garante perfis e role de admin
  INSERT INTO public.profiles (id, full_name, role)
  VALUES
    (v_user_kit1, 'Lucas Mendes (Kit 1)', 'aluno'),
    (v_user_kit2, 'Marina Costa (Kit 2)', 'aluno'),
    (v_user_ambos, 'Rafael Oliveira (Kits 1 e 2)', 'aluno'),
    (v_user_admin, 'Administrador Geral', 'admin')
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role = EXCLUDED.role;

  -- 2. KITS
  INSERT INTO public.kits (id, slug, name, description, badge_label, is_active)
  VALUES
    (
      v_kit_1,
      'kit-1-essencial',
      'Kit 1 — Instalação Essencial',
      'Libera a trilha completa de preparação, montagem física e configuração inicial do equipamento em campo.',
      'Kit 1',
      true
    ),
    (
      v_kit_2,
      'kit-2-avancado',
      'Kit 2 — Operação e Diagnóstico Avançado',
      'Libera a trilha avançada de calibração fina, telemetria, manutenção preventiva e solução de falhas.',
      'Kit 2',
      true
    )
  ON CONFLICT (id) DO UPDATE
    SET name = EXCLUDED.name,
        description = EXCLUDED.description,
        badge_label = EXCLUDED.badge_label,
        is_active = EXCLUDED.is_active;

  -- 3. TRILHAS
  INSERT INTO public.trails (id, slug, title, description, order_index, is_published)
  VALUES
    (
      v_trail_1,
      'instalacao-e-configuracao-inicial',
      'Trilha 1: Instalação e Configuração Inicial',
      'Aprenda passo a passo desde a conferência dos componentes na bancada até o primeiro acionamento seguro e validação de rede.',
      1,
      true
    ),
    (
      v_trail_2,
      'operacao-avancada-e-manutencao',
      'Trilha 2: Operação Avançada e Manutenção Preventiva',
      'Domine diagnósticos em tempo real, ajustes de performance sob carga, protocolos de segurança e substituição rápida de módulos.',
      2,
      true
    )
  ON CONFLICT (id) DO UPDATE
    SET title = EXCLUDED.title,
        description = EXCLUDED.description,
        order_index = EXCLUDED.order_index,
        is_published = EXCLUDED.is_published;

  -- 4. RELAÇÃO KIT_TRAILS (N:N)
  INSERT INTO public.kit_trails (kit_id, trail_id)
  VALUES
    (v_kit_1, v_trail_1),
    (v_kit_2, v_trail_2)
  ON CONFLICT DO NOTHING;

  -- 5. MÓDULOS
  INSERT INTO public.modules (id, trail_id, title, description, order_index)
  VALUES
    (v_mod_1_1, v_trail_1, 'Módulo 1 — Desembalagem e Segurança na Bancada', 'Checklist físico dos itens do Kit 1 e preparação elétrica.', 1),
    (v_mod_1_2, v_trail_1, 'Módulo 2 — Montagem e Primeiro Acionamento', 'Conexões principais, pareamento e teste funcional.', 2),
    (v_mod_2_1, v_trail_2, 'Módulo 1 — Calibração e Telemetria Avançada', 'Leitura de sensores, logs e otimização de parâmetros.', 1),
    (v_mod_2_2, v_trail_2, 'Módulo 2 — Manutenção Preventiva e Diagnóstico', 'Rotinas periódicas e resolução rápida de anomalias.', 2)
  ON CONFLICT (id) DO UPDATE
    SET title = EXCLUDED.title,
        description = EXCLUDED.description,
        order_index = EXCLUDED.order_index;

  -- 6. AULAS (com IDs de vídeo de exemplo para embed via youtube-nocookie.com)
  INSERT INTO public.lessons (id, module_id, title, description, youtube_id, order_index, duration_seconds, is_published)
  VALUES
    (
      '55555555-5555-4555-8555-555555555101',
      v_mod_1_1,
      'Boas-vindas e conferência completa dos itens do Kit 1',
      'Conheça cada item que acompanha o Kit 1 e como organizar sua bancada antes da instalação.',
      'M7lc1UVf-VE',
      1,
      420,
      true
    ),
    (
      '55555555-5555-4555-8555-555555555102',
      v_mod_1_1,
      'Normas de segurança elétrica e EPIs recomendados',
      'Procedimentos indispensáveis para evitar curto-circuito e danos aos conectores durante a montagem.',
      'Tn6-PIqc4UM',
      2,
      540,
      true
    ),
    (
      '55555555-5555-4555-8555-555555555103',
      v_mod_1_2,
      'Fixação mecânica, cabeamento e primeiro boot guiado',
      'Sequência correta de conexão dos cabos, alimentação estabilizada e verificação dos LEDs de status.',
      'SqcY0GlETPk',
      1,
      780,
      true
    ),
    (
      '55555555-5555-4555-8555-555555555201',
      v_mod_2_1,
      'Calibração multiponto e leitura de telemetria em carga',
      'Como ajustar curvas de operação e validar estabilidade térmica com os recursos exclusivos do Kit 2.',
      'W6NZfCO5SIk',
      1,
      690,
      true
    ),
    (
      '55555555-5555-4555-8555-555555555202',
      v_mod_2_1,
      'Configuração de alertas preventivos e perfis personalizados',
      'Parametrização fina de limites operacionais para diferentes cenários de campo.',
      'Mus_vwhTCq0',
      2,
      610,
      true
    ),
    (
      '55555555-5555-4555-8555-555555555203',
      v_mod_2_2,
      'Diagnóstico rápido de falhas e plano de manutenção de 90 dias',
      'Árvore de decisão para isolar falhas em minutos e checklist preventivo trimestral.',
      'PkZNo7MFNFg',
      1,
      840,
      true
    )
  ON CONFLICT (id) DO UPDATE
    SET title = EXCLUDED.title,
        description = EXCLUDED.description,
        youtube_id = EXCLUDED.youtube_id,
        order_index = EXCLUDED.order_index,
        duration_seconds = EXCLUDED.duration_seconds;

  -- 7. VÍNCULOS USER_KITS DOS 4 PERFIS DO SEED
  -- Usuário 1: só Kit 1
  -- Usuário 2: só Kit 2
  -- Usuário 3: ambos (Kit 1 + Kit 2)
  -- Usuário 4: Admin (acesso administrativo total)
  INSERT INTO public.user_kits (user_id, kit_id, source, granted_by)
  VALUES
    (v_user_kit1, v_kit_1, 'seed', v_user_admin),
    (v_user_kit2, v_kit_2, 'seed', v_user_admin),
    (v_user_ambos, v_kit_1, 'seed', v_user_admin),
    (v_user_ambos, v_kit_2, 'seed', v_user_admin)
  ON CONFLICT (user_id, kit_id) DO NOTHING;

  -- 8. CÓDIGOS DE ATIVAÇÃO DISPONÍVEIS PARA TESTE DE RESGATE
  INSERT INTO public.activation_codes (code, kit_id, is_active, created_by)
  VALUES
    ('KIT1-DEMO-2026', v_kit_1, true, v_user_admin),
    ('KIT1-EXTRA-001', v_kit_1, true, v_user_admin),
    ('KIT2-DEMO-2026', v_kit_2, true, v_user_admin),
    ('KIT2-EXTRA-001', v_kit_2, true, v_user_admin)
  ON CONFLICT (code) DO NOTHING;

  -- 9. PROGRESSO E PONTUAÇÕES INICIAIS PARA POPULAR O DASHBOARD E O RANKING
  INSERT INTO public.lesson_progress (user_id, lesson_id, completed)
  VALUES
    (v_user_kit1, '55555555-5555-4555-8555-555555555101', true),
    (v_user_ambos, '55555555-5555-4555-8555-555555555101', true),
    (v_user_ambos, '55555555-5555-4555-8555-555555555102', true),
    (v_user_ambos, '55555555-5555-4555-8555-555555555201', true)
  ON CONFLICT (user_id, lesson_id) DO NOTHING;

  INSERT INTO public.game_scores (id, user_id, challenge_slug, score, time_seconds, moves_count, accuracy_pct)
  VALUES
    ('66666666-6666-4666-8666-666666666601', v_user_ambos, 'instalacao-padrao', 940, 28, 7, 100),
    ('66666666-6666-4666-8666-666666666602', v_user_kit1, 'instalacao-padrao', 820, 41, 9, 100),
    ('66666666-6666-4666-8666-666666666603', v_user_kit2, 'instalacao-padrao', 760, 49, 10, 100)
  ON CONFLICT (id) DO NOTHING;
END
$$;
