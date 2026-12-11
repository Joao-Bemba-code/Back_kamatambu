var express = require("express");
var router_inquerito = express.Router();
var { authenticate, requireAdmin } = require("../protect/index.js");
var { Inquerito } = require("../models/index.js");

// Submeter respostas do inquérito (público - estudantes universitários)
router_inquerito.post("/", async (req, res) => {
    try {
        var {
            instituicao_ensino,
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
            curso_universitario
        } = req.body;

        if (!instituicao_ensino || !fase_academica || !aeupa_ib ||
            !interesse_curso_longo || !horario_local) {
            return res.status(400).json({
                success: false,
                message: "Preencha os campos obrigatórios do inquérito."
            });
        }

        var emp = Array.isArray(oficinas_emp) ? oficinas_emp.slice(0, 2) : [];
        var tec = Array.isArray(oficinas_tec) ? oficinas_tec.slice(0, 2) : [];

        var novo = await Inquerito.create({
            instituicao_ensino: String(instituicao_ensino).trim(),
            fase_academica: fase_academica,
            aeupa_ib: aeupa_ib,
            oficinas_emp: emp.join(", "),
            oficinas_tec: tec.join(", "),
            interesse_curso_longo: interesse_curso_longo,
            area_preferida: area_preferida || null,
            curso_pretendido: curso_pretendido ? String(curso_pretendido).trim().slice(0, 150) : null,
            horario_local: horario_local,
            nome: nome ? String(nome).trim() : null,
            whatsapp: whatsapp ? String(whatsapp).trim() : null,
            curso_universitario: curso_universitario ? String(curso_universitario).trim() : null
        });

        return res.status(201).json({
            success: true,
            message: "Inquérito submetido com sucesso. Obrigado pela participação!",
            id: novo.id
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
router_inquerito.get("/", authenticate, async (req, res) => {
    try {
        var rows = await Inquerito.findAll({ order: [["createdAt", "DESC"]] });
        return res.status(200).json({ success: true, count: rows.length, data: rows });
    } catch (error) {
        console.error("Erro ao listar inquéritos:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Eliminar uma resposta de inquérito (protegido - só admin)
router_inquerito.delete("/:id", authenticate, requireAdmin, async (req, res) => {
    try {
        var inquerito = await Inquerito.findByPk(req.params.id);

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
