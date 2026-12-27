-- Demo content for README screenshots: three breakdowns in the history and three planner projects.
--
-- Run it in the Supabase SQL editor, after setting the two values below. It is safe to run again:
-- every row has a fixed id and is updated in place, so switching v_lang from 'en' to 'tr' rewrites
-- the same rows in the other language. The app picks the planner up on its next sync (bring it to
-- the foreground) and the history the next time the home screen loads.
--
-- Other planner projects of the account are marked deleted, so only the demo ones show. They are
-- tombstones, not gone: until the 30-day purge, setting deleted_at back to NULL restores them.
-- The history is left alone; the demo rows are simply newer, so they are the ones on screen.

DO $$
DECLARE
  v_email TEXT := 'hsenel00@gmail.com';  -- the account the screenshots are taken with
  v_lang  TEXT := 'en';               -- 'en' or 'tr'

  v_user UUID;
  v_now  TIMESTAMPTZ := NOW();
  en     BOOLEAN;

  -- Ids sort in the order the planner should list the projects in.
  p_thesis CONSTANT UUID := '5e7b057a-057c-428d-8d47-1380dc654f52';
  p_moving CONSTANT UUID := '7138bd8f-b75a-4c83-89a5-fb4d482ec08b';
  p_jobs   CONSTANT UUID := '786894b9-b4cc-4f99-9fba-5d21050d39b5';

  b_dentist CONSTANT UUID := 'cc4c6368-0567-4e9a-babd-7438f961e823';
  b_kitchen CONSTANT UUID := '88e12159-46f3-4e89-ae80-e35bed13c3b8';
  b_emails  CONSTANT UUID := '515da80e-4390-4fde-915c-51dc80709c2d';
BEGIN
  IF v_lang NOT IN ('en', 'tr') THEN
    RAISE EXCEPTION 'v_lang must be en or tr, not %', v_lang;
  END IF;
  en := v_lang = 'en';

  SELECT id INTO v_user FROM auth.users WHERE email = v_email;
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'No account with the email %', v_email;
  END IF;

  -- ─── Planner ────────────────────────────────────────────────────────────────────────────────

  UPDATE public.planner_tasks
  SET deleted_at = v_now, client_updated_at = v_now
  WHERE user_id = v_user AND deleted_at IS NULL
    AND project_id NOT IN (p_thesis, p_moving, p_jobs);

  UPDATE public.planner_projects
  SET deleted_at = v_now, client_updated_at = v_now
  WHERE user_id = v_user AND deleted_at IS NULL
    AND id NOT IN (p_thesis, p_moving, p_jobs);

  INSERT INTO public.planner_projects (id, user_id, title, color, client_updated_at)
  VALUES
    (p_thesis, v_user, CASE WHEN en THEN 'Thesis submission' ELSE 'Tez teslimi' END, '#8B5CF6', v_now),
    (p_moving, v_user, CASE WHEN en THEN 'Moving apartments' ELSE 'Ev taşıma' END, '#34D399', v_now),
    (p_jobs, v_user, CASE WHEN en THEN 'Job applications' ELSE 'İş başvuruları' END, '#60A5FA', v_now)
  ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title, color = EXCLUDED.color, deleted_at = NULL,
      client_updated_at = EXCLUDED.client_updated_at;

  INSERT INTO public.planner_tasks (id, project_id, user_id, title, is_completed, position, client_updated_at)
  VALUES
    ('a5af3b7b-b5e9-4098-8be5-4691c3742763', p_thesis, v_user,
      CASE WHEN en THEN 'Email my advisor about chapter 3' ELSE 'Danışmanıma 3. bölüm için e-posta at' END, TRUE, 0, v_now),
    ('a5969cfd-ba7c-43b0-8169-5cd808412506', p_thesis, v_user,
      CASE WHEN en THEN 'Fix the citations in chapter 2' ELSE '2. bölümün kaynakçasını düzelt' END, TRUE, 1, v_now),
    ('8807b34e-269e-4442-90aa-8707c2b667cc', p_thesis, v_user,
      CASE WHEN en THEN 'Draft the conclusion' ELSE 'Sonucun ilk taslağını yaz' END, FALSE, 2, v_now),
    ('f88ed74f-183d-4271-9918-85db178315a7', p_thesis, v_user,
      CASE WHEN en THEN 'Format to the faculty template' ELSE 'Fakülte şablonuna göre biçimlendir' END, FALSE, 3, v_now),
    ('2d51968a-bf17-40f1-902e-b8745fc38e1d', p_thesis, v_user,
      CASE WHEN en THEN 'Upload to the submission portal' ELSE 'Teslim sistemine yükle' END, FALSE, 4, v_now),

    ('10ff94b7-db7b-4c91-9be6-aef5dca3efc7', p_moving, v_user,
      CASE WHEN en THEN 'Get quotes from three movers' ELSE 'Üç nakliyeciden fiyat al' END, TRUE, 0, v_now),
    ('5e07b310-f607-4948-9a8c-46e7ceb92b6f', p_moving, v_user,
      CASE WHEN en THEN 'Cancel internet at the old address' ELSE 'Eski adresteki interneti iptal et' END, FALSE, 1, v_now),
    ('ceddb90a-2d4b-4ab3-ba3e-ad7b0ef87f22', p_moving, v_user,
      CASE WHEN en THEN 'Pack the kitchen' ELSE 'Mutfağı paketle' END, FALSE, 2, v_now),
    ('adde5114-bef5-4210-8ac4-7fb6daaca1f8', p_moving, v_user,
      CASE WHEN en THEN 'Update my address at the bank' ELSE 'Bankada adresimi güncelle' END, FALSE, 3, v_now),

    ('5a4c49c3-ff2d-4d97-8954-a18d6231bb03', p_jobs, v_user,
      CASE WHEN en THEN 'Update my CV and portfolio links' ELSE 'CV ve portfolyo bağlantılarını güncelle' END, TRUE, 0, v_now),
    ('1306be10-dcb0-4774-9410-cb6a9d707f42', p_jobs, v_user,
      CASE WHEN en THEN 'Shortlist five roles' ELSE 'Beş pozisyon seç' END, FALSE, 1, v_now),
    ('ab4f4986-1f6e-439d-b1c8-325c3bbfd38e', p_jobs, v_user,
      CASE WHEN en THEN 'Tailor the cover letter' ELSE 'Ön yazıyı pozisyona göre uyarla' END, FALSE, 2, v_now),
    ('29d82b4c-22d3-4862-9518-3a43ad793cbf', p_jobs, v_user,
      CASE WHEN en THEN 'Prepare a one-minute project pitch' ELSE 'Bir dakikalık proje anlatımını hazırla' END, FALSE, 3, v_now)
  ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title, is_completed = EXCLUDED.is_completed, position = EXCLUDED.position,
      deleted_at = NULL, client_updated_at = EXCLUDED.client_updated_at;

  -- ─── History ────────────────────────────────────────────────────────────────────────────────
  -- Steps follow the break-task contract: 3 to 7 steps, the first one easy, 1 to 10 minutes each.

  INSERT INTO public.task_breakdowns (
    id, user_id, title, empathy_bridge, first_step_hook, stopping_point, steps,
    completed_step_count, completed_at, created_at
  )
  VALUES
    (b_dentist, v_user,
      CASE WHEN en THEN 'Book the dentist appointment I keep putting off'
           ELSE 'Sürekli ertelediğim diş randevusunu almam lazım' END,
      CASE WHEN en THEN 'A call you have put off for months feels far bigger than it is; the call itself takes about three minutes.'
           ELSE 'Aylardır ertelenen bir telefon olduğundan büyük görünür; aramanın kendisi üç dakika sürer.' END,
      CASE WHEN en THEN 'Put your phone on the table, screen up.'
           ELSE 'Telefonunu ekranı yukarı bakacak şekilde masaya koy.' END,
      CASE WHEN en THEN 'Booked. You can stop here: the hard part was the call, and it is done.'
           ELSE 'Randevu alındı. Burada bırakabilirsin: zor olan aramaktı ve yaptın.' END,
      CASE WHEN en THEN '[
        {"id":"step-1","title":"Find the clinic''s number","instruction":"Look it up in your contacts or on the clinic''s website. Done when it is on your screen.","estimated_minutes":2,"difficulty":"easy"},
        {"id":"step-2","title":"Pick two free half-days","instruction":"Check your calendar and choose two half-days in the next two weeks.","estimated_minutes":2,"difficulty":"easy"},
        {"id":"step-3","title":"Make the call","instruction":"Ask for the first slot on one of those days. Say it is a routine check-up.","estimated_minutes":5,"difficulty":"medium"},
        {"id":"step-4","title":"Save it with a reminder","instruction":"Add the appointment to your calendar with a reminder the day before.","estimated_minutes":1,"difficulty":"easy"}
      ]' ELSE '[
        {"id":"step-1","title":"Kliniğin numarasını bul","instruction":"Rehberinde ya da kliniğin sitesinde ara. Numara ekranındaysa bitti.","estimated_minutes":2,"difficulty":"easy"},
        {"id":"step-2","title":"İki boş yarım gün seç","instruction":"Takvimine bak ve önümüzdeki iki haftada iki yarım gün seç.","estimated_minutes":2,"difficulty":"easy"},
        {"id":"step-3","title":"Ara","instruction":"O günlerden birindeki ilk boş saati iste. Rutin kontrol olduğunu söyle.","estimated_minutes":5,"difficulty":"medium"},
        {"id":"step-4","title":"Hatırlatıcıyla kaydet","instruction":"Randevuyu takvimine ekle, bir gün önceden hatırlatıcı kur.","estimated_minutes":1,"difficulty":"easy"}
      ]' END::jsonb,
      4, v_now - INTERVAL '3 days' + INTERVAL '20 minutes', v_now - INTERVAL '3 days'),

    (b_kitchen, v_user,
      CASE WHEN en THEN 'Clean the kitchen before the guests arrive on Sunday'
           ELSE 'Pazar misafirler gelmeden mutfağı toplamam lazım' END,
      CASE WHEN en THEN 'A messy kitchen shouts do all of it now; you will not do all of it, and the guests will never notice.'
           ELSE 'Dağınık bir mutfak "hepsini şimdi yap" diye bağırır; hepsini yapmayacaksın ve misafirler bunu fark etmeyecek.' END,
      CASE WHEN en THEN 'Stand at the sink. Do not touch anything yet.'
           ELSE 'Lavabonun önüne geç. Henüz hiçbir şeye dokunma.' END,
      CASE WHEN en THEN 'The kitchen is ready for guests. Anything more is a bonus.'
           ELSE 'Mutfak misafire hazır. Bundan sonrası bonus.' END,
      CASE WHEN en THEN '[
        {"id":"step-1","title":"Clear one counter","instruction":"Dishes go to the sink, everything else back where it lives.","estimated_minutes":3,"difficulty":"easy"},
        {"id":"step-2","title":"Load the dishwasher","instruction":"Load what is in the sink and start it. Hand-wash only what does not fit.","estimated_minutes":5,"difficulty":"easy"},
        {"id":"step-3","title":"Wipe the counters","instruction":"Wipe every counter with a damp cloth until it looks clean.","estimated_minutes":4,"difficulty":"medium"},
        {"id":"step-4","title":"Take out the trash","instruction":"Tie the bag, take it out and put in a fresh one.","estimated_minutes":2,"difficulty":"easy"}
      ]' ELSE '[
        {"id":"step-1","title":"Bir tezgahı boşalt","instruction":"Bulaşıklar lavaboya, geri kalan her şey kendi yerine.","estimated_minutes":3,"difficulty":"easy"},
        {"id":"step-2","title":"Bulaşık makinesini doldur","instruction":"Lavabodakileri yerleştir ve çalıştır. Sığmayanları elde yıka.","estimated_minutes":5,"difficulty":"easy"},
        {"id":"step-3","title":"Tezgahları sil","instruction":"Tüm tezgahları nemli bir bezle temiz görünene kadar sil.","estimated_minutes":4,"difficulty":"medium"},
        {"id":"step-4","title":"Çöpü çıkar","instruction":"Torbayı bağla, dışarı çıkar ve yenisini tak.","estimated_minutes":2,"difficulty":"easy"}
      ]' END::jsonb,
      4, v_now - INTERVAL '2 days' + INTERVAL '25 minutes', v_now - INTERVAL '2 days'),

    (b_emails, v_user,
      CASE WHEN en THEN 'Reply to the emails I''ve been avoiding all week'
           ELSE 'Bütün hafta kaçtığım e-postalara cevap vermem lazım' END,
      CASE WHEN en THEN 'An inbox you have been avoiding gets heavier every day, but you only ever have to face one email at a time.'
           ELSE 'Kaçtığın bir gelen kutusu her gün biraz daha ağırlaşır, ama her seferinde yalnızca tek bir e-postayla yüzleşmen gerekir.' END,
      CASE WHEN en THEN 'Open your inbox. Do not read anything yet.'
           ELSE 'Gelen kutunu aç. Henüz hiçbir şey okuma.' END,
      CASE WHEN en THEN 'Three replies sent is a real win. You can stop here and leave the rest for tomorrow.'
           ELSE 'Üç cevap göndermek gerçek bir kazanç. Burada bırakıp gerisini yarına bırakabilirsin.' END,
      CASE WHEN en THEN '[
        {"id":"step-1","title":"Sort by oldest first","instruction":"Sort the inbox so the oldest unanswered email is at the top.","estimated_minutes":1,"difficulty":"easy"},
        {"id":"step-2","title":"Star the three that matter","instruction":"Star the three emails where someone is waiting on you.","estimated_minutes":3,"difficulty":"easy"},
        {"id":"step-3","title":"Answer the shortest one","instruction":"Reply in three sentences or fewer and send it.","estimated_minutes":5,"difficulty":"medium"},
        {"id":"step-4","title":"Answer the other two","instruction":"Same rule: short, clear, sent. Perfect can wait.","estimated_minutes":10,"difficulty":"medium"},
        {"id":"step-5","title":"Archive what needs no reply","instruction":"Archive newsletters and anything that needs no answer.","estimated_minutes":5,"difficulty":"easy"}
      ]' ELSE '[
        {"id":"step-1","title":"En eskiden başlayarak sırala","instruction":"Gelen kutusunu en eski cevapsız e-posta en üstte olacak şekilde sırala.","estimated_minutes":1,"difficulty":"easy"},
        {"id":"step-2","title":"Önemli üçünü yıldızla","instruction":"Birinin senden cevap beklediği üç e-postayı yıldızla.","estimated_minutes":3,"difficulty":"easy"},
        {"id":"step-3","title":"En kısa olanı cevapla","instruction":"En fazla üç cümleyle cevap yaz ve gönder.","estimated_minutes":5,"difficulty":"medium"},
        {"id":"step-4","title":"Diğer ikisini cevapla","instruction":"Aynı kural: kısa, net, gönderildi. Mükemmel olan bekleyebilir.","estimated_minutes":10,"difficulty":"medium"},
        {"id":"step-5","title":"Cevap gerektirmeyenleri arşivle","instruction":"Bültenleri ve cevap gerektirmeyen her şeyi arşivle.","estimated_minutes":5,"difficulty":"easy"}
      ]' END::jsonb,
      2, NULL, v_now - INTERVAL '1 day')
  ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title, empathy_bridge = EXCLUDED.empathy_bridge,
      first_step_hook = EXCLUDED.first_step_hook, stopping_point = EXCLUDED.stopping_point,
      steps = EXCLUDED.steps, completed_step_count = EXCLUDED.completed_step_count,
      completed_at = EXCLUDED.completed_at, created_at = EXCLUDED.created_at;

  RAISE NOTICE 'Demo content written in % for %', v_lang, v_email;
END
$$;
