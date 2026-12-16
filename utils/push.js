// Envio de notificacoes Web Push para os aparelhos dos utilizadores do painel.
// As chaves VAPID ficam no .env (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT).

var webpush = require("web-push");
var { PushSubscription } = require("../models/index.js");
var { Users } = require("../models/Users.js");
var { parsePermissoes } = require("../protect/index.js");

var vapidPublica = process.env.VAPID_PUBLIC_KEY || "";
var vapidPrivada = process.env.VAPID_PRIVATE_KEY || "";
var vapidAssunto = process.env.VAPID_SUBJECT || "mailto:admin@kamatambu.ao";

var configurado = false;
if (vapidPublica && vapidPrivada) {
    try {
        webpush.setVapidDetails(vapidAssunto, vapidPublica, vapidPrivada);
        configurado = true;
    } catch (e) {
        console.error("[PUSH] Chaves VAPID invalidas:", e && e.message ? e.message : e);
    }
}

// Permissoes por omissao de cada tipo (igual ao painel).
var PADRAO_TIPO = {
    pedagogico: ["dashboard", "matriculas", "turmas", "cursos", "formadores", "programas", "academico", "preinscricoes"],
    tesouraria: ["dashboard", "tesouraria", "estoque"],
    formador: ["dashboard", "academico", "programas"],
    recursos_humanos: ["dashboard"]
};

function podeVerModulo(user, modulo) {
    if (!user) return false;
    if (user.eAdmin || user.tipo === "admin") return true;
    var custom = parsePermissoes(user.permissoes);
    if (custom !== null) return custom.indexOf(modulo) !== -1;
    return (PADRAO_TIPO[user.tipo] || []).indexOf(modulo) !== -1;
}

function chaveEndpoint(endpoint) {
    return require("crypto").createHash("sha256").update(String(endpoint)).digest("hex");
}

function chavePublica() {
    return configurado ? vapidPublica : null;
}

// Envia uma notificacao para todos os aparelhos dos utilizadores que podem
// ver o modulo indicado. Nunca lanca erro para nao quebrar o pedido original.
async function notificarModulo(modulo, dados) {
    if (!configurado) {
        console.log("[PUSH] Chaves VAPID nao configuradas. Notificacao ignorada.");
        return { enviadas: 0 };
    }

    try {
        var subs = await PushSubscription.findAll();
        if (!subs.length) return { enviadas: 0 };

        var ids = [];
        subs.forEach(function (s) {
            if (ids.indexOf(s.user_id) === -1) ids.push(s.user_id);
        });

        var utilizadores = await Users.findAll({ where: { id: ids } });
        var permitidos = {};
        utilizadores.forEach(function (u) {
            if (podeVerModulo(u, modulo)) permitidos[u.id] = true;
        });

        var carga = JSON.stringify({
            title: dados.title || "Academia Kamatambu",
            body: dados.body || "",
            url: dados.url || "/dashboard/home",
            tag: dados.tag || ("kamatambu-" + modulo)
        });

        var enviadas = 0;
        for (var i = 0; i < subs.length; i++) {
            var sub = subs[i];
            if (!permitidos[sub.user_id]) continue;
            try {
                await webpush.sendNotification({
                    endpoint: sub.endpoint,
                    keys: { p256dh: sub.p256dh, auth: sub.auth }
                }, carga, { TTL: 24 * 60 * 60, urgency: "normal" });
                enviadas++;
            } catch (err) {
                var codigo = err && err.statusCode;
                if (codigo === 404 || codigo === 410 || codigo === 403) {
                    // Subscricao expirada ou criada com outras chaves VAPID: remove.
                    // O site volta a subscrever com a chave actual na proxima visita.
                    try { await sub.destroy(); } catch (_) {}
                    console.log("[PUSH] Subscricao removida:", codigo);
                } else {
                    console.error("[PUSH] Falha ao enviar:", codigo || (err && err.message));
                }
            }
        }
        return { enviadas: enviadas };
    } catch (e) {
        console.error("[PUSH] Erro ao notificar:", e && e.message ? e.message : e);
        return { enviadas: 0 };
    }
}

module.exports = {
    chavePublica: chavePublica,
    chaveEndpoint: chaveEndpoint,
    podeVerModulo: podeVerModulo,
    notificarModulo: notificarModulo
};
