const express = require("express");
const router_comercial = express.Router();
const {
    ClienteComercial,
    PropostaComercial,
    OrcamentoComercial,
    EncomendaComercial,
    FaturacaoComercial,
    AcompanhamentoComercial
} = require("../models/index.js");

// Módulo Comercial — 6 submenus:
//  01 Cliente        02 Proposta      03 Orçamento
//  04 Encomenda      05 Faturação     06 Acompanhamento

const ANO = () => new Date().getFullYear();

function pad4(n) {
    return String(n).padStart(4, "0");
}

// Gera o número sequencial do registo (ex.: CLI-2026-0014).
async function proximoNumero(Model, campo, prefixo) {
    const ano = ANO();
    const total = await Model.count();
    let n = total + 1;
    for (let i = 0; i < 500; i++) {
        const ref = prefixo === "FT"
            ? `FT ${ano}/${pad4(n)}`
            : `${prefixo}-${ano}-${pad4(n)}`;
        const existe = await Model.findOne({ where: { [campo]: ref } });
        if (!existe) return ref;
        n++;
    }
    return `${prefixo}-${ano}-${Date.now()}`;
}

function limparArray(valor) {
    if (!Array.isArray(valor)) return [];
    return valor.filter((item) => item && typeof item === "object");
}

function valorNumero(v) {
    if (v === undefined || v === null || v === "") return 0;
    const n = parseFloat(String(v).replace(",", "."));
    return isNaN(n) ? 0 : n;
}

function valorTexto(v) {
    if (v === undefined || v === null) return null;
    const t = String(v).trim();
    return t === "" ? null : t;
}

const RECURSOS = {
    clientes: {
        model: ClienteComercial,
        prefixo: "CLI",
        campoNumero: "Codigo",
        obrigatorio: "Razo_Social",
        texto: ["Codigo", "Data_Abertura", "Gestor_Conta", "Estado", "Razo_Social", "NIF", "Natureza_Juridica", "Codigo_SIGFE", "Endereco", "Telefone", "Email", "Prazo_Liquidacao", "Modalidade_Preferencial", "Unidades_Habilitadas", "Ultima_Interacao"],
        numero: ["Plafond_Credito", "Volume_Acumulado", "Saldo_Aberto", "Faturas_Vencidas"],
        json: ["Pontos_Focais", "Documentos"]
    },
    propostas: {
        model: PropostaComercial,
        prefixo: "PROP",
        campoNumero: "Numero",
        obrigatorio: "Cliente",
        texto: ["Numero", "Data", "Estado", "Cliente", "Cliente_Codigo", "NIF", "Interlocutor", "Objeto", "Orcamento_Vinculado", "Condicoes", "Elaborado_Por", "Validado_Por", "Aprovado_Por", "Unidade_Executora"],
        numero: ["Validade_Dias", "Valor_Unitario", "Valor_Global"],
        json: ["Fases"]
    },
    orcamentos: {
        model: OrcamentoComercial,
        prefixo: "ORC",
        campoNumero: "Numero",
        obrigatorio: "Cliente",
        texto: ["Numero", "Proposta_Ref", "Data", "Estado", "Cliente", "Cliente_Codigo", "NIF", "Moeda", "Unidade_Custo", "Validade", "Comercial", "Margem_Projetada", "Alerta", "Observacoes", "Elaborado_Por", "Conferido_Por", "Autorizado_Por"],
        numero: ["Custo_Estimado", "Desconto_Percentual", "IVA_Percentual", "Subtotal", "IVA", "Total"],
        json: ["Itens"]
    },
    encomendas: {
        model: EncomendaComercial,
        prefixo: "ENC",
        campoNumero: "Numero",
        obrigatorio: "Cliente",
        texto: ["Numero", "Orcamento_Ref", "Data_Adjudicacao", "Estado", "Cliente", "Cliente_Codigo", "Nota_Cabimentacao", "Data_Doc_Publico", "Requisicao_Contrato", "Data_Limite_Entrega", "Registado_Por", "Recebido_Por", "Aprovado_Por"],
        numero: ["Sinal_Valor"],
        json: ["Itens", "Entregas"]
    },
    faturacoes: {
        model: FaturacaoComercial,
        prefixo: "FT",
        campoNumero: "Numero",
        obrigatorio: "Entidade",
        texto: ["Numero", "Encomenda_Ref", "Guia", "Estado", "Entidade", "Cliente_Codigo", "NIF", "Data_Emissao", "Data_Protocolo", "Referencia_Cabimentacao", "Previsao_Pagamento", "Certificacao_AGT", "Recibo_Ref", "Recem_Nome", "Recem_BI", "Emitido_Por", "Conferido_Por", "Visto_Por"],
        numero: ["Total", "Sinal_Pago", "Saldo"],
        json: ["Itens"]
    },
    acompanhamentos: {
        model: AcompanhamentoComercial,
        prefixo: "ACP",
        campoNumero: "Dossier",
        obrigatorio: "Cliente",
        texto: ["Dossier", "Fatura_Ref", "Encomenda_Ref", "Cliente", "Cliente_Codigo", "Estado", "Data_Protocolo", "Estado_Credito", "Oportunidade_CrossSell", "Gestor_Conta", "Controlo_Cobranca", "Supervisao"],
        numero: ["Ciclo_Dias", "Satisfacao", "Dias_Decorridos"],
        json: ["Diligencias"]
    }
};

function lerCampos(config, body, existente = null) {
    const dados = {};

    for (const campo of config.texto) {
        if (body[campo] !== undefined) dados[campo] = valorTexto(body[campo]);
    }
    for (const campo of config.numero) {
        if (body[campo] !== undefined) dados[campo] = valorNumero(body[campo]);
    }
    for (const campo of config.json) {
        if (body[campo] !== undefined) dados[campo] = limparArray(body[campo]);
    }

    // Mantém os valores antigos nos campos que não vieram no pedido.
    if (existente) {
        for (const campo of [...config.texto, ...config.numero, ...config.json]) {
            if (dados[campo] === undefined) dados[campo] = existente[campo];
        }
    }
    return dados;
}

// Cria as rotas REST de um submenu: GET /, GET /:id, POST /, PUT /:id, DELETE /:id
function registarRecurso(rota, config) {
    const { model, prefixo, campoNumero, obrigatorio } = config;

    router_comercial.get(`/${rota}`, async (req, res) => {
        try {
            const lista = await model.findAll({ order: [["createdAt", "DESC"]] });
            return res.status(200).json({ success: true, count: lista.length, data: lista });
        } catch (error) {
            console.error(`Erro ao listar ${rota}:`, error);
            return res.status(500).json({ success: false, message: "Erro interno do servidor" });
        }
    });

    router_comercial.get(`/${rota}/:id`, async (req, res) => {
        try {
            const item = await model.findByPk(req.params.id);
            if (!item) return res.status(404).json({ success: false, message: "Registo não encontrado" });
            return res.status(200).json({ success: true, data: item });
        } catch (error) {
            console.error(`Erro ao buscar ${rota}:`, error);
            return res.status(500).json({ success: false, message: "Erro interno do servidor" });
        }
    });

    router_comercial.post(`/${rota}`, async (req, res) => {
        try {
            const dados = lerCampos(config, req.body);

            if (!dados[obrigatorio]) {
                return res.status(400).json({ success: false, message: "Preencha o campo obrigatório" });
            }
            if (!dados[campoNumero]) {
                dados[campoNumero] = await proximoNumero(model, campoNumero, prefixo);
            }

            const novo = await model.create(dados);
            return res.status(201).json({ success: true, message: "Registo criado com sucesso", data: novo });
        } catch (error) {
            console.error(`Erro ao criar ${rota}:`, error);
            return res.status(500).json({ success: false, message: "Erro interno do servidor" });
        }
    });

    router_comercial.put(`/${rota}/:id`, async (req, res) => {
        try {
            const item = await model.findByPk(req.params.id);
            if (!item) return res.status(404).json({ success: false, message: "Registo não encontrado" });

            const dados = lerCampos(config, req.body, item.get({ plain: true }));
            if (!dados[obrigatorio]) {
                return res.status(400).json({ success: false, message: "Preencha o campo obrigatório" });
            }

            await item.update(dados);
            return res.status(200).json({ success: true, message: "Registo atualizado com sucesso", data: item });
        } catch (error) {
            console.error(`Erro ao atualizar ${rota}:`, error);
            return res.status(500).json({ success: false, message: "Erro interno do servidor" });
        }
    });

    router_comercial.delete(`/${rota}/:id`, async (req, res) => {
        try {
            const item = await model.findByPk(req.params.id);
            if (!item) return res.status(404).json({ success: false, message: "Registo não encontrado" });

            await item.destroy();
            return res.status(200).json({ success: true, message: "Registo eliminado com sucesso" });
        } catch (error) {
            console.error(`Erro ao eliminar ${rota}:`, error);
            return res.status(500).json({ success: false, message: "Erro interno do servidor" });
        }
    });
}

for (const [rota, config] of Object.entries(RECURSOS)) {
    registarRecurso(rota, config);
}

// Resumo do módulo para os cartões de entrada.
router_comercial.get("/", async (req, res) => {
    try {
        const [clientes, propostas, orcamentos, encomendas, faturacoes, acompanhamentos] = await Promise.all([
            ClienteComercial.count(),
            PropostaComercial.count(),
            OrcamentoComercial.count(),
            EncomendaComercial.count(),
            FaturacaoComercial.count(),
            AcompanhamentoComercial.count()
        ]);
        return res.status(200).json({
            success: true,
            data: { clientes, propostas, orcamentos, encomendas, faturacoes, acompanhamentos }
        });
    } catch (error) {
        console.error("Erro ao contar comercial:", error);
        return res.status(500).json({ success: false, message: "Erro interno do servidor" });
    }
});

module.exports = router_comercial;
