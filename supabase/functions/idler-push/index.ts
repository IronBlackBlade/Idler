// Velmora: wysyłka zaległych powiadomień push.
// Diagnostyka: zwraca liczbę rekordów kolejki, urządzeń, prób, sukcesów i błędów.
// Nie usuwa powiadomień przed próbą wysłania. Błędy przejściowe ponawia po 5 minutach.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const RETRY_DELAY_MS = 5 * 60 * 1000;
const MAX_ERROR_LENGTH = 500;

function getProvider(endpoint: string): string {
  try {
    const host = new URL(endpoint).hostname;
    if (host.includes("web.push.apple.com")) return "apple";
    if (host.includes("fcm.googleapis.com")) return "fcm";
    return host;
  } catch {
    return "unknown";
  }
}

function errorDetails(error: unknown): { status: number | null; message: string } {
  const value = error as { statusCode?: number; message?: string; body?: string };
  const status = Number.isFinite(value?.statusCode) ? Number(value.statusCode) : null;
  const message = String(value?.body || value?.message || error || "Unknown push error")
    .replace(/[\r\n]+/g, " ")
    .slice(0, MAX_ERROR_LENGTH);
  return { status, message };
}

Deno.serve(async (request: Request) => {
  const secret = Deno.env.get("PUSH_CRON_SECRET") || "";
  if (!secret || request.headers.get("x-push-secret") !== secret) {
    return new Response("forbidden", { status: 403 });
  }

  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
  if (!publicKey || !privateKey) {
    return Response.json({ error: "Missing VAPID keys" }, { status: 500 });
  }

  try {
    webpush.setVapidDetails(
      Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com",
      publicKey,
      privateKey,
    );
  } catch (error) {
    return Response.json({ error: `Invalid VAPID configuration: ${String(error)}` }, { status: 500 });
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );

  const now = new Date();
  const { data: due, error: queueError } = await admin
    .from("push_queue")
    .select("id, user_id, tag, kind, title, body, attempt_count")
    .lte("fire_at", now.toISOString())
    .order("fire_at", { ascending: true })
    .limit(200);

  if (queueError) {
    return Response.json({ error: "queue_read_failed", details: queueError.message }, { status: 500 });
  }
  if (!due?.length) {
    return Response.json({ due: 0, subscriptions: 0, targets: 0, attempted: 0, sent: 0, failed: 0, noTargets: 0 }, { status: 200 });
  }

  const userIds = [...new Set(due.map((row) => row.user_id))];
  const { data: subscriptions, error: subscriptionsError } = await admin
    .from("push_subscriptions")
    .select("endpoint, user_id, p256dh, auth, prefs")
    .in("user_id", userIds);

  if (subscriptionsError) {
    return Response.json({
      error: "subscriptions_read_failed",
      details: subscriptionsError.message,
      due: due.length,
    }, { status: 500 });
  }

  let attempted = 0;
  let sent = 0;
  let failed = 0;
  let noTargets = 0;
  const removedEndpoints = new Set<string>();
  const failureSamples: Array<{ queueId: number; provider: string; status: number | null; message: string }> = [];
  const providerStats: Record<string, { attempted: number; sent: number; failed: number }> = {};

  for (const row of due) {
    // Test omija preferencje kategorii, ale nadal wysyłany jest wyłącznie
    // do urządzeń należących do użytkownika, który utworzył test.
    const targets = (subscriptions || []).filter((sub) =>
      sub.user_id === row.user_id &&
      (row.kind === "test" || (sub.prefs && sub.prefs[row.kind] === true))
    );

    if (targets.length === 0) {
      noTargets++;
      const retryAt = new Date(Date.now() + RETRY_DELAY_MS).toISOString();
      const { error: retryError } = await admin
        .from("push_queue")
        .update({
          attempt_count: (row.attempt_count || 0) + 1,
          last_attempt_at: new Date().toISOString(),
          last_error: "No eligible push subscriptions for this user/kind",
          fire_at: retryAt,
        })
        .eq("id", row.id);
      if (retryError) failureSamples.push({ queueId: row.id, provider: "queue", status: null, message: retryError.message });
      continue;
    }

    let rowFailed = false;
    for (const sub of targets) {
      const provider = getProvider(sub.endpoint);
      providerStats[provider] ||= { attempted: 0, sent: 0, failed: 0 };
      attempted++;
      providerStats[provider].attempted++;

      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: row.title, body: row.body, tag: row.tag, kind: row.kind }),
          { TTL: 3600 },
        );
        sent++;
        providerStats[provider].sent++;
      } catch (error) {
        failed++;
        providerStats[provider].failed++;
        const details = errorDetails(error);
        failureSamples.push({ queueId: row.id, provider, status: details.status, message: details.message });
        if (details.status === 404 || details.status === 410) {
          // Endpoint jest trwale nieaktualny; usuń subskrypcję, nie ponawiaj jej w kółko.
          removedEndpoints.add(sub.endpoint);
        } else {
          rowFailed = true;
        }
      }
    }

    if (rowFailed) {
      // Ponów tylko w razie błędu. Nie usuwaj rekordu przed poznaniem wyniku.
      const retryAt = new Date(Date.now() + RETRY_DELAY_MS).toISOString();
      const { error: retryError } = await admin
        .from("push_queue")
        .update({
          attempt_count: (row.attempt_count || 0) + 1,
          last_attempt_at: new Date().toISOString(),
          last_error: failureSamples.filter((item) => item.queueId === row.id).map((item) => `${item.provider} ${item.status ?? "error"}: ${item.message}`).join(" | ").slice(0, MAX_ERROR_LENGTH),
          fire_at: retryAt,
        })
        .eq("id", row.id);
      if (retryError) failureSamples.push({ queueId: row.id, provider: "queue", status: null, message: retryError.message });
    } else {
      const { error: deleteError } = await admin.from("push_queue").delete().eq("id", row.id);
      if (deleteError) failureSamples.push({ queueId: row.id, provider: "queue", status: null, message: deleteError.message });
    }
  }

  let removed = 0;
  if (removedEndpoints.size > 0) {
    const { error: removeError, count } = await admin
      .from("push_subscriptions")
      .delete({ count: "exact" })
      .in("endpoint", [...removedEndpoints]);
    if (removeError) {
      failureSamples.push({ queueId: -1, provider: "database", status: null, message: removeError.message });
    } else {
      removed = count || removedEndpoints.size;
    }
  }

  return Response.json({
    due: due.length,
    subscriptions: subscriptions?.length || 0,
    targets: attempted,
    attempted,
    sent,
    failed,
    noTargets,
    removed,
    providers: providerStats,
    failures: failureSamples.slice(0, 20),
  }, { status: 200 });
});
