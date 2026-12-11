const express = require("express");
const router_programas = express.Router();
const { Programa } = require("../models/index.js");
const { requireFormadorOrAdmin } = require("../protect/index.js");

// Quem aprova ou rejeita um programa.
function podeDecidir(user) {
    return !!user && (user.eAdmin || user.tipo === 'pedagogico');
}

// Limpa a lista de módulos que vem do formulário.
function limparModulos(modulos) {
    if (!Array.isArray(modulos)) return [];
    return modulos
        .filter((m) => m && (m.Nome || m.Datas || m.Objetivo_Especifico || m.Competencias))
        .map((m, i) => ({
            Ordem: i + 1,
            Nome: (m.Nome || "").toString().trim(),
            Datas: (m.Datas || "").toString().trim(),
            Duracao: (m.Duracao || "").toString().trim(),
            Objetivo_Especifico: (m.Objetivo_Especifico || "").toString().trim(),
            Competencias: (m.Competencias || "").toString().trim()
        }));
}

function lerCampos(body) {
    return {
        Codigo: body.Codigo || null,
        Fase: body.Fase || null,
        Unidade: body.Unidade || null,
        Emissao: body.Emissao || null,
        Nome: (body.Nome || "").toString().trim(),
        Objetivo_Geral: body.Objetivo_Geral || null,
        Categoria: body.Categoria || null,
        Carga_Horaria: body.Carga_Horaria || null,
        Vagas: body.Vagas || null,
        Periodo: body.Periodo || null,
        Horario: body.Horario || null,
        Local: body.Local || null,
        Nota_Minima: body.Nota_Minima || null,
        Equipa: body.Equipa || null,
        Modulos: limparModulos(body.Modulos)
    };
}

// Lista todos os programas. Os pedidos de aprovação aparecem primeiro.
router_programas.get("/", async (req, res) => {
    try {
        const programas = await Programa.findAll({ order: [["createdAt", "DESC"]] });
        const ordem = { pendente: 0, rejeitado: 1, aprovado: 2 };
        const data = programas.slice().sort((a, b) => {
            const d = (ordem[a.Estado] ?? 3) - (ordem[b.Estado] ?? 3);
            return d !== 0 ? d : new Date(b.createdAt) - new Date(a.createdAt);
        });
        return res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        console.error("Erro ao listar programas:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

router_programas.get("/:id", async (req, res) => {
    try {
        const programa = await Programa.findByPk(req.params.id);
        if (!programa) {
            return res.status(404).json({ success: false, message: "Programa não encontrado" });
        }
        return res.status(200).json({ success: true, data: programa });
    } catch (error) {
        console.error("Erro ao buscar programa:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

router_programas.post("/", requireFormadorOrAdmin, async (req, res) => {
    try {
        const campos = lerCampos(req.body);

        if (!campos.Nome) {
            return res.status(400).json({ success: false, message: "O nome do programa é obrigatório" });
        }
        if (!campos.Objetivo_Geral) {
            return res.status(400).json({ success: false, message: "O objetivo geral do programa é obrigatório" });
        }

        // Um administrador cria já aprovado. Os outros ficam à espera.
        const aprovadoLogo = !!req.user.eAdmin;

        const programa = await Programa.create({
            ...campos,
            Estado: aprovadoLogo ? 'aprovado' : 'pendente',
            Decidido_Por: aprovadoLogo ? (req.user.nome || req.user.email) : null,
            Decidido_Em: aprovadoLogo ? new Date() : null,
            Motivo: null,
            Criado_Por: req.user.nome || req.user.email || null,
            Autor_Id: req.user.id || null
        });

        return res.status(201).json({ success: true, message: "Programa criado com sucesso", data: programa });
    } catch (error) {
        console.error("Erro ao criar programa:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

router_programas.put("/:id", requireFormadorOrAdmin, async (req, res) => {
    try {
        const programa = await Programa.findByPk(req.params.id);
        if (!programa) {
            return res.status(404).json({ success: false, message: "Programa não encontrado" });
        }

        if (!req.user.eAdmin && programa.Autor_Id && programa.Autor_Id !== req.user.id) {
            return res.status(403).json({ success: false, message: "Só o autor do programa pode editá-lo" });
        }

        const actual = programa.get({ plain: true });
        const campos = lerCampos({ ...actual, ...req.body });

        if (!campos.Nome) {
            return res.status(400).json({ success: false, message: "O nome do programa é obrigatório" });
        }
        if (!campos.Objetivo_Geral) {
            return res.status(400).json({ success: false, message: "O objetivo geral do programa é obrigatório" });
        }

        const updates = { ...campos };

        // Se um formador altera o programa, tem de ser aprovado outra vez.
        if (!req.user.eAdmin) {
            updates.Estado = 'pendente';
            updates.Decidido_Por = null;
            updates.Decidido_Em = null;
            updates.Motivo = null;
        }

        await programa.update(updates);

        return res.status(200).json({ success: true, message: "Programa atualizado com sucesso", data: programa });
    } catch (error) {
        console.error("Erro ao atualizar programa:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

// Aprovar ou rejeitar. Só admin e pedagógico.
router_programas.put("/:id/decidir", async (req, res, next) => {
    if (!podeDecidir(req.user)) {
        return res.status(403).json({ success: false, message: "Só o admin ou o pedagógico podem aprovar" });
    }
    next();
}, async (req, res) => {
    try {
        const { estado, motivo } = req.body;

        if (!['aprovado', 'rejeitado'].includes(estado)) {
            return res.status(400).json({ success: false, message: "Estado inválido. Usa aprovado ou rejeitado." });
        }
        if (estado === 'rejeitado' && !(motivo || "").trim()) {
            return res.status(400).json({ success: false, message: "Escreve o motivo da rejeição" });
        }

        const programa = await Programa.findByPk(req.params.id);
        if (!programa) {
            return res.status(404).json({ success: false, message: "Programa não encontrado" });
        }

        await programa.update({
            Estado: estado,
            Motivo: (motivo || "").trim() || null,
            Decidido_Por: req.user.nome || req.user.email || null,
            Decidido_Em: new Date()
        });

        return res.status(200).json({
            success: true,
            message: estado === 'aprovado' ? "Programa aprovado" : "Programa rejeitado",
            data: programa
        });
    } catch (error) {
        console.error("Erro ao decidir programa:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

router_programas.delete("/:id", requireFormadorOrAdmin, async (req, res) => {
    try {
        const programa = await Programa.findByPk(req.params.id);
        if (!programa) {
            return res.status(404).json({ success: false, message: "Programa não encontrado" });
        }

        // Só o autor ou um administrador podem eliminar.
        if (!req.user.eAdmin && programa.Autor_Id && programa.Autor_Id !== req.user.id) {
            return res.status(403).json({ success: false, message: "Só o autor do programa pode eliminá-lo" });
        }

        await programa.destroy();
        return res.status(200).json({ success: true, message: "Programa eliminado com sucesso" });
    } catch (error) {
        console.error("Erro ao eliminar programa:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

module.exports = router_programas;
