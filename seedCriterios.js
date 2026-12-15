const API_URL = 'https://back-kamatambu-1.onrender.com/api/criterios-avaliacao'

const criterios = [
  {
    nome: 'Conhecimentos Tecnicos',
    indicador: 'Demonstra dominio dos conteudos teoricos do modulo.',
    peso: 20.00,
    instrumento: 'Teste, questionario ou prova escrita'
  },
  {
    nome: 'Execucao Pratica',
    indicador: 'Executa corretamente as tarefas praticas, aplicando os conhecimentos adquiridos.',
    peso: 40.00,
    instrumento: 'Exercicios praticos, prova pratica ou projeto'
  },
  {
    nome: 'Qualidade do Trabalho',
    indicador: 'Realiza o trabalho com precisao, organizacao e atencao aos detalhes.',
    peso: 15.00,
    instrumento: 'Observacao direta e checklist'
  },
  {
    nome: 'Cumprimento de Normas',
    indicador: 'Respeita as normas de seguranca, higiene e procedimentos tecnicos.',
    peso: 10.00,
    instrumento: 'Observacao direta'
  },
  {
    nome: 'Comportamento Profissional',
    indicador: 'Demonstra responsabilidade, pontualidade, assiduidade e etica profissional.',
    peso: 10.00,
    instrumento: 'Registo de observacao'
  },
  {
    nome: 'Comunicacao e Trabalho em Equipa',
    indicador: 'Comunica de forma clara e coopera eficazmente com colegas e formador.',
    peso: 5.00,
    instrumento: 'Observacao direta'
  }
]

async function seed() {
  console.log('A inserir criterios de avaliacao...\n')

  for (const criterio of criterios) {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(criterio)
      })
      const data = await res.json()

      if (data.success) {
        console.log(`OK: ${criterio.nome} (${criterio.peso}%)`)
      } else {
        console.log(`ERRO: ${criterio.nome} - ${data.message}`)
      }
    } catch (err) {
      console.log(`FALHA: ${criterio.nome} - ${err.message}`)
    }
  }

  console.log('\nA verificar criterios inseridos...')

  try {
    const res = await fetch(API_URL)
    const data = await res.json()
    if (data.success) {
      console.log(`Total na BD: ${data.count} criterios`)
      data.data.forEach(c => {
        console.log(`  ${c.id}. ${c.nome} - ${c.peso}% - ${c.instrumento}`)
      })
    }
  } catch (err) {
    console.log(`Erro ao verificar: ${err.message}`)
  }
}

seed()
