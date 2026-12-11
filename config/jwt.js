// Segredo usado para assinar os tokens JWT.
// Em produção o SECRET é OBRIGATÓRIO. O fallback só existe para desenvolvimento.
var JWT_SECRET = process.env.SECRET;

if (!JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
        throw new Error(
            '[SEGURANÇA] A variável de ambiente SECRET não está definida. ' +
            'O servidor não pode arrancar em produção sem um segredo JWT.'
        );
    }

    console.warn(
        '[SEGURANÇA] SECRET não definido. A usar um segredo de desenvolvimento. ' +
        'Define SECRET no .env antes de publicar.'
    );

    JWT_SECRET = 'dev_only_insecure_secret_change_me';
}

module.exports = { JWT_SECRET: JWT_SECRET };
