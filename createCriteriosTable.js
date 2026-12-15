const mysql = require('mysql2/promise')

async function createTable() {
  const conn = await mysql.createConnection({
    host: 'serverless-us-central1.sysp0000.db2.skysql.com',
    port: 4054,
    user: 'dbpgf15926154',
    password: '6]9d*7ReZZjh2vGScR0SN',
    database: 'sgfp',
    ssl: { rejectUnauthorized: false }
  })

  const [dbs] = await conn.execute('SHOW DATABASES')
  console.log('Bases de dados disponiveis:')
  dbs.forEach(d => console.log(`  - ${d.Database}`))

  console.log('Ligado à BD. A criar tabela CriteriosAvaliacao...\n')

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS CriteriosAvaliacaos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL,
      indicador TEXT NOT NULL,
      peso DECIMAL(5,2) NOT NULL DEFAULT 0,
      instrumento VARCHAR(200) NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `)
  console.log('Tabela CriteriosAvaliacaos criada com sucesso!')

  const [exists] = await conn.execute('SELECT COUNT(*) as total FROM CriteriosAvaliacaos')
  if (exists[0].total > 0) {
    console.log(`Tabela ja tem ${exists[0].total} registos. A ignorar seed.`)
    await conn.end()
    return
  }

  console.log('\nA inserir criterios padrao...\n')

  const criterios = [
    ['Conhecimentos Tecnicos', 'Demonstra dominio dos conteudos teoricos do modulo.', 20.00, 'Teste, questionario ou prova escrita'],
    ['Execucao Pratica', 'Executa corretamente as tarefas praticas, aplicando os conhecimentos adquiridos.', 40.00, 'Exercicios praticos, prova pratica ou projeto'],
    ['Qualidade do Trabalho', 'Realiza o trabalho com precisao, organizacao e atencao aos detalhes.', 15.00, 'Observacao direta e checklist'],
    ['Cumprimento de Normas', 'Respeita as normas de seguranca, higiene e procedimentos tecnicos.', 10.00, 'Observacao direta'],
    ['Comportamento Profissional', 'Demonstra responsabilidade, pontualidade, assiduidade e etica profissional.', 10.00, 'Registo de observacao'],
    ['Comunicacao e Trabalho em Equipa', 'Comunica de forma clara e coopera eficazmente com colegas e formador.', 5.00, 'Observacao direta']
  ]

  for (const [nome, indicador, peso, instrumento] of criterios) {
    await conn.execute(
      'INSERT INTO CriteriosAvaliacaos (nome, indicador, peso, instrumento, createdAt, updatedAt) VALUES (?, ?, ?, ?, NOW(), NOW())',
      [nome, indicador, peso, instrumento]
    )
    console.log(`OK: ${nome} (${peso}%)`)
  }

  console.log('\nA verificar...')
  const [rows] = await conn.execute('SELECT id, nome, peso, instrumento FROM CriteriosAvaliacaos ORDER BY id')
  console.log(`Total: ${rows.length} criterios\n`)
  rows.forEach(r => console.log(`  ${r.id}. ${r.nome} - ${r.peso}% - ${r.instrumento}`))

  await conn.end()
  console.log('\nFeito!')
}

createTable().catch(err => {
  console.error('Erro:', err.message)
  process.exit(1)
})
