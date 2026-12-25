// 43.80 SVA-E · Envía las notificaciones push programadas (avisos, incidencias, tablón y disponibles).
// La llama cada minuto una tarea programada (pg_cron) con un secreto guardado en Vault.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const APP = "https://guardias4380.github.io/";

function json(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  const secreto = req.headers.get("x-cron-secret") || "";
  const { data: ok } = await sb.rpc("notif_secreto_ok", { p: secreto });
  if (!ok) return json({ error: "no autorizado" }, 401);

  // Claves VAPID: se generan la primera vez y se guardan cifradas en Vault (nadie las ve)
  let { data: keys } = await sb.rpc("notif_vapid");
  if (!keys) {
    const k = webpush.generateVAPIDKeys();
    await sb.rpc("notif_guardar_vapid", { p_publica: k.publicKey, p_privada: k.privateKey });
    ({ data: keys } = await sb.rpc("notif_vapid"));
  }
  webpush.setVapidDetails(APP, keys.publica, keys.privada);

  const { data: lote, error } = await sb.rpc("notif_lote");
  if (error) return json({ error: error.message }, 500);
  const pendientes: number[] = lote.pendientes || [];
  if (!pendientes.length) return json({ enviados: 0 });

  let enviados = 0, fallidos = 0, borradas = 0, sinMovil = 0;
  for (const env of lote.envios || []) {
    const items = env.items as { texto: string; seccion: string }[];
    if (!env.subs.length) { sinMovil++; continue; }
    const n = items.length;
    const soloInc = items.every(i => i.seccion === "incid");
    const soloTablon = items.every(i => i.seccion === "tablon");
    const hayTablon = items.some(i => i.seccion === "tablon");
    const prueba = items.every(i => i.texto.startsWith("Notificación de prueba"));
    const disp = items.find(i => i.seccion === "disp"), dispAdm = items.find(i => i.seccion === "dispadm");
    const titulo = prueba ? "43.80 SVA-E"
      : dispAdm && n === 1 ? (dispAdm.texto.includes("fuera de plazo a") ? "Disponible fuera de plazo" : "Disponibles de enfermería listos")
      : disp && n === 1 ? (disp.texto.includes("sin cubrir:") || disp.texto.startsWith("Días sin cubrir") ? "Guardias sin cubrir" : "Envía tus disponibles")
      : disp || dispAdm ? "Novedades en la 43.80"
      : soloTablon ? (n > 1 ? n + " guardias nuevas en el tablón" : "Nueva guardia en el tablón")
      : hayTablon ? "Novedades en la 43.80"
      : items.some(i => i.texto.startsWith("🔴")) ? "🔴 Aviso urgente para tu guardia"
      : soloInc ? (n > 1 ? n + " incidencias del turno anterior" : "Incidencia del turno anterior")
      : (n > 1 ? n + " avisos para tu guardia" : "Aviso para tu guardia");
    const cuerpo = n > 1 ? items.slice(0, 4).map(i => "• " + i.texto).join("\n") + (n > 4 ? "\n…" : "") : items[0].texto;
    const ir = disp ? "disp" : dispAdm ? "dispadm" : soloTablon ? "tablon" : soloInc ? "incid" : "avisos";
    const payload = JSON.stringify({ title: titulo, body: cuerpo, url: APP + "?ir=" + ir });
    for (const s of env.subs) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: (disp || dispAdm ? 12 : 6) * 3600, urgency: "high" });
        enviados++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { await sb.rpc("notif_borrar_sub", { p_endpoint: s.endpoint }); borradas++; }
        else fallidos++;
      }
    }
  }
  const resultado = `enviados ${enviados}, fallidos ${fallidos}, caducadas ${borradas}, destinatarios sin móvil ${sinMovil}`;
  await sb.rpc("notif_marcar", { p_ids: pendientes, p_resultado: resultado });
  return json({ pendientes: pendientes.length, enviados, fallidos, borradas, sinMovil });
});
