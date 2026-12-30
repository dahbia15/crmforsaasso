-- ============================================================
-- Schema Base de Données Supabase — Association Forsa
-- مشروع الدعم المدرسي والتربوي بإقليم الصويرة (2026/2027)
-- Exécuter une seule fois dans : Supabase -> SQL Editor -> New query
-- ============================================================

-- 0. Table des 8 régions / établissements (visible dans Table Editor)
CREATE TABLE IF NOT EXISTS public.regions (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.regions (id, name) VALUES
  (1, 'دار الطالب والطالبة زاوية بن احميدة (بئر كوات)'),
  (2, 'دار الطالب والطالبة سيدي لعروسي 1'),
  (3, 'دار الطالب والطالبة سيدي لعروسي 2'),
  (4, 'دار الطالبة أقرمود'),
  (5, 'دار الطالبة تكاط'),
  (6, 'دار الطالب تكاط'),
  (7, 'دار الطالب والطالبة سيدي الجازولي'),
  (8, 'دار الطالبة حد الدرى')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 1. Table des comptes Professeurs
CREATE TABLE IF NOT EXISTS public.profs (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  region TEXT NOT NULL REFERENCES public.regions(name) ON UPDATE CASCADE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Table des séances / fiches enregistrées
CREATE TABLE IF NOT EXISTS public.sessions (
  id TEXT PRIMARY KEY,
  prof_id TEXT REFERENCES public.profs(id) ON DELETE SET NULL,
  nom_prof TEXT NOT NULL,
  nom_etudiant TEXT NOT NULL,
  nombre_etudiants INTEGER NOT NULL DEFAULT 1,
  region TEXT NOT NULL REFERENCES public.regions(name) ON UPDATE CASCADE,
  module TEXT NOT NULL,
  titre_module TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Table des paramètres Admin (identifiant + hash du mot de passe)
CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Mise à jour automatique si les tables existaient déjà avec les 4 anciennes régions
ALTER TABLE public.profs DROP CONSTRAINT IF EXISTS profs_region_check;
ALTER TABLE public.sessions DROP CONSTRAINT IF EXISTS sessions_region_check;
UPDATE public.profs SET region = 'دار الطالب والطالبة زاوية بن احميدة (بئر كوات)' WHERE region = 'بئر كواة';
UPDATE public.profs SET region = 'دار الطالبة أقرمود' WHERE region = 'اقرمود';
UPDATE public.profs SET region = 'دار الطالبة حد الدرى' WHERE region = 'حد الدرة';
UPDATE public.profs SET region = 'دار الطالب والطالبة سيدي لعروسي 1' WHERE region = 'سيد لعروسي';
UPDATE public.profs SET region = 'دار الطالب والطالبة سيدي لعروسي 2' WHERE region IN ('سيد لعروسي 2', 'سيدي لعروسي 2');
UPDATE public.sessions SET region = 'دار الطالب والطالبة زاوية بن احميدة (بئر كوات)' WHERE region = 'بئر كواة';
UPDATE public.sessions SET region = 'دار الطالبة أقرمود' WHERE region = 'اقرمود';
UPDATE public.sessions SET region = 'دار الطالبة حد الدرى' WHERE region = 'حد الدرة';
UPDATE public.sessions SET region = 'دار الطالب والطالبة سيدي لعروسي 1' WHERE region = 'سيد لعروسي';
UPDATE public.sessions SET region = 'دار الطالب والطالبة سيدي لعروسي 2' WHERE region IN ('سيد لعروسي 2', 'سيدي لعروسي 2');

-- Index pour accélérer le filtrage par région, prof et date
CREATE INDEX IF NOT EXISTS idx_sessions_region ON public.sessions(region);
CREATE INDEX IF NOT EXISTS idx_sessions_prof_id ON public.sessions(prof_id);
CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON public.sessions(created_at DESC);

-- Activer Row Level Security (RLS)
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Policies pour site statique GitHub Pages (clé anon publique)
DROP POLICY IF EXISTS "forsa_regions_read" ON public.regions;
CREATE POLICY "forsa_regions_read" ON public.regions
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "forsa_profs_all" ON public.profs;
CREATE POLICY "forsa_profs_all" ON public.profs
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "forsa_sessions_all" ON public.sessions;
CREATE POLICY "forsa_sessions_all" ON public.sessions
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "forsa_settings_all" ON public.app_settings;
CREATE POLICY "forsa_settings_all" ON public.app_settings
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

-- Activer la synchronisation en temps réel (Realtime)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.profs;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Données initiales : Compte Admin
INSERT INTO public.app_settings (key, username, password_hash)
VALUES (
  'admin_creds',
  'admin',
  '69026c0f0496d7280e0e60d6a6d7222f81d011a90a39e5ec59f0bf503b4ae965'
)
ON CONFLICT (key) DO NOTHING;

-- Données initiales : 4 comptes Professeurs par défaut
INSERT INTO public.profs (id, username, full_name, region, password_hash)
VALUES
  ('prof-youssef', 'youssef', 'Youssef Benali', 'دار الطالب والطالبة زاوية بن احميدة (بئر كوات)', 'bfa92de5fc8010d3f721f6288eb969fa63244da77d358f53d31ca3c861a5a68d'),
  ('prof-khadija', 'khadija', 'Khadija El Amrani', 'دار الطالبة أقرمود', 'bfa92de5fc8010d3f721f6288eb969fa63244da77d358f53d31ca3c861a5a68d'),
  ('prof-rachid', 'rachid', 'Rachid Mansouri', 'دار الطالبة حد الدرى', 'bfa92de5fc8010d3f721f6288eb969fa63244da77d358f53d31ca3c861a5a68d'),
  ('prof-nadia', 'nadia', 'Nadia Fassi', 'دار الطالب والطالبة سيدي لعروسي 1', 'bfa92de5fc8010d3f721f6288eb969fa63244da77d358f53d31ca3c861a5a68d')
ON CONFLICT (id) DO NOTHING;

-- Données d'exemple (optionnel)
INSERT INTO public.sessions (id, prof_id, nom_prof, nom_etudiant, nombre_etudiants, region, module, titre_module, description, created_at)
VALUES
  ('sample-1', 'prof-youssef', 'Youssef Benali', 'Salma Idrissi', 1, 'دار الطالب والطالبة زاوية بن احميدة (بئر كوات)', 'Développement personnel', 'Confiance en soi et prise de parole', 'Atelier pratique avec exercices de présentation orale devant le groupe et retour constructif.', NOW()),
  ('sample-2', 'prof-khadija', 'Khadija El Amrani', 'Omar Tazi', 1, 'دار الطالبة أقرمود', 'Orientation & Projet', 'Construction du projet personnel', 'Identification des forces, intérêts professionnels et définition des objectifs à court terme.', NOW() - INTERVAL '2 days'),
  ('sample-3', 'prof-rachid', 'Rachid Mansouri', 'Amina Berrada', 1, 'دار الطالبة حد الدرى', 'Soutien scolaire', 'Méthodologie de révision', 'Apprentissage de la méthode Pomodoro, fiches de synthèse et planification hebdomadaire.', NOW() - INTERVAL '4 days'),
  ('sample-4', 'prof-nadia', 'Nadia Fassi', 'Hamza Chraibi', 1, 'دار الطالب والطالبة سيدي لعروسي 1', 'Communication & Soft Skills', 'Travail en équipe et écoute active', 'Jeux de rôle en binôme pour développer l''écoute active et la résolution pacifique des conflits.', NOW() - INTERVAL '6 days'),
  ('sample-5', 'prof-youssef', 'Youssef Benali', 'Imane Ziani', 1, 'دار الطالب والطالبة زاوية بن احميدة (بئر كوات)', 'Informatique & Bureautique', 'Initiation à Word et Excel', 'Création d''un CV structuré et mise en forme d''un tableau de suivi simple.', NOW() - INTERVAL '12 days'),
  ('sample-6', 'prof-khadija', 'Khadija El Amrani', 'Mehdi Alaoui', 1, 'دار الطالبة أقرمود', 'Développement personnel', 'Gestion du temps et priorités', 'Utilisation de la matrice d''Eisenhower pour organiser les études et les activités associatives.', NOW() - INTERVAL '17 days')
ON CONFLICT (id) DO NOTHING;