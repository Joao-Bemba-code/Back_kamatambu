var express = require("express");
var crypto = require("crypto");
var router_preinscricao = express.Router();
var { authenticate, requireAdmin, MODULOS, parsePermissoes } = require("../protect/index.js");
var { PreInscricao, Cursos, Programa } = require("../models/index.js");
var { notificarModulo } = require("../utils/push.js");
var { createRateLimiter } = require("../middleware/rateLimit.js");

var limitePreinscricao = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 15, message: "Demasiadas submissões. Tente novamente mais tarde." });

// Só o admin e o pedagógico podem ver as pré-inscrições.
function requireAdminOrPedagogico(req, res, next) {
    var custom = req.user ? parsePermissoes(req.user.permissoes) : null;
    var temModulo = custom !== null && custom.indexOf("preinscricoes") !== -1;
    var ehAdmin = req.user && (req.user.eAdmin || req.user.tipo === "admin");
    if (!req.user || !(ehAdmin || req.user.tipo === "pedagogico" || temModulo)) {
        return res.status(403).json({
            success: false,
            message: "Acesso restrito a administradores e ao pedagógico"
        });
    }
    return next();
}

// Lista pública de cursos para o formulário de pré-inscrição.
// Junta os cursos ativos e os planos de formação aprovados.
router_preinscricao.get("/cursos", async (req, res) => {
    try {
        var nomes = [];

        var cursos = await Cursos.findAll({
            attributes: ["Nome"],
            where: { Status: "Ativo" },
            order: [["Nome", "ASC"]]
        });
        cursos.forEach(function (c) {
            if (c.Nome) nomes.push(String(c.Nome).trim());
        });

        var programas = await Programa.findAll({
            attributes: ["Nome"],
            where: { Estado: "aprovado" },
            order: [["Nome", "ASC"]]
        });
        programas.forEach(function (p) {
            if (p.Nome) nomes.push(String(p.Nome).trim());
        });

        // Remove repetidos (sem distinguir maiúsculas).
        var vistos = {};
        var lista = [];
        nomes.forEach(function (n) {
            var chave = n.toLowerCase();
            if (!vistos[chave]) {
                vistos[chave] = true;
                lista.push(n);
            }
        });
        lista.sort(function (a, b) { return a.localeCompare(b); });

        return res.status(200).json({ success: true, data: lista });
    } catch (error) {
        console.error("Erro ao listar cursos para pré-inscrição:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Submeter uma pré-inscrição (público).
router_preinscricao.post("/", limitePreinscricao, async (req, res) => {
    try {
        var nome = req.body && req.body.nome ? String(req.body.nome).trim().slice(0, 150) : "";
        var whatsapp = req.body && req.body.whatsapp ? String(req.body.whatsapp).trim().slice(0, 30) : "";
        var email = req.body && req.body.email ? String(req.body.email).trim().slice(0, 150) : null;
        // Pode vir mais do que um curso, separados por virgula.
        var curso = req.body && req.body.curso_pretendido ? String(req.body.curso_pretendido).trim().replace(/\s+/g, " ").slice(0, 500) : "";
        var observacao = req.body && req.body.observacao ? String(req.body.observacao).trim().slice(0, 1000) : null;
        var genero = req.body && req.body.genero ? String(req.body.genero).trim().slice(0, 20) : "";
        var bi = req.body && req.body.bi ? String(req.body.bi).trim().slice(0, 30) : "";
        var dataNascimento = req.body && req.body.data_nascimento ? String(req.body.data_nascimento).trim().slice(0, 10) : "";

        if (!nome || !whatsapp || !curso) {
            return res.status(400).json({
                success: false,
                message: "Preencha o nome, o WhatsApp e o curso pretendido."
            });
        }

        if (!genero || ["Masculino", "Feminino"].indexOf(genero) === -1) {
            return res.status(400).json({
                success: false,
                message: "Indique o género (Masculino ou Feminino)."
            });
        }

        if (!bi) {
            return res.status(400).json({
                success: false,
                message: "Indique o número do BI (NIF)."
            });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dataNascimento)) {
            return res.status(400).json({
                success: false,
                message: "Indique uma data de nascimento válida."
            });
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: "O email indicado não é válido."
            });
        }

        var nova = await PreInscricao.create({
            uuid: crypto.randomUUID(),
            nome: nome,
            whatsapp: whatsapp,
            email: email || null,
            genero: genero,
            bi: bi,
            data_nascimento: dataNascimento,
            curso_pretendido: curso,
            observacao: observacao || null
        });

        // Avisar os aparelhos dos utilizadores com acesso às pré-inscrições.
        notificarModulo("preinscricoes", {
            title: "Nova pré-inscrição",
            body: (nova.nome + " — " + nova.curso_pretendido).slice(0, 180),
            url: "/dashboard/home?tab=preinscricoes",
            tag: "preinscricao-" + nova.id
        });

        return res.status(201).json({
            success: true,
            message: "Pré-inscrição submetida com sucesso. Entraremos em contacto.",
            id: nova.id,
            uuid: nova.uuid
        });
    } catch (error) {
        console.error("Erro ao submeter pré-inscrição:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Listar pré-inscrições (protegido - admin e pedagógico).
router_preinscricao.get("/", authenticate, requireAdminOrPedagogico, async (req, res) => {
    try {
        var rows = await PreInscricao.findAll({ order: [["createdAt", "DESC"]] });
        return res.status(200).json({ success: true, count: rows.length, data: rows });
    } catch (error) {
        console.error("Erro ao listar pré-inscrições:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Actualizar o estado de uma pré-inscrição (protegido - admin e pedagógico).
router_preinscricao.patch("/:id", authenticate, requireAdminOrPedagogico, async (req, res) => {
    try {
        var estados = ["novo", "contactado", "inscrito", "cancelado"];
        var estado = req.body && req.body.estado ? String(req.body.estado) : "";
        if (estados.indexOf(estado) === -1) {
            return res.status(400).json({ success: false, message: "Estado inválido" });
        }
        var row = await PreInscricao.findByPk(Number(req.params.id));
        if (!row) {
            return res.status(404).json({ success: false, message: "Pré-inscrição não encontrada" });
        }
        row.estado = estado;
        await row.save();
        return res.status(200).json({ success: true, message: "Estado actualizado", data: row });
    } catch (error) {
        console.error("Erro ao actualizar pré-inscrição:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Eliminar uma pré-inscrição (protegido - só admin).
router_preinscricao.delete("/:id", authenticate, async (req, res, next) => {
    // Admin ou utilizador com o modulo preinscricoes.
    var custom = req.user ? parsePermissoes(req.user.permissoes) : null;
    if (!(req.user.eAdmin || (custom !== null && custom.indexOf("preinscricoes") !== -1))) {
        return res.status(403).json({ success: false, message: "Sem permissão para eliminar pré-inscrições" });
    }
    return next();
}, async (req, res) => {
    try {
        var row = await PreInscricao.findByPk(Number(req.params.id));
        if (!row) {
            return res.status(404).json({ success: false, message: "Pré-inscrição não encontrada" });
        }
        await row.destroy();
        return res.status(200).json({ success: true, message: "Pré-inscrição eliminada com sucesso" });
    } catch (error) {
        console.error("Erro ao eliminar pré-inscrição:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

module.exports = router_preinscricao;
