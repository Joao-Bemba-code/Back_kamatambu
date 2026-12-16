var express = require("express");
var router_push = express.Router();
var { authenticate } = require("../protect/index.js");
var { PushSubscription } = require("../models/index.js");
var { chavePublica, chaveEndpoint } = require("../utils/push.js");

// Chave publica VAPID: o site precisa dela para pedir a subscricao.
router_push.get("/vapid-public-key", function (req, res) {
    var key = chavePublica();
    if (!key) {
        return res.status(503).json({
            success: false,
            message: "Notificacoes nao configuradas no servidor."
        });
    }
    return res.status(200).json({ success: true, publicKey: key });
});

// Guardar / actualizar a subscricao do aparelho do utilizador.
router_push.post("/subscribe", authenticate, async function (req, res) {
    try {
        var sub = req.body && req.body.subscription ? req.body.subscription : req.body;
        var endpoint = sub && sub.endpoint ? String(sub.endpoint) : "";
        var p256dh = sub && sub.keys && sub.keys.p256dh ? String(sub.keys.p256dh) : "";
        var auth = sub && sub.keys && sub.keys.auth ? String(sub.keys.auth) : "";

        if (!/^https:\/\//i.test(endpoint) || !p256dh || !auth) {
            return res.status(400).json({ success: false, message: "Subscrição inválida." });
        }

        var hash = chaveEndpoint(endpoint);
        var existente = await PushSubscription.findOne({ where: { endpoint_hash: hash } });

        if (existente) {
            existente.user_id = req.user.id;
            existente.endpoint = endpoint;
            existente.p256dh = p256dh;
            existente.auth = auth;
            await existente.save();
        } else {
            await PushSubscription.create({
                user_id: req.user.id,
                endpoint_hash: hash,
                endpoint: endpoint,
                p256dh: p256dh,
                auth: auth
            });
        }

        return res.status(201).json({ success: true, message: "Notificações activadas neste aparelho." });
    } catch (error) {
        console.error("Erro ao guardar subscrição de notificações:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Remover a subscricao do aparelho.
router_push.post("/unsubscribe", authenticate, async function (req, res) {
    try {
        var endpoint = req.body && req.body.endpoint ? String(req.body.endpoint) : "";
        if (!endpoint) {
            return res.status(400).json({ success: false, message: "Endpoint em falta." });
        }
        await PushSubscription.destroy({
            where: { endpoint_hash: chaveEndpoint(endpoint), user_id: req.user.id }
        });
        return res.status(200).json({ success: true, message: "Notificações desactivadas neste aparelho." });
    } catch (error) {
        console.error("Erro ao remover subscrição de notificações:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

module.exports = router_push;
