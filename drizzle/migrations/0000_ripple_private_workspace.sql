CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 display_name text NOT NULL DEFAULT '' CHECK (length(display_name) <= 100),
 organization text NOT NULL DEFAULT '' CHECK (length(organization) <= 120),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE(display_name, organization) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE TABLE public.user_roles (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin'))
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_read ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.initialize_ripple_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 INSERT INTO public.profiles(id,display_name) VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data->>'full_name',NEW.raw_user_meta_data->>'name',''),100));
 INSERT INTO public.user_roles(user_id,role) VALUES (NEW.id,'user');
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.initialize_ripple_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ripple_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.initialize_ripple_user();
INSERT INTO public.profiles(id,display_name) SELECT id,left(coalesce(raw_user_meta_data->>'full_name',''),100) FROM auth.users ON CONFLICT DO NOTHING;
INSERT INTO public.user_roles(user_id,role) SELECT id,'user' FROM auth.users ON CONFLICT DO NOTHING;
CREATE TABLE public.decisions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 160),
 description text NOT NULL CHECK(length(description) BETWEEN 15 AND 5000),
 category text NOT NULL CHECK(category IN ('Product','Pricing','Staffing','Vendor','Policy','Infrastructure')),
 department text NOT NULL CHECK(department IN ('engineering','marketing','sales','finance','support','operations','management')),
 implementation_date date NOT NULL,
 priority text NOT NULL CHECK(priority IN ('Critical','High','Medium','Low')),
 status text NOT NULL DEFAULT 'Analyzed' CHECK(status IN ('Analyzed','Approved','Reversed')),
 analysis jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.decisions TO authenticated;
GRANT ALL ON public.decisions TO service_role;
ALTER TABLE public.decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY decisions_read ON public.decisions FOR SELECT TO authenticated USING(user_id = (select auth.uid()));
CREATE INDEX decisions_owner_created_idx ON public.decisions(user_id,created_at DESC,id);
CREATE TABLE public.actions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 decision_id uuid NOT NULL REFERENCES public.decisions(id) ON DELETE CASCADE,
 title text NOT NULL,
 department text NOT NULL,
 owner text NOT NULL,
 priority text NOT NULL CHECK(priority IN ('Critical','High','Medium','Low')),
 due date NOT NULL,
 status text NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','In Progress','Completed','Needs Review')),
 detail text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(decision_id,title)
);
GRANT SELECT ON public.actions TO authenticated;
GRANT ALL ON public.actions TO service_role;
ALTER TABLE public.actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY actions_read ON public.actions FOR SELECT TO authenticated USING(user_id = (select auth.uid()));
CREATE INDEX actions_owner_created_idx ON public.actions(user_id,created_at DESC);
CREATE INDEX actions_decision_idx ON public.actions(decision_id);
CREATE TABLE public.history_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 decision_id uuid NOT NULL REFERENCES public.decisions(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('created','analyzed','approved','assigned','changed','reversed')),
 actor text NOT NULL,
 note text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.history_events TO authenticated;
GRANT ALL ON public.history_events TO service_role;
ALTER TABLE public.history_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY history_read ON public.history_events FOR SELECT TO authenticated USING(user_id = (select auth.uid()));
CREATE INDEX history_owner_created_idx ON public.history_events(user_id,created_at DESC);
CREATE INDEX history_decision_idx ON public.history_events(decision_id);
CREATE FUNCTION public.mutate_ripple(_command text, _data jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid(); did uuid; actor_name text; d public.decisions%rowtype; a public.actions%rowtype; n integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 SELECT coalesce(nullif(display_name,''),'Workspace member') INTO actor_name FROM public.profiles WHERE id=uid;
 actor_name := coalesce(actor_name,'Workspace member');
 IF _command='create' THEN
  IF jsonb_typeof(_data->'analysis') <> 'object' OR _data->'analysis'->>'engine' IS DISTINCT FROM 'demo-deterministic' OR jsonb_typeof(_data->'analysis'->'impacts') <> 'array' OR jsonb_array_length(_data->'analysis'->'impacts') > 7 THEN RAISE EXCEPTION 'Invalid analysis'; END IF;
  INSERT INTO public.decisions(user_id,title,description,category,department,implementation_date,priority,analysis)
   VALUES(uid,_data->>'title',_data->>'description',_data->>'category',_data->>'department',(_data->>'date')::date,_data->>'priority',_data->'analysis') RETURNING id INTO did;
  INSERT INTO public.history_events(user_id,decision_id,kind,actor,note) VALUES(uid,did,'created',actor_name,_data->>'title'),(uid,did,'analyzed','Ripple OS (illustrative engine)','Illustrative dependency analysis completed');
  RETURN did;
 END IF;
 IF _command='action' THEN
  SELECT * INTO a FROM public.actions WHERE id=(_data->>'id')::uuid AND user_id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Action not found'; END IF;
  IF _data->>'status' NOT IN ('Pending','In Progress','Completed','Needs Review') OR _data->>'status' IS NULL THEN RAISE EXCEPTION 'Invalid status'; END IF;
  IF a.status = _data->>'status' THEN RETURN a.decision_id; END IF;
  UPDATE public.actions SET status=_data->>'status' WHERE id=a.id;
  INSERT INTO public.history_events(user_id,decision_id,kind,actor,note) VALUES(uid,a.decision_id,'changed',actor_name,'Action "'||a.title||'" → '||(_data->>'status'));
  RETURN a.decision_id;
 END IF;
 did := (_data->>'id')::uuid;
 SELECT * INTO d FROM public.decisions WHERE id=did AND user_id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Decision not found'; END IF;
 IF _command='approve' THEN
  IF d.status='Approved' THEN RETURN did; END IF;
  IF d.status <> 'Analyzed' THEN RAISE EXCEPTION 'Only analyzed decisions can be approved'; END IF;
  INSERT INTO public.actions(user_id,decision_id,title,department,owner,priority,due,detail)
   SELECT uid,did,i->>'nextStep',i->>'name',coalesce(i->'stakeholders'->>0,'Unassigned'),CASE i->>'severity' WHEN 'high' THEN 'High' WHEN 'medium' THEN 'Medium' ELSE 'Low' END,current_date+(2+ord::int),i->>'summary'
   FROM jsonb_array_elements(d.analysis->'impacts') WITH ORDINALITY AS x(i,ord) ON CONFLICT(decision_id,title) DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.decisions SET status='Approved' WHERE id=did;
  INSERT INTO public.history_events(user_id,decision_id,kind,actor,note) VALUES(uid,did,'approved',actor_name,'Decision approved'),(uid,did,'assigned',actor_name,n||' actions assigned to illustrative stakeholders');
 ELSIF _command='reverse' THEN
  IF d.status='Reversed' THEN RETURN did; END IF;
  IF d.status <> 'Approved' THEN RAISE EXCEPTION 'Only approved decisions can be reversed'; END IF;
  IF jsonb_typeof(_data->'keep') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid kept actions'; END IF;
  IF EXISTS(SELECT 1 FROM jsonb_array_elements_text(_data->'keep') k(id) WHERE NOT EXISTS(SELECT 1 FROM public.actions WHERE id=k.id::uuid AND decision_id=did AND user_id=uid)) THEN RAISE EXCEPTION 'Invalid kept action'; END IF;
  UPDATE public.actions SET status='Needs Review' WHERE decision_id=did AND user_id=uid AND id::text NOT IN (SELECT jsonb_array_elements_text(_data->'keep'));
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.decisions SET status='Reversed' WHERE id=did;
  INSERT INTO public.history_events(user_id,decision_id,kind,actor,note) VALUES(uid,did,'reversed',actor_name,'Decision reversed · '||n||' actions flagged for review/recovery');
 ELSE RAISE EXCEPTION 'Invalid operation'; END IF;
 RETURN did;
END; $$;
REVOKE ALL ON FUNCTION public.mutate_ripple(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.mutate_ripple(text,jsonb) TO authenticated;
