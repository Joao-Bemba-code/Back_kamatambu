const express = require("express");
const router_avaliacoes = express.Router();
const { Avaliacoes } = require("../models/index.js");
const { createRateLimiter } = require("../middleware/rateLimit.js");

const limiteAvaliacao = createRateLimiter({ windowMs: 30 * 60 * 1000, max: 30, message: "Demasiadas submissões. Tente novamente mais tarde." });

// Submeter avaliação de satisfação (público - site institucional)
router_avaliacoes.post("/", limiteAvaliacao, async (req, res) => {
    try {
        const nota = Number(req.body && req.body.nota);

        if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
            return res.status(400).json({
                success: false,
                message: "A avaliação deve ser um número inteiro entre 1 e 5."
            });
        }

        let comentario = null;
        if (req.body.comentario) {
            comentario = String(req.body.comentario).trim().slice(0, 500) || null;
        }

        await Avaliacoes.create({ nota, comentario });

        return res.status(201).json({
            success: true,
            message: "Avaliação registada com sucesso. Obrigado!"
        });
    } catch (error) {
        console.error("Erro ao registar avaliação:", error);
        return res.status(500).json({
            success: false,
            message: "Erro interno do servidor"
        });
    }
});

module.exports = router_avaliacoes;
