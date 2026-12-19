var express = require("express");
var crypto = require("crypto");
var router_inquerito = express.Router();
var { authenticate, requireAdmin, requireModulo } = require("../protect/index.js");
var { Sequelize } = require("../config/index.js");
var { Inquerito, InqueritoLink, InqueritoAcesso } = require("../models/index.js");
var { notificarModulo } = require("../utils/push.js");
var { createRateLimiter } = require("../middleware/rateLimit.js");

// Limites para endpoints públicos (evita spam/bots).
var limiteSubmissao = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: "Demasiadas submissões. Tente novamente mais tarde."
});
var limiteAcesso = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    max: 120,
    message: "Demasiados pedidos. Tente novamente mais tarde."
});

// Submeter respostas do inquérito (público - estudantes universitários)
router_inquerito.post("/", limiteSubmissao, async (req, res) => {
    try {
        var {
            instituicao_ensino,
            nivel_academico,
            fase_academica,
            aeupa_ib,
            oficinas_emp,
            oficinas_tec,
            interesse_curso_longo,
            area_preferida,
            curso_pretendido,
            horario_local,
            nome,
            whatsapp,
            curso_universitario,
            link_uuid
        } = req.body;

        if (!instituicao_ensino || !nivel_academico || !fase_academica || !aeupa_ib ||
            !interesse_curso_longo || !horario_local || !nome || !String(nome).trim()) {
            return res.status(400).json({
                success: false,
                message: "Preencha os campos obrigatórios do inquérito."
            });
        }

        var NIVEIS = ["superior", "medio"];
        var FASES_SUPERIOR = ["1_2_ano", "3_4_ano", "finalista", "recem_licenciado"];
        var FASES_MEDIO = ["10_classe", "11_classe", "12_classe", "13_classe"];

        if (NIVEIS.indexOf(nivel_academico) === -1) {
            return res.status(400).json({
                success: false,
                message: "Nível académico inválido."
            });
        }

        var fasesValidas = nivel_academico === "medio" ? FASES_MEDIO : FASES_SUPERIOR;
        if (fasesValidas.indexOf(fase_academica) === -1) {
            return res.status(400).json({
                success: false,
                message: "Fase académica inválida para o nível escolhido."
            });
        }

        var emp = Array.isArray(oficinas_emp) ? oficinas_emp.slice(0, 2) : [];
        var tec = Array.isArray(oficinas_tec) ? oficinas_tec.slice(0, 2) : [];

        // O inquérito só aceita respostas por um link de partilha válido.
        // Sem link, a rota direta fica bloqueada.
        var linkValido = null;
        if (link_uuid) {
            var link = await InqueritoLink.findByPk(String(link_uuid));
            if (link) linkValido = link.uuid;
        }

        if (!linkValido) {
            return res.status(403).json({
                success: false,
                message: "Link de inquérito inválido ou expirado. Peça um link novo à Academia Kamatambu."
            });
        }

        var novo = await Inquerito.create({
            uuid: crypto.randomUUID(),
            link_uuid: linkValido,
            instituicao_ensino: String(instituicao_ensino).trim(),
            nivel_academico: nivel_academico,
            fase_academica: fase_academica,
            aeupa_ib: aeupa_ib,
            oficinas_emp: emp.join(", "),
            oficinas_tec: tec.join(", "),
            interesse_curso_longo: interesse_curso_longo,
            area_preferida: area_preferida || null,
            curso_pretendido: curso_pretendido ? String(curso_pretendido).trim().replace(/\s+/g, " ").slice(0, 500) : null,
            horario_local: horario_local,
            nome: String(nome).trim().slice(0, 150),
            whatsapp: whatsapp ? String(whatsapp).trim() : null,
            curso_universitario: curso_universitario ? String(curso_universitario).trim() : null
        });

        // Avisar os aparelhos dos utilizadores com acesso aos inquéritos.
        notificarModulo("inqueritos", {
            title: "Novo inquérito respondido",
            body: novo.nome ? `${novo.nome} respondeu ao inquérito.` : "Uma nova resposta ao inquérito chegou.",
            url: "/dashboard/home?tab=inqueritos",
            tag: "inquerito-" + novo.id
        });

        return res.status(201).json({
            success: true,
            message: "Inquérito submetido com sucesso. Obrigado pela participação!",
            id: novo.id,
            uuid: novo.uuid
        });
    } catch (error) {
        console.error("Erro ao submeter inquérito:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

// Listar respostas (protegido - admin/tesouraria)
router_inquerito.get("/", authenticate, requireModulo("inqueritos"), async (req, res) => {
    try {
        var rows = await Inquerito.findAll({ order: [["createdAt", "DESC"]] });
        return res.status(200).json({ success: true, count: rows.length, data: rows });
    } catch (error) {
        console.error("Erro ao listar inquéritos:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Listar links de partilha com o total de respostas de cada um (protegido)
router_inquerito.get("/links", authenticate, requireModulo("inqueritos"), async (req, res) => {
    try {
        var links = await InqueritoLink.findAll({ order: [["createdAt", "DESC"]] });

        var contagens = await Inquerito.findAll({
            attributes: ["link_uuid", [Sequelize.fn("COUNT", Sequelize.col("id")), "total"]],
            where: { link_uuid: { [Sequelize.Op.ne]: null } },
            group: ["link_uuid"],
            raw: true
        });

        var mapa = {};
        contagens.forEach(function (c) {
            mapa[c.link_uuid] = Number(c.total) || 0;
        });

        // Pessoas que abriram cada link (um registo por aparelho).
        var acessos = await InqueritoAcesso.findAll({
            attributes: ["link_uuid", [Sequelize.fn("COUNT", Sequelize.col("id")), "total"]],
            group: ["link_uuid"],
            raw: true
        });

        var mapaAcessos = {};
        acessos.forEach(function (a) {
            mapaAcessos[a.link_uuid] = Number(a.total) || 0;
        });

        var data = links.map(function (l) {
            return {
                uuid: l.uuid,
                nome: l.nome,
                createdAt: l.createdAt,
                total: mapa[l.uuid] || 0,
                acessos: mapaAcessos[l.uuid] || 0
            };
        });

        return res.status(200).json({ success: true, count: data.length, data: data });
    } catch (error) {
        console.error("Erro ao listar links do inquérito:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Criar um link de partilha com UUID próprio (protegido - só admin)
router_inquerito.post("/links", authenticate, requireModulo("inqueritos"), async (req, res) => {
    try {
        var nome = req.body && req.body.nome ? String(req.body.nome).trim().slice(0, 120) : null;

        var link = await InqueritoLink.create({
            uuid: crypto.randomUUID(),
            nome: nome || "Link de partilha"
        });

        return res.status(201).json({
            success: true,
            message: "Link criado com sucesso",
            data: { uuid: link.uuid, nome: link.nome, createdAt: link.createdAt, total: 0, acessos: 0 }
        });
    } catch (error) {
        console.error("Erro ao criar link do inquérito:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Link público da página inicial (público).
// O site usa este link quando o estudante clica em "Responder Inquérito"
// sem um link de partilha na URL. O link é criado uma vez e reutilizado.
router_inquerito.get("/link-publico", async (req, res) => {
    try {
        var NOME_LINK_PUBLICO = "Página inicial (site)";
        var link = await InqueritoLink.findOne({ where: { nome: NOME_LINK_PUBLICO } });

        if (!link) {
            link = await InqueritoLink.create({
                uuid: crypto.randomUUID(),
                nome: NOME_LINK_PUBLICO
            });
        }

        return res.status(200).json({
            success: true,
            data: { uuid: link.uuid, nome: link.nome }
        });
    } catch (error) {
        console.error("Erro ao obter link público do inquérito:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Registar que uma pessoa abriu um link de partilha (público).
// Um registo por aparelho e por link: abrir duas vezes não conta duas pessoas.
router_inquerito.post("/acesso", limiteAcesso, async (req, res) => {
    try {
        var linkUuid = req.body && req.body.link_uuid ? String(req.body.link_uuid).trim() : "";
        var dispositivo = req.body && req.body.dispositivo ? String(req.body.dispositivo).trim().slice(0, 64) : "";

        if (!linkUuid || !dispositivo) {
            return res.status(400).json({ success: false, message: "Dados de acesso inválidos." });
        }

        var link = await InqueritoLink.findByPk(linkUuid);
        if (!link) {
            return res.status(404).json({ success: false, message: "Link inválido ou expirado." });
        }

        await InqueritoAcesso.findOrCreate({
            where: { link_uuid: link.uuid, dispositivo: dispositivo }
        });

        return res.status(200).json({ success: true });
    } catch (error) {
        console.error("Erro ao registar acesso ao inquérito:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Verificar se um link de partilha existe (público).
// A página do inquérito usa isto para recusar acessos diretos sem link.
router_inquerito.get("/validar/:uuid", async (req, res) => {
    try {
        var link = await InqueritoLink.findByPk(String(req.params.uuid));

        if (!link) {
            return res.status(404).json({
                success: false,
                message: "Link inválido ou expirado."
            });
        }

        return res.status(200).json({
            success: true,
            data: { uuid: link.uuid, nome: link.nome }
        });
    } catch (error) {
        console.error("Erro ao validar link do inquérito:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Eliminar uma resposta de inquérito pelo id ou pelo uuid (protegido - só admin)
router_inquerito.delete("/:id", authenticate, requireModulo("inqueritos"), async (req, res) => {
    try {
        var chave = req.params.id;
        var inquerito = /^\d+$/.test(chave)
            ? await Inquerito.findByPk(Number(chave))
            : await Inquerito.findOne({ where: { uuid: chave } });

        if (!inquerito) {
            return res.status(404).json({
                success: false,
                message: "Inquérito não encontrado"
            });
        }

        await inquerito.destroy();

        return res.status(200).json({
            success: true,
            message: "Inquérito eliminado com sucesso"
        });
    } catch (error) {
        console.error("Erro ao eliminar inquérito:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

module.exports = router_inquerito;
