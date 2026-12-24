import { carregarCiclo, garantirCores, mudarConfig } from '@/dados/ciclo'
import { carregarEstudo, type Estudo } from '@/dados/desempenho'
import type { BancoCiclo } from '@/dados/db'
import { Preferencias, type Assunto, type MateriaEdital } from '@/dados/esquemas'
import { novoIdFc } from '@/dados/ids'
import { MATERIAS_PADRAO, passosDe } from '@/dominio/ciclo'
import { hoje } from '@/dominio/datas'
import { maiuscula, moverNoEdital, normalizar, repartirHoras, sugerirRepeticoes, type MateriaLida, type PosicaoSoltar } from '@/dominio/edital'
import { aoMudarEstudado, INTERVALOS_PADRAO, responderRevisao } from '@/dominio/revisaoAssuntos'

const vivos = <T extends { excluidoEm: number | null }>(l: T[]) => l.filter((x) => x.excluidoEm === null)

export interface DadosEdital extends Estudo {
  materias: MateriaEdital[]
}

export async function carregarEdital(db: BancoCiclo): Promise<DadosEdital> {
  const [estudo, materias] = await Promise.all([carregarEstudo(db), db.materiasEdital.toArray()])
  return { ...estudo, materias: vivos(materias).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR')) }
}

const novaMateria = (nome: string, ordem: number, agora: number): MateriaEdital => ({
  id: novoIdFc('e', agora + ordem), nome, peso: 3, ordem, atualizadoEm: agora, excluidoEm: null, sujo: 1,
})
const novoAssunto = (materia: string, nome: string, ordem: number, agora: number, noEdital: boolean, paiId: string | null): Assunto => ({
  id: novoIdFc('a', agora + ordem), materia, nome, ordem, importancia: 0, horasIdeais: 0, estudado: false, noCiclo: false, noEdital, paiId, estudadoEm: null, revisoes: [],
  atualizadoEm: agora, excluidoEm: null, sujo: 1,
})

export interface ResultadoImportacao {
  materiasNovas: number
  assuntosNovos: number
  assuntosQueJaExistiam: number
}

/**
 * Grava o edital já conferido na pré-visualização. Não duplica: casa matéria e assunto pelo nome sem acento/caixa.
 * Se a matéria do edital for a mesma de uma que o app já conhece (ciclo, questões), usa o nome do app.
 * Um assunto que já existia (criado em Desempenho, por exemplo) é ligado ao edital em vez de duplicado.
 * As matérias ficam só na aba Edital: nada entra na lista de matérias do app, que é só o que a pessoa cadastrou.
 * Com `noEdital` falso só cria assuntos (sem aparecerem na aba Edital), como no Pomodoro.
 */
export async function importarEdital(
  db: BancoCiclo, lidas: MateriaLida[], conhecidas: string[], agora = Date.now(), noEdital = true,
): Promise<ResultadoImportacao> {
  const r: ResultadoImportacao = { materiasNovas: 0, assuntosNovos: 0, assuntosQueJaExistiam: 0 }
  await db.transaction('rw', [db.assuntos, db.materiasEdital], async () => {
    const materias = vivos(await db.materiasEdital.toArray())
    const assuntos = vivos(await db.assuntos.toArray())
    let ordemMat = materias.reduce((mx, m) => Math.max(mx, m.ordem), -1) + 1
    for (const l of lidas) {
      const nome = conhecidas.find((c) => normalizar(c) === normalizar(l.materia)) ?? l.materia.trim()
      if (!nome) continue
      if (noEdital && !materias.some((m) => normalizar(m.nome) === normalizar(nome))) {
        const m = novaMateria(nome, ordemMat++, agora)
        await db.materiasEdital.put(m)
        materias.push(m)
        r.materiasNovas++
      }
      const daMateria = assuntos.filter((a) => normalizar(a.materia) === normalizar(nome))
      let ordem = daMateria.reduce((mx, a) => Math.max(mx, a.ordem), -1) + 1
      // acha ou cria o assunto; num edital, também o liga ao edital e ao tópico dele (reimportar reorganiza sem duplicar)
      const garantir = async (nomeAssunto: string, paiId: string | null): Promise<Assunto> => {
        const ja = daMateria.find((a) => normalizar(a.nome) === normalizar(nomeAssunto))
        if (ja) {
          r.assuntosQueJaExistiam++
          // se o nome só difere pela primeira letra (minúscula antes, maiúscula agora), passa a usar a maiúscula
          const nomeNovo = ja.nome !== nomeAssunto && ja.nome.charAt(0) === ja.nome.charAt(0).toLocaleLowerCase('pt-BR') && ja.nome.slice(1) === nomeAssunto.slice(1) ? nomeAssunto : ja.nome
          if (noEdital && (!ja.noEdital || (ja.paiId ?? null) !== paiId || nomeNovo !== ja.nome)) {
            const lig = { ...ja, nome: nomeNovo, noEdital: true, paiId, atualizadoEm: agora, sujo: 1 as const }
            await db.assuntos.put(lig)
            daMateria[daMateria.indexOf(ja)] = lig
            assuntos[assuntos.indexOf(ja)] = lig
            return lig
          }
          return ja
        }
        const a = novoAssunto(daMateria[0]?.materia ?? nome, nomeAssunto, ordem++, agora, noEdital, paiId)
        await db.assuntos.put(a)
        daMateria.push(a)
        assuntos.push(a)
        r.assuntosNovos++
        return a
      }
      for (const item of l.assuntos) {
        const topico = await garantir(item.nome, null)
        for (const filho of item.filhos) {
          if (normalizar(filho) !== normalizar(item.nome)) await garantir(filho, topico.id)
        }
      }
    }
  })
  return r
}

const CHAVE_LIMPEZA = 'limpeza-materias-edital'

/**
 * Antes, importar o edital punha as matérias dele na lista do app. Uma vez por aparelho, as que vieram do edital e
 * nunca foram usadas (ciclo, semanas, modelos, notas, questões, tempos, dia do modo Livre) vão para "Tiradas da lista",
 * de onde dá para trazer de volta. Nada é apagado e o edital não muda. Devolve os nomes tirados.
 */
export async function tirarDaListaMateriasDoEdital(db: BancoCiclo): Promise<string[]> {
  return db.transaction('rw', [db.local, db.valores, db.materiasEdital, db.semanasFechadas, db.modelos, db.notas, db.questoes, db.sessoes], async () => {
    if (await db.local.get(CHAVE_LIMPEZA)) return []
    await db.local.put({ chave: CHAVE_LIMPEZA, valor: true })
    const linha = await db.valores.get('config')
    if (!linha) return []
    const { config, semana, fechadas, modelos, preferencias } = await carregarCiclo(db)
    // inclui as matérias já tiradas do edital: elas também tinham entrado na lista
    const doEdital = new Set((await db.materiasEdital.toArray()).map((m) => normalizar(m.nome)))
    const dia = preferencias.diaLivre
    const usadas = new Set([
      ...config.mats.map((m) => m.nome),
      ...(semana?.passos.map((p) => p.materia) ?? []),
      ...fechadas.flatMap((f) => [...Object.keys(f.porMateria), ...(f.modelo?.mats.map((m) => m.nome) ?? [])]),
      ...modelos.flatMap((m) => m.config.mats.map((x) => x.nome)),
      ...[dia?.principal, dia?.secundaria, dia?.extra].filter((m): m is string => !!m),
      ...vivos(await db.notas.toArray()).map((x) => x.materia),
      ...vivos(await db.questoes.toArray()).map((x) => x.materia),
      ...vivos(await db.sessoes.toArray()).map((x) => x.materia),
    ].map(normalizar))
    const tirar = config.custom.filter((m) => !config.ocultas.includes(m) && doEdital.has(normalizar(m)) && !usadas.has(normalizar(m)))
    if (!tirar.length) return []
    // a hora de edição só avança 1 ms: se a nuvem tiver uma configuração mais nova, de outro aparelho, é ela que vale
    await db.valores.put({ ...linha, valor: { ...config, ocultas: [...config.ocultas, ...tirar] }, atualizadoEm: linha.atualizadoEm + 1, sujo: 1 })
    return tirar
  })
}

/** Põe uma matéria só na aba Edital (não entra na lista de matérias do app). */
export async function adicionarMateriaEdital(db: BancoCiclo, nome: string, agora = Date.now()): Promise<'ok' | 'duplicada' | 'vazia'> {
  const n = nome.trim()
  if (!n) return 'vazia'
  return db.transaction('rw', db.materiasEdital, async () => {
    const materias = vivos(await db.materiasEdital.toArray())
    if (materias.some((m) => normalizar(m.nome) === normalizar(n))) return 'duplicada' as const
    await db.materiasEdital.put(novaMateria(n, materias.reduce((mx, m) => Math.max(mx, m.ordem), -1) + 1, agora))
    return 'ok' as const
  })
}

export async function incluirAssuntos(db: BancoCiclo, materia: string, nomes: string[], agora = Date.now()): Promise<number> {
  const r = await importarEdital(db, [{ materia, assuntos: nomes.map((n) => n.trim()).filter(Boolean).map((n) => ({ nome: n, filhos: [] })) }], [materia], agora)
  return r.assuntosNovos
}

export async function mudarMateriaEdital(db: BancoCiclo, id: string, patch: Partial<Pick<MateriaEdital, 'peso'>>, agora = Date.now()): Promise<void> {
  const m = await db.materiasEdital.get(id)
  if (m) await db.materiasEdital.put({ ...m, ...patch, atualizadoEm: agora, sujo: 1 })
}

export type AlteracaoAssunto = Partial<Pick<Assunto, 'importancia' | 'horasIdeais' | 'estudado' | 'noCiclo' | 'noEdital' | 'paiId'>>

/** Intervalos da revisão dos assuntos escolhidos nas preferências (padrão 1, 7 e 30 dias). */
export async function intervalosDeRevisao(db: BancoCiclo): Promise<number[]> {
  return Preferencias.parse((await db.valores.get('preferencias'))?.valor ?? {}).intervalosRevisao
}

/** Muda um assunto. Marcar/desmarcar "estudado" também agenda ou tira as revisões (com `intervalos`). */
export async function mudarAssunto(db: BancoCiclo, id: string, patch: AlteracaoAssunto, agora = Date.now(), intervalos: readonly number[] = INTERVALOS_PADRAO): Promise<void> {
  const a = await db.assuntos.get(id)
  if (!a) return
  const revisao = patch.estudado === undefined ? null : aoMudarEstudado(a, patch.estudado, hoje(new Date(agora)), intervalos)
  await db.assuntos.put({ ...a, ...patch, ...revisao, atualizadoEm: agora, sujo: 1 })
}

/** Responde a próxima revisão do assunto ("Entendi" ou "Preciso rever"). */
export async function responderRevisaoAssunto(db: BancoCiclo, id: string, resultado: 'ok' | 'rever', agora = Date.now()): Promise<void> {
  const intervalos = await intervalosDeRevisao(db)
  await db.transaction('rw', db.assuntos, async () => {
    const a = await db.assuntos.get(id)
    if (!a) return
    await db.assuntos.put({ ...a, revisoes: responderRevisao(a.revisoes ?? [], hoje(new Date(agora)), resultado, intervalos), atualizadoEm: agora, sujo: 1 })
  })
}

/** Os ids dos subtópicos de um tópico, em qualquer nível. */
export function idsDosDescendentes(todos: readonly { id: string; paiId: string | null }[], id: string): string[] {
  const filhos = todos.filter((a) => a.paiId === id).map((a) => a.id)
  return [...filhos, ...filhos.flatMap((f) => idsDosDescendentes(todos, f))]
}

/** Muda o assunto e, se ele for um tópico, todos os subtópicos dele (marcar estudado, importância, horas…). */
export async function mudarComSubtopicos(db: BancoCiclo, id: string, patch: AlteracaoAssunto, agora = Date.now()): Promise<void> {
  const intervalos = patch.estudado === undefined ? INTERVALOS_PADRAO : await intervalosDeRevisao(db)
  await db.transaction('rw', db.assuntos, async () => {
    const todos = vivos(await db.assuntos.toArray())
    for (const alvo of [id, ...idsDosDescendentes(todos, id)]) await mudarAssunto(db, alvo, patch, agora, intervalos)
  })
}

/**
 * Define as horas ideais de um tópico: o total é dividido em partes iguais entre os subtópicos (os assuntos de verdade),
 * que depois podem ser ajustados um a um. Num assunto sem subtópicos, é só o valor dele.
 */
export async function definirHorasDoTopico(db: BancoCiclo, id: string, total: number, agora = Date.now()): Promise<void> {
  await db.transaction('rw', db.assuntos, async () => {
    const todos = vivos(await db.assuntos.toArray()).filter((a) => a.noEdital)
    const folhas = idsDosDescendentes(todos, id)
      .filter((d) => !todos.some((a) => a.paiId === d))
      .map((d) => todos.find((a) => a.id === d))
      .filter((a): a is Assunto => !!a)
      .sort((a, b) => a.ordem - b.ordem)
    if (!folhas.length) return void (await mudarAssunto(db, id, { horasIdeais: Math.max(0, total) }, agora))
    const partes = repartirHoras(total, folhas.length)
    for (let i = 0; i < folhas.length; i++) await mudarAssunto(db, (folhas[i] as Assunto).id, { horasIdeais: partes[i] as number }, agora)
  })
}

/** Tira o assunto do edital (e os subtópicos dele). Continuam no app (Desempenho, Pomodoro, flashcards) com as questões e os tempos. */
export async function tirarAssuntoDoEdital(db: BancoCiclo, id: string, agora = Date.now()): Promise<void> {
  await db.transaction('rw', db.assuntos, async () => {
    const todos = vivos(await db.assuntos.toArray())
    for (const alvo of [id, ...idsDosDescendentes(todos, id)]) await mudarAssunto(db, alvo, { noEdital: false, noCiclo: false, paiId: null }, agora)
  })
}

/** Tira a matéria do edital e solta os assuntos dela do edital. Nada é apagado: os assuntos seguem no resto do app. */
export async function tirarMateriaDoEdital(db: BancoCiclo, id: string, agora = Date.now()): Promise<void> {
  const m = await db.materiasEdital.get(id)
  if (!m) return
  await db.transaction('rw', [db.materiasEdital, db.assuntos], async () => {
    await db.materiasEdital.put({ ...m, excluidoEm: agora, atualizadoEm: agora, sujo: 1 })
    for (const a of vivos(await db.assuntos.toArray()).filter((x) => x.noEdital && normalizar(x.materia) === normalizar(m.nome))) {
      await db.assuntos.put({ ...a, noEdital: false, noCiclo: false, paiId: null, atualizadoEm: agora, sujo: 1 })
    }
  })
}

/**
 * Esvazia a aba Edital de uma vez: é o "Tirar do edital" de todas as matérias.
 * Os assuntos continuam no app (questões, tempos, flashcards); só saem do edital e do ciclo.
 * Devolve quantas matérias saíram.
 */
export async function tirarEditalInteiro(db: BancoCiclo, agora = Date.now()): Promise<number> {
  let n = 0
  await db.transaction('rw', [db.materiasEdital, db.assuntos], async () => {
    for (const m of vivos(await db.materiasEdital.toArray())) {
      await db.materiasEdital.put({ ...m, excluidoEm: agora, atualizadoEm: agora, sujo: 1 })
      n++
    }
    for (const a of vivos(await db.assuntos.toArray()).filter((x) => x.noEdital)) {
      await db.assuntos.put({ ...a, noEdital: false, noCiclo: false, paiId: null, atualizadoEm: agora, sujo: 1 })
    }
  })
  return n
}

export interface PedidoCiclo {
  materia: string
  pesoMateria: number
  horasQueFaltam: number
  /** Assuntos escolhidos para virar a anotação do passo (vazio = só a matéria). */
  assuntoIds: string[]
}

export interface ResultadoCiclo {
  jaEstava: boolean
  repeticoes: number
}

/**
 * Manda a matéria para a montagem do ciclo (aba Montar) com repetições/peso sugeridos e marca os assuntos escolhidos,
 * que viram a anotação do passo quando o ciclo é gerado. Se a matéria já está no ciclo, não mexe nas repetições dela.
 */
export async function enviarAoCiclo(db: BancoCiclo, p: PedidoCiclo, agora = Date.now()): Promise<ResultadoCiclo> {
  let r: ResultadoCiclo = { jaEstava: false, repeticoes: 0 }
  await mudarConfig(db, (c) => {
    const ex = c.mats.find((m) => m.nome === p.materia)
    if (ex) {
      r = { jaEstava: true, repeticoes: ex.rep }
      return c
    }
    const rep = sugerirRepeticoes(p.horasQueFaltam, c.duracao, passosDe(c))
    r = { jaEstava: false, repeticoes: rep }
    const conhecidas = new Set([...MATERIAS_PADRAO, ...c.custom].map(normalizar))
    return {
      ...c,
      custom: conhecidas.has(normalizar(p.materia)) ? c.custom : [...c.custom, p.materia],
      ocultas: c.ocultas.filter((m) => normalizar(m) !== normalizar(p.materia)),
      mats: [...c.mats, { nome: p.materia, rep, peso: Math.min(5, Math.max(1, Math.round(p.pesoMateria))) }],
    }
  }, agora)
  await garantirCores(db, [p.materia], agora)
  if (p.assuntoIds.length) {
    await db.transaction('rw', db.assuntos, async () => {
      for (const id of p.assuntoIds) await mudarAssunto(db, id, { noCiclo: true }, agora)
    })
  }
  return r
}

/** Cria o assunto (ou reaproveita o que já existe com o mesmo nome) e devolve o id. Usado ao iniciar o foco. */
export async function criarAssunto(db: BancoCiclo, materia: string, nome: string, agora = Date.now()): Promise<string | null> {
  const n = nome.trim()
  if (!n) return null
  await importarEdital(db, [{ materia, assuntos: [{ nome: n, filhos: [] }] }], [materia], agora, false)
  const a = vivos(await db.assuntos.toArray()).find((x) => normalizar(x.materia) === normalizar(materia) && normalizar(x.nome) === normalizar(n))
  return a?.id ?? null
}

/** Assuntos do edital da mesma matéria (os que podem trocar de lugar entre si). */
const doEditalNaMateria = async (db: BancoCiclo, materia: string) =>
  vivos(await db.assuntos.toArray()).filter((a) => a.noEdital && normalizar(a.materia) === normalizar(materia))

async function aplicarMovimento(db: BancoCiclo, id: string, alvoId: string | null, pos: PosicaoSoltar, agora: number): Promise<boolean> {
  const eu = await db.assuntos.get(id)
  if (!eu) return false
  const daMateria = await doEditalNaMateria(db, eu.materia)
  const mud = moverNoEdital(daMateria, id, alvoId, pos)
  if (!mud) return false
  for (const m of mud) {
    const a = daMateria.find((x) => x.id === m.id)
    if (a) await db.assuntos.put({ ...a, paiId: m.paiId, ordem: m.ordem, atualizadoEm: agora, sujo: 1 })
  }
  return true
}

/**
 * Arrastar no Edital: põe o assunto antes/depois de outro ou dentro dele (vira subtópico), na mesma matéria.
 * `alvoId` nulo = assunto solto no fim da matéria. Os subtópicos vão junto. Devolve `false` se o movimento não vale.
 */
export async function moverAssunto(db: BancoCiclo, id: string, alvoId: string | null, pos: PosicaoSoltar, agora = Date.now()): Promise<boolean> {
  return db.transaction('rw', db.assuntos, () => aplicarMovimento(db, id, alvoId, pos, agora))
}

/**
 * Cria um tópico novo no lugar do assunto e põe o assunto dentro dele (ex.: "Vírus" → "Malware › Vírus").
 * Se já existe um assunto com esse nome fora do edital (criado no Desempenho, por exemplo), ele é ligado e vira o tópico.
 */
export async function agruparEmNovoTopico(db: BancoCiclo, id: string, nome: string, agora = Date.now()): Promise<'ok' | 'vazio' | 'duplicado'> {
  const n = maiuscula(nome.trim())
  if (!n) return 'vazio'
  return db.transaction('rw', db.assuntos, async () => {
    const eu = await db.assuntos.get(id)
    if (!eu) return 'vazio'
    const mesmoNome = vivos(await db.assuntos.toArray()).find((a) => normalizar(a.materia) === normalizar(eu.materia) && normalizar(a.nome) === normalizar(n))
    if (mesmoNome?.noEdital) return 'duplicado'
    const topico: Assunto = mesmoNome
      ? { ...mesmoNome, noEdital: true, paiId: eu.paiId, ordem: eu.ordem, atualizadoEm: agora, sujo: 1 }
      : novoAssunto(eu.materia, n, 0, agora, true, eu.paiId)
    await db.assuntos.put({ ...topico, ordem: eu.ordem })
    await aplicarMovimento(db, topico.id, id, 'antes', agora)
    await aplicarMovimento(db, id, topico.id, 'dentro', agora)
    return 'ok'
  })
}
