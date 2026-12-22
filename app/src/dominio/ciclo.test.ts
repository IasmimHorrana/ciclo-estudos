import { describe, expect, it } from 'vitest'
import {
  agendar, agruparPassosParaEstudo, alternarPasso, materiasParaEstudo, passoAutomatico, aplicarSnapshot, atribuirCores, calcularDistribuicao, configPadrao, construirSemana, corDe, diasDisponiveis, fmtH,
  cartoesDaMateria, gerarCicloEspacado, ordemDoCiclo, limparMarcacoes, moverPasso, moverPassos, normalizarConfig, passosDe, previaAgenda, previaPassos, PALETA, reagendarPendentes, resumoSemana, separarCoresRepetidas,
  rotuloDoPasso, semanaAlvo, snapshotConfig, validarGerar, todasMaterias, type MateriaCfg,
} from '@/dominio/ciclo'
import type { ConfigCiclo } from '@/dados/esquemas'

// 09/10/2026 é sexta-feira (semana de 05/10 a 11/10)
const SEXTA = '2026-10-09'
const AGORA = new Date(2026, 9, 9, 10, 0).getTime()
const cfg = (o: Partial<ConfigCiclo> = {}): ConfigCiclo => ({
  ...configPadrao(), horas: 6, duracao: 1, dias: [false, false, false, false, true, true, true], porDia: null,
  mats: [{ nome: 'RL', rep: 2, peso: 3 }, { nome: 'GO', rep: 1, peso: 3 }, { nome: 'LP', rep: 1, peso: 3 }, { nome: 'INF', rep: 2, peso: 3 }] as MateriaCfg[], ...o,
})

describe('formato e tamanho do ciclo', () => {
  it('fmtH', () => {
    expect(fmtH(0.25)).toBe('15min')
    expect(fmtH(1)).toBe('1h00')
    expect(fmtH(2.5)).toBe('2h30')
  })
  it('passos = horas ÷ duração, no mínimo 1', () => {
    expect(passosDe({ horas: 28, duracao: 1 })).toBe(28)
    expect(passosDe({ horas: 6, duracao: 1.5 })).toBe(4)
    expect(passosDe({ horas: 0.2, duracao: 1 })).toBe(1)
  })
  it('normalizar mantém as repetições dentro do limite e o peso entre 1 e 5', () => {
    const c = normalizarConfig(cfg({ horas: 3, mats: [{ nome: 'A', rep: 9, peso: 9 }, { nome: 'B', rep: -2, peso: 0 }] }))
    expect(c.passos).toBe(3)
    expect(c.mats).toEqual([{ nome: 'A', rep: 3, peso: 5 }, { nome: 'B', rep: 0, peso: 3 }])
  })
  it('lista de matérias: padrão + próprias − tiradas', () => {
    const l = todasMaterias({ custom: ['Inglês'], ocultas: ['Estatística'] })
    expect(l).toContain('Inglês')
    expect(l).not.toContain('Estatística')
    expect(l).toHaveLength(10)
  })
})

describe('distribuição e geração', () => {
  it('distribuição soma exatamente o total e dá ao menos 1 a cada matéria', () => {
    const d = calcularDistribuicao([{ nome: 'A', peso: 5 }, { nome: 'B', peso: 1 }, { nome: 'C', peso: 1 }], 7, 10)
    expect(d.reduce((s, x) => s + x.horas, 0)).toBe(10)
    expect(d.every((x) => x.horas >= 1)).toBe(true)
    expect(d.find((x) => x.nome === 'A')!.horas).toBeGreaterThan(d.find((x) => x.nome === 'B')!.horas)
  })

  it('ciclo espaçado respeita as repetições e evita a mesma matéria em sequência', () => {
    const lista = gerarCicloEspacado([{ nome: 'A', peso: 3 }, { nome: 'B', peso: 2 }, { nome: 'C', peso: 1 }], 6)
    expect(lista).toHaveLength(6)
    expect(lista.filter((x) => x === 'A')).toHaveLength(3)
    expect(lista.filter((x) => x === 'B')).toHaveLength(2)
    for (let i = 1; i < lista.length; i++) expect(lista[i]).not.toBe(lista[i - 1])
  })

  it('prévia: livre usa as repetições; ponderado divide por peso', () => {
    expect(previaPassos(cfg())).toEqual({ RL: 2, GO: 1, LP: 1, INF: 2 })
    const p = previaPassos(cfg({ modo: 'Recomendado', mats: [{ nome: 'A', rep: 0, peso: 4 }, { nome: 'B', rep: 0, peso: 2 }] }))
    expect(p.A! + p.B!).toBe(6)
  })
})

describe('validação ao gerar', () => {
  it('ok quando a soma das repetições é igual ao total de passos', () => {
    expect(validarGerar(cfg())).toEqual({ ok: true })
  })
  it('mensagens claras quando não dá', () => {
    expect(validarGerar(cfg({ mats: [] }))).toMatchObject({ ok: false, erro: expect.stringContaining('ao menos uma matéria') })
    expect(validarGerar(cfg({ horas: 7 }))).toMatchObject({ ok: false, erro: expect.stringContaining('deve ser igual a 7') })
    expect(validarGerar(cfg({ modo: 'Recomendado', horas: 2 }))).toMatchObject({ ok: false, erro: expect.stringContaining('4 matérias para 2 passos') })
  })
})

describe('agenda pelo calendário', () => {
  it('só entram os dias marcados de hoje em diante (sex, sáb, dom)', () => {
    expect(diasDisponiveis('2026-10-05', cfg().dias, SEXTA)).toEqual(['2026-10-09', '2026-10-10', '2026-10-11'])
    expect(diasDisponiveis('2026-10-05', cfg().dias, '2026-10-10')).toEqual(['2026-10-10', '2026-10-11'])
  })

  it('sem dia disponível nesta semana, a semana alvo é a próxima', () => {
    expect(semanaAlvo(SEXTA, cfg().dias)).toBe('2026-10-05')
    const soSegunda = [true, false, false, false, false, false, false]
    expect(semanaAlvo(SEXTA, soSegunda)).toBe('2026-10-12')
    expect(semanaAlvo('2026-10-12', soSegunda)).toBe('2026-10-12')
  })

  it('distribui 6 passos em 3 dias, 2 por dia, na ordem', () => {
    const s = construirSemana(cfg(), SEXTA, AGORA)
    expect(s.passos.map((p) => p.dia)).toEqual(['2026-10-09', '2026-10-09', '2026-10-10', '2026-10-10', '2026-10-11', '2026-10-11'])
    expect(s).toMatchObject({ seg: '2026-10-05', dom: '2026-10-11', inicio: SEXTA, meta: null, pomodoros: 0 })
    expect(s.passos.every((p) => p.horasPlanejadas === 1 && !p.feito)).toBe(true)
  })

  it('o que não cabe fica sem dia; "passos por dia" manda na capacidade', () => {
    const base = construirSemana(cfg(), SEXTA, AGORA).passos
    const ag = agendar(base, '2026-10-05', { dias: cfg().dias, porDia: 1 }, SEXTA)
    expect(ag.map((p) => p.dia)).toEqual(['2026-10-09', '2026-10-10', '2026-10-11', null, null, null])
    expect(previaAgenda(cfg({ porDia: 1 }), SEXTA)).toContain('Só cabem 3 dos 6 passos; 3 ficarão sem dia')
  })

  it('reagendar mexe só nos pendentes e preserva os concluídos', () => {
    let s = construirSemana(cfg(), SEXTA, AGORA)
    s = alternarPasso(s, 1, true)
    const r = reagendarPendentes(s, cfg(), '2026-10-10')
    expect(r.passos[0]).toEqual(s.passos[0])
    expect(r.passos.slice(1).every((p) => p.dia === '2026-10-10' || p.dia === '2026-10-11')).toBe(true)
  })
})

describe('semana: marcar, limpar, resumo', () => {
  it('concluir um passo sem horas lança as horas planejadas; com horas, preserva', () => {
    const s = construirSemana(cfg(), SEXTA, AGORA)
    expect(alternarPasso(s, 1, true).passos[0]).toMatchObject({ feito: true, horasFeitas: 1 })
    const com = { ...s, passos: s.passos.map((p) => (p.id === 2 ? { ...p, horasFeitas: 0.5 } : p)) }
    expect(alternarPasso(com, 2, true).passos[1]?.horasFeitas).toBe(0.5)
  })

  it('resumo: ciclo fechado só quando todos os passos estão feitos', () => {
    let s = construirSemana(cfg(), SEXTA, AGORA)
    for (const p of s.passos) s = alternarPasso(s, p.id, true)
    expect(resumoSemana(s, SEXTA, AGORA)).toMatchObject({ cicloFechado: true, pctConcluido: 100, horasEstudadas: 6, metaHoras: 6, horasFaltando: 0 })
    s = alternarPasso(s, 3, false)
    expect(resumoSemana(s, SEXTA, AGORA).cicloFechado).toBe(false)
  })

  it('resumo soma horas por matéria e traz o modelo usado', () => {
    let s = construirSemana(cfg(), SEXTA, AGORA)
    s = alternarPasso(alternarPasso(s, 1, true), 2, true)
    const r = resumoSemana({ ...s, pomodoros: 3 }, SEXTA, AGORA)
    expect(Object.values(r.porMateria).reduce((a, b) => a + b, 0)).toBe(2)
    expect(r.pomodoros).toBe(3)
    expect(r.modelo?.horas).toBe(6)
  })

  it('meta manual substitui a soma dos planejados', () => {
    const s = { ...construirSemana(cfg(), SEXTA, AGORA), meta: 10 }
    expect(resumoSemana(s, SEXTA, AGORA).metaHoras).toBe(10)
  })

  it('limpar marcações zera tudo e reagenda a partir de hoje', () => {
    let s = construirSemana(cfg(), SEXTA, AGORA)
    s = { ...alternarPasso(s, 1, true), pomodoros: 4 }
    const l = limparMarcacoes(s, cfg(), '2026-10-10', AGORA + 1)
    expect(l.passos.every((p) => !p.feito && p.horasFeitas === 0 && p.nota === '')).toBe(true)
    expect(l.pomodoros).toBe(0)
    expect(l.passos[0]?.dia).toBe('2026-10-10')
  })
})

describe('modelos', () => {
  it('aplicar uma foto restaura a montagem e passa a conhecer matérias novas', () => {
    const modelo = snapshotConfig(cfg({ mats: [{ nome: 'Inglês', rep: 6, peso: 3 }] }))
    const c = aplicarSnapshot(configPadrao(), modelo)
    expect(c.mats).toEqual([{ nome: 'Inglês', rep: 6, peso: 3 }])
    expect(c.custom).toContain('Inglês')
    expect(c.passos).toBe(6)
  })
  it('a foto é uma cópia (mudar depois não altera o modelo)', () => {
    const c = cfg()
    const foto = snapshotConfig(c)
    c.mats[0]!.rep = 99
    expect(foto.mats[0]!.rep).toBe(2)
  })
})

describe('cores', () => {
  it('atribui cores diferentes e mantém as que já existem', () => {
    const c = atribuirCores({ A: 3 }, ['A', 'B', 'C'])
    expect(c.A).toBe(3)
    expect(new Set(Object.values(c)).size).toBe(3)
  })
  it('com a paleta esgotada, usa a cor menos usada em vez de repetir sempre a primeira', () => {
    const nomes = Array.from({ length: PALETA.length + 5 }, (_, i) => `M${i}`)
    const c = atribuirCores({}, nomes)
    expect(new Set(nomes.slice(PALETA.length).map((n) => c[n])).size).toBe(5)
  })
  it('separa as cores repetidas entre as matérias em uso, sem mexer nas outras', () => {
    const cores = { A: 0, B: 0, C: 20, D: 1, Antiga: 2 }
    const c = separarCoresRepetidas(cores, ['A', 'B', 'C', 'D'])
    expect(c).toEqual({ A: 0, B: 2, C: 3, D: 1, Antiga: 2 })
    expect(separarCoresRepetidas(c, ['A', 'B', 'C', 'D'])).toBe(c)
  })
  it('sem cor livre, deixa como está', () => {
    const nomes = Array.from({ length: PALETA.length + 1 }, (_, i) => `M${i}`)
    const cores = Object.fromEntries(nomes.map((n, i) => [n, i % PALETA.length]))
    expect(separarCoresRepetidas(cores, nomes)).toBe(cores)
  })
  it('corDe usa a guardada, ou uma estável pelo nome', () => {
    expect(corDe({ A: 2 }, 'A')).toBe(PALETA[2])
    expect(corDe({}, 'Qualquer')).toBe(corDe({}, 'Qualquer'))
  })
})

describe('agruparPassosParaEstudo e rotuloDoPasso', () => {
  const HOJE = '2026-10-09' // sexta
  const p = (id: number, materia: string, dia: string | null, feito = false, nota = '') => ({ id, materia, dia, feito, nota, horasPlanejadas: 1, horasFeitas: 0 })
  const passos = [
    p(1, 'Raciocínio Lógico', HOJE, true),
    p(2, 'Informática', HOJE, true),
    p(3, 'Raciocínio Lógico', '2026-10-10'),
    p(4, 'Gestão Organizacional', HOJE),
    p(5, 'Língua Portuguesa', null),
    p(6, 'Informática', HOJE, false, 'Redes'),
    p(7, 'Direito', '2026-10-11'),
  ]

  it('hoje primeiro, depois outros dias do mais próximo ao mais distante (sem dia por último), e os concluídos no fim', () => {
    const g = agruparPassosParaEstudo(passos, HOJE)
    expect(g.map((x) => x.rotulo)).toEqual(['Hoje', 'Outros dias (pendentes)', 'Já concluídos'])
    expect(g[0]?.passos.map((x) => x.id)).toEqual([4, 6])
    expect(g[1]?.passos.map((x) => x.id)).toEqual([3, 7, 5])
    expect(g[2]?.passos.map((x) => x.id)).toEqual([1, 2])
  })

  it('não mostra grupo vazio', () => {
    expect(agruparPassosParaEstudo([p(1, 'A', HOJE, true)], HOJE).map((x) => x.rotulo)).toEqual(['Já concluídos'])
    expect(agruparPassosParaEstudo([], HOJE)).toEqual([])
  })

  it('rótulo: só o número e a matéria (sem dia da semana), com a anotação no fim quando houver', () => {
    expect(rotuloDoPasso(p(4, 'Gestão Organizacional', HOJE))).toBe('4. Gestão Organizacional')
    expect(rotuloDoPasso(p(3, 'Raciocínio Lógico', '2026-10-10'))).toBe('3. Raciocínio Lógico')
    expect(rotuloDoPasso(p(5, 'Língua Portuguesa', null))).toBe('5. Língua Portuguesa')
    expect(rotuloDoPasso(p(6, 'Informática', HOJE, false, 'Redes'))).toBe('6. Informática — Redes')
  })
})

describe('materiasParaEstudo e passoAutomatico', () => {
  const HOJE = '2026-10-09'
  const p = (id: number, materia: string, dia: string | null, feito = false) => ({ id, materia, dia, feito, nota: '' })
  const passos = [
    p(1, 'Raciocínio Lógico', HOJE, true),
    p(2, 'Informática', HOJE),
    p(3, 'Raciocínio Lógico', '2026-10-10'),
    p(4, 'Gestão Organizacional', '2026-10-10'),
    p(5, 'Língua Portuguesa', HOJE, true),
    p(6, 'Informática', '2026-10-11'),
  ]

  it('cada matéria aparece uma vez só, no grupo mais urgente', () => {
    const g = materiasParaEstudo(passos, HOJE)
    expect(g.map((x) => x.rotulo)).toEqual(['Hoje', 'Outros dias (pendentes)', 'Já concluídos'])
    expect(g[0]?.materias).toEqual(['Informática'])
    expect(g[1]?.materias).toEqual(['Raciocínio Lógico', 'Gestão Organizacional'])
    expect(g[2]?.materias).toEqual(['Língua Portuguesa'])
  })

  it('o passo automático é o primeiro pendente de hoje, senão o pendente mais próximo, senão um concluído', () => {
    expect(passoAutomatico(passos, 'Informática', HOJE)?.id).toBe(2)
    expect(passoAutomatico(passos, 'Raciocínio Lógico', HOJE)?.id).toBe(3) // o 1 já está feito
    expect(passoAutomatico(passos, 'Língua Portuguesa', HOJE)?.id).toBe(5)
    expect(passoAutomatico(passos, 'Direito', HOJE)).toBeUndefined()
  })
})

describe('moverPasso (arrastar no quadro)', () => {
  const sem = () => construirSemana(cfg(), SEXTA, AGORA) // 6 passos: ids 1-2 na sexta, 3-4 no sábado, 5-6 no domingo
  const ordem = (s: ReturnType<typeof sem>, dia: string | null) => s.passos.filter((p) => p.dia === dia).map((p) => p.id)

  it('reordena dentro do dia, para cima e para baixo', () => {
    const s = sem()
    expect(ordem(moverPasso(s, 2, '2026-10-09', 1), '2026-10-09')).toEqual([2, 1])
    expect(ordem(moverPasso(s, 1, '2026-10-09', null), '2026-10-09')).toEqual([2, 1])
  })
  it('muda de dia e entra na posição pedida', () => {
    const s = moverPasso(sem(), 1, '2026-10-10', 4)
    expect(ordem(s, '2026-10-09')).toEqual([2])
    expect(ordem(s, '2026-10-10')).toEqual([3, 1, 4])
  })
  it('vai para o fim do dia, para um dia vazio e para "sem dia"', () => {
    const s0 = sem()
    expect(ordem(moverPasso(s0, 1, '2026-10-11', null), '2026-10-11')).toEqual([5, 6, 1])
    const vazio = moverPasso(s0, 1, '2026-10-08', null)
    expect(ordem(vazio, '2026-10-08')).toEqual([1])
    expect(ordem(moverPasso(s0, 3, null, null), null)).toEqual([3])
  })
  it('soltar no mesmo lugar não muda nada e os ids e dados do passo ficam', () => {
    const s = sem()
    expect(moverPasso(s, 1, '2026-10-09', 1)).toBe(s)
    const m = moverPasso({ ...s, passos: s.passos.map((p) => (p.id === 1 ? { ...p, nota: 'redes', horasFeitas: 0.5 } : p)) }, 1, '2026-10-11', null)
    expect(m.passos.map((p) => p.id).sort()).toEqual([1, 2, 3, 4, 5, 6])
    expect(m.passos.find((p) => p.id === 1)).toMatchObject({ nota: 'redes', horasFeitas: 0.5, dia: '2026-10-11' })
  })
})

describe('cartões da matéria no quadro', () => {
  const p = (id: number, materia: string, planejadas: number, feitas: number, feito = false) =>
    ({ id, materia, dia: SEXTA, horasPlanejadas: planejadas, horasFeitas: feitas, feito, nota: '' })

  it('junta os passos da mesma matéria somando planejado e estudado', () => {
    const c = cartoesDaMateria([p(1, 'Informática', 1, 1.5, true), p(2, 'Direito', 1, 0), p(3, 'Informática', 1, 1)])
    expect(c.map((x) => x.materia)).toEqual(['Informática', 'Direito'])
    expect(c[0]).toMatchObject({ planejadas: 2, feitas: 2.5, feito: false })
    expect(c[0]?.passos.map((x) => x.id)).toEqual([1, 3])
  })
  it('o cartão só fica concluído quando todos os passos estão', () => {
    expect(cartoesDaMateria([p(1, 'A', 1, 1, true), p(2, 'A', 1, 1, true)])[0]?.feito).toBe(true)
  })
  it('move os passos do cartão juntos e ignora soltar em cima de si mesmo', () => {
    const s = construirSemana(cfg(), SEXTA, AGORA)
    const movido = moverPassos(s, [1, 2], '2026-10-11', null)
    expect(movido.passos.filter((x) => x.dia === '2026-10-11').map((x) => x.id)).toEqual([5, 6, 1, 2])
    expect(moverPassos(s, [1, 2], '2026-10-11', 2)).toBe(s)
  })
})

describe('ordemDoCiclo (prévia da tela Montar)', () => {
  it('é a mesma ordem dos passos gerados, no Livre e no Ponderado', () => {
    for (const modo of ['Livre', 'Recomendado'] as const) {
      const c = cfg({ modo })
      expect(ordemDoCiclo(c)).toEqual(construirSemana(c, SEXTA, AGORA).passos.map((p) => p.materia))
    }
  })

  it('no Livre respeita as repetições e não repete a matéria em seguida', () => {
    const o = ordemDoCiclo(cfg({ modo: 'Livre' }))
    expect(o).toHaveLength(6)
    expect(o.filter((m) => m === 'RL')).toHaveLength(2)
    expect(o.some((m, i) => i > 0 && o[i - 1] === m)).toBe(false)
  })

  it('sem matérias, a ordem fica vazia', () => {
    expect(ordemDoCiclo(cfg({ mats: [] }))).toEqual([])
  })
})
