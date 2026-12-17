// Edge Function "idler-push": wysyła zaległe powiadomienia push z tabeli push_queue.
// Wywoływana co minutę przez pg_cron (patrz docs/POWIADOMIENIA.md), z nagłówkiem x-push-secret.
// Wdrożenie: supabase functions deploy idler-push --no-verify-jwt
// Sekrety:   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:ty@example.com PUSH_CRON_SECRET=...
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

Deno.serve(async (request: Request) => {
  const secret = Deno.env.get("PUSH_CRON_SECRET") || "";
  if (!secret || request.headers.get("x-push-secret") !== secret) {
    return new Response("forbidden", { status: 403 });
  }

  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com",
    Deno.env.get("VAPID_PUBLIC_KEY") || "",
    Deno.env.get("VAPID_PRIVATE_KEY") || "",
  );

  const admin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );

  const { data: due, error } = await admin
    .from("push_queue")
    .select("id, user_id, tag, kind, title, body")
    .lte("fire_at", new Date().toISOString())
    .order("fire_at", { ascending: true })
    .limit(200);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
  if (!due || due.length === 0) {
    return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
  }

  // Najpierw usuwamy z kolejki, żeby kolejne wywołanie nie wysłało tego samego dwa razy.
  await admin.from("push_queue").delete().in("id", due.map((row) => row.id));

  const userIds = [...new Set(due.map((row) => row.user_id))];
  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("endpoint, user_id, p256dh, auth, prefs")
    .in("user_id", userIds);

  let sent = 0;
  const dead: string[] = [];

  for (const row of due) {
    const targets = (subs || []).filter((sub) =>
      sub.user_id === row.user_id && (row.kind === "test" || (sub.prefs && sub.prefs[row.kind] === true))
    );
    for (const sub of targets) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: row.title, body: row.body, tag: row.tag, kind: row.kind }),
          { TTL: 3600 },
        );
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          dead.push(sub.endpoint);
        }
      }
    }
  }

  if (dead.length > 0) {
    await admin.from("push_subscriptions").delete().in("endpoint", dead);
  }

  return new Response(JSON.stringify({ sent, removed: dead.length }), { status: 200 });
});
