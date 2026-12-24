> **Andamento** (atualize ao fim de cada etapa)
>
> | Etapa | Estado |
> |---|---|
> | 0. Git (repositório local, tag `v0-html`) | feita |
> | 1. Esqueleto da base nova (`app/`) | feita |
> | 2. Dados (Dexie, importador do JSON antigo, backup) | feita |
> | 3. Flashcards no estilo Anki (SM-2) | em andamento na `dev`: sub-etapas 1 e 2 feitas (dados, SM-2, fila, estudo, baralhos, opções, adicionar simples); aguardando sua revisão ⏸. Feito: importar `.apkg` e Estatísticas (parte 1: % de acertos por baralho e painel do baralho). Imagens nos cartões feitas em 2026-11-13 (colar/arrastar/botão, com marcador `[imagem N]` na caixa simples). Editar cartão no estudo (tecla E) feito em 2026-11-13. Faltam: editor rico (Tiptap: negrito, cores), Navegar, o resto das Estatísticas (previsão, intervalos, facilidade), exportar Anki e importar `.txt` |
> | 4. Portar Montar, Semana, Desempenho e Resumos | feita na `dev`: as quatro abas, a barra lateral e o Pomodoro já funcionam na base nova; aguardando o seu teste (a criar "cartão a partir dos Resumos" e o quadro de flashcards no Desempenho ficam para depois do Flashcards) |
> | Extra: aba Edital verticalizado | feita na `dev`: importar com pré-visualização, prioridade e "＋ Ciclo". Em out/2026, ideias do "PROMPT GRATUITO": layout em checklist com busca e painel lateral, faixas de acerto ajustáveis, revisão espaçada dos assuntos (Dexie v6) e alertas de reforço; aguardando o seu teste. Ficaram para depois: comando para IA, caderno de erros, simulados, provas em PDF, lei seca e tamanho da letra |
> | Extra: modo Livre e cronômetro livre | feito na `dev` (out/2026): chave Ciclo \| Livre na aba Semana (até duas matérias por dia, meta semanal 28/32 h sem dívida, horas pelas sessões) e chave Pomodoro \| Livre no Relógio da barra lateral (cronômetro que conta para cima, "Fechar sessão" com questões e acertos, retomada ao reabrir). O Pomodoro e o ciclo de passos continuam iguais. Aguardando o seu teste; não testado no celular |
> | Extra: repaginada visual | feita na `dev` em 2026-11-22: paleta Índigo como padrão, fontes Poppins/JetBrains Mono, siglas das matérias, menu em grupos com contadores, relógio numa barra fixa embaixo e as seis telas no visual novo (estrutura da Semana mantida; mapa de atividade dos flashcards igual). Em 2026-12-24 o modo escuro da Índigo passou para o Grafite, em tons pastel. Aguardando o seu teste; falta conferir num celular de verdade |
> | 5. Supabase (login e sincronização) | planejada em detalhe em 2026-11-19 (seção "Etapa 5 em detalhe"). 5.0 feita e publicada em 2026-11-19 (ela conferiu: 529 cartões em 42 baralhos e exportou o backup). 5.1 feita na `dev` em 2026-11-19 (banco v7, id do aparelho, regras da sincronização em `dominio/sincronia.ts`). 5.2 feita em 2026-11-19: tabelas `ciclo_` criadas no projeto **financas-app** (compartilhado; o plano gratuito só permite 2 projetos ativos e os dois dela estão em uso) e regras testadas. 5.3 feita na `dev` em 2026-11-19 (seção "Conta na nuvem" em Dados e backup, e-mail e senha); ela entrou com a conta dela no app de testes e funcionou. 5.4 feita e testada com o Supabase de verdade (app de testes: leitura, envio, servidor recusando edição mais velha e versão antiga; registros de teste apagados depois, com a aprovação dela). **Publicada no site em 2026-11-19** (variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` no GitHub). Em 2026-11-19 ela entrou no computador (sincronizou) e instalou o app no celular, entrou e os flashcards apareceram. Falta conferir o caminho celular → computador (ela vai estudar no celular em 2026-11-20 e ver no computador) |
> | 6. Publicar e instalar no celular | site no ar em https://iasmimhorrana.github.io/ciclo-estudos/ (GitHub Pages, a cada mudança na `main`); service worker registrado e abrir sem internet testado no computador (preview); layout de celular feito (barra do topo com ☰ e gaveta, Flashcards e Semana ajustados, 2026-11-13); faltam instalar no celular e testar lá de verdade |
# Plano: base nova (Git + Vite/React/TS + Dexie + PWA), Flashcards estilo Anki (SM-2) nela e Supabase depois

## Contexto
O app atual é um único `D:\workspace\CLAUDE\ciclo-estudos\ciclo-estudos.html` (~2.350 linhas, `localStorage`, sem versionamento). A pessoa quer: (1) **versionar** o código, (2) uma aplicação **mais moderna, sem depender de um arquivo só**, com **Supabase gratuito** para sincronizar, (3) estudar **no celular e sem internet**, e (4) um sistema de **flashcards igual ao Anki com SM-2**. Como o Flashcards é a parte nova do zero, ele é construído **já na base nova**, em vez de fazer no HTML e reescrever depois.

Decisões já tomadas: núcleo fiel ao Anki; SM-2 "como o Anki usa"; decks = matérias › assuntos; criar cartão a partir dos Resumos; imagens desde já; PWA offline com sincronização; ordem **Git → base nova → Anki na base nova**.

## Stack final (e onde difere da que ela recebeu)
| Camada | Escolha | Observação |
|---|---|---|
| Código | **Git + GitHub privado**, tag `v0-html` no HTML atual | Substitui o "Histórico de mudanças" manual |
| Build/UI | **Vite + React + TypeScript** | igual à outra stack |
| Estilo | **Tailwind CSS + shadcn/ui**, tema mapeado para os tokens atuais (verde-menta, claro/escuro) | aceito da outra stack |
| Estado de tela | **Zustand** | igual |
| Dados locais | **Dexie.js** (IndexedDB) com `useLiveQuery` | **no lugar do TanStack Query** (que é para dados de rede) |
| Validação | **Zod** nos limites (importar, sincronizar) | evita número/string trocados |
| Editor dos flashcards | **Tiptap** (extensão própria de cloze, Ctrl+Shift+C, colar imagem) | só nos flashcards |
| Editor dos Resumos | **Folha editável (contentEditable) + Markdown próprio + DOMPurify** (decidido em 2026-11-26, no lugar de CodeMirror) | a folha é o editor; por dentro continua Markdown/`.md` |
| Gráficos | nossos **SVG** como componentes React (rosca, barras, calendário de calor) | Recharts só se precisar |
| Offline/celular | **vite-plugin-pwa** | fora da outra stack |
| Testes | **Vitest** (SM-2, busca, cloze, sanitização, migração do Dexie) | fora da outra stack |
| Nuvem | **Supabase**: Auth por link no e-mail, Postgres com **RLS**, Storage **privado** | chave `anon` no app; `service_role` nunca |
| Hospedagem | **GitHub Pages** ou **Cloudflare Pages** (grátis, estático) | |

## Arquitetura: local primeiro, nuvem depois
- O app **lê e grava sempre no Dexie**; a UI nunca espera a rede. O Supabase é cópia e sincronização.
- **Sincronização simples (uma pessoa só):** uma tabela genérica `registros(user_id, colecao, id, dados jsonb, atualizado_em, excluido_em, esquema_versao)` com RLS (`user_id = auth.uid()`). Empurra o que mudou (marcado "sujo"), puxa o que mudou desde o último cursor do servidor. Imagens: salvas no aparelho primeiro e enviadas ao Storage quando houver rede.

### Regras de sincronização (cuidados recebidos e acrescentados)
1. **Relógio.** `atualizado_em` é preenchido por **gatilho no banco** (`now()` do servidor, ISO UTC), ignorando o valor enviado pelo app. O cursor de "puxar" é desse relógio. Quando o mesmo registro mudou em dois aparelhos, comparo as horas de edição locais **corrigidas pelo desvio** (`servidor − local`, medido a cada sincronização). Para o SRS: o **revlog é a fonte que une os históricos** (só acrescenta, ids únicos, nada se perde) e, em conflito de um cartão estudado em dois aparelhos offline, o estado do cartão é **recalculado a partir do revlog** em vez de "a última escrita vence".
2. **Fila de imagens.** Envio **em série ou com concorrência 2** (`p-limit`), com nova tentativa e espera crescente; opção manual "enviar imagens só no Wi-Fi" (a detecção automática de rede móvel não é confiável no Safari/iOS); imagens já redimensionadas antes de entrar na fila; progresso visível.
3. **Exclusão (soft delete).** Nenhum registro já sincronizado é apagado de verdade no Dexie: vira `excluidoEm` + "sujo" e as consultas ignoram os excluídos. Apagar uma nota marca também os cartões dela (e a mídia órfã é limpa depois). As marcas de exclusão só são **expurgadas** depois de o servidor confirmar **e** de uma retenção de 90 dias, olhando o último sincronismo de cada aparelho (tabela `dispositivos`), para o cartão não "ressuscitar".
4. **Paginação e lotes.** O Supabase limita ~1000 linhas por consulta: a primeira sincronização e a restauração leem e gravam em **páginas/lotes** (por exemplo 500).
5. **Versão do esquema.** Cada registro leva `esquema_versao`; o servidor recusa gravação de versão mais antiga que a mínima aceita, e o app mostra "atualize o app" em vez de corromper dados.
- **Limites do plano gratuito** (conferidos em supabase.com/pricing): 500 MB de banco, 1 GB de arquivos, 5 GB de tráfego, 2 projetos, **pausa após 1 semana sem atividade**, **sem backup automático**. Respostas: o app funciona sem a nuvem; mantém exportação JSON/.zip e backup em pasta; mostra o estado da sincronização; opcionalmente um agendamento semanal (GitHub Actions) mantém o projeto ativo.
- **Cuidados técnicos recebidos** (todos incorporados): liberar `URL.revokeObjectURL` ao trocar de cartão/sair do estudo (`fcLiberarUrls()`); carregar imagens e revlog **sob demanda** (memória só com metadados); migração de banco com `oldVersion` e checagem `contains` (no Dexie: `version(n).stores()` + `upgrade()`), sem apagar o que já existe; tratar `versionchange`/`blocked` quando houver outra aba antiga aberta.

## Estrutura do repositório
```
ciclo-estudos/            (repo Git)
  ciclo-estudos.html      (legado, intocado até a nova versão ficar equivalente)
  GUIA.md  CLAUDE.md      (atualizados; GUIA passa a descrever a base nova)
  app/                    (Vite + React + TS)
    src/dominio/          (puro, testado: sm2.ts, fila.ts, cloze.ts, busca.ts, ciclo.ts, datas.ts)
    src/dados/            (Dexie: db.ts, esquemas Zod, importar-legado.ts, backup.ts, sincronizar.ts)
    src/estado/           (Zustand)
    src/componentes/      (shadcn/ui + os nossos)
    src/telas/            (Montar, Semana, Desempenho, Resumos, Flashcards)
  supabase/migrations/    (SQL com RLS, versionado)
  .github/workflows/      (testes + build + deploy)
```

## Etapas (cada uma entrega algo; paro para você ver ao fim das marcadas ⏸)
0. **Git:** `git init` na pasta atual, `.gitignore` (inclui `.env*`, `node_modules`), commit do HTML + GUIA + CLAUDE, tag `v0-html`. O repositório remoto no GitHub depende do login dela: ela cria o repo privado (ou autoriza o `gh`) e eu só dou `push` com a confirmação dela.
1. **Esqueleto ⏸:** `app/` com Vite + React + TS + Tailwind + shadcn/ui, tema verde-menta claro/escuro, **layout de tela única** (barra lateral com menu, calendário, hoje, Pomodoro e status de backup; área principal), PWA instalável, Vitest e ESLint, CI.
2. **Dados:** Dexie v1 (entidades atuais: config, semana, semanas fechadas, modelos, notas, assuntos, questões, sessões), esquemas Zod, **importador do JSON do app atual** (o "Exportar backup completo"), exportar JSON/.zip, backup em pasta portado.
3. **Flashcards no Anki ⏸ (depois da 2ª e da 4ª sub-etapa):**
   1. Modelo de dados no Dexie (decks, grupos de opções, tipos de nota de fábrica, notas, cartões, revlog, mídia) + `fcSincronizarDecks()` (matéria e assunto viram deck e subdeck, a partir do que foi importado do app atual). *Revisto em 2026-10-30: os decks não são mais criados sozinhos; só quando a pessoa cria ou importa do Anki, e os automáticos vazios são excluídos.*
   2. **Agendador SM-2** (`sm2.ts`, puro e testado) + fila e limites do dia + **estudo** (4 botões com intervalos, atalhos do Anki, desfazer) + **Baralhos** + opções do deck.
   3. **Adicionar/Editar** (Tiptap, cloze, digitar resposta, imagens, tags, sanitização).
   4. **Navegar** (busca estilo Anki, ações em massa) e **Estatísticas**. *Parte 1 feita em 2026-10-30: coluna "Acertos" (30 dias) na lista de baralhos e painel do baralho (acertos por tipo, botões, situação dos cartões, acertos por semana, cartões que mais erro). Acerto = tudo menos "Errei"; o baralho-raiz faz o papel da matéria. Fica só no Flashcards, por escolha da pessoa (nada no Desempenho por enquanto).*
   5. Importar `.apkg` do Anki ✅ (cartões novos, imagens embutidas, sem áudio); exportar e importar `.txt`; backup e restauração dos flashcards.
4. **Portar as outras abas** (Montar, Semana, Desempenho, Resumos), com "criar cartão a partir de Resumos" e o quadro de flashcards no Desempenho. Durante 3→4 a pessoa usa o HTML antigo para o ciclo e a base nova para os flashcards (transição assumida; os dados vêm por exportar/importar).
5. **Supabase:** projeto, SQL com RLS, login por link, sincronização, Storage de imagens, tela de status. Teste com dois perfis do navegador.
6. **Publicar** (GitHub Pages/Cloudflare), instalar no celular, testar offline; aposentar o HTML (mantendo a tag `v0-html`).

## Etapa 5 em detalhe (planejada em 2026-11-19)

**Objetivo:** abrir o app no celular e no computador, entrar com o mesmo e-mail e ver os mesmos dados (flashcards primeiro, mas tudo junto), sem passar backup de um lado para o outro. O app continua funcionando sem internet e sem login; a nuvem é cópia.

### O que já existe e ajuda
- Todas as tabelas do Dexie já têm `atualizadoEm`, `sujo` e (quase todas) `excluidoEm`; importar backup já não apaga de verdade.
- As imagens dos cartões já ficam **dentro do cartão** (data URL WebP, até 1280 px). Por isso a primeira versão **não precisa do Storage**: a imagem viaja junto com o cartão. O Storage só entra se a base passar de ~250 MB (o plano gratuito tem 500 MB de banco); a tela de status mostra o tamanho usado.

### Decisões (recomendadas; ela confirma)
1. ~~Entrar com código de 6 dígitos no e-mail~~ → **revisto na 5.2: e-mail e senha da conta que ela já tem no projeto** (os modelos de e-mail do projeto compartilhado não podem ser editados sem SMTP próprio, e o link do e-mail aponta para o app de finanças). Texto original: entrar com código de 6 dígitos no e-mail, não com link. O link abre no navegador em vez do app instalado (principalmente no iPhone); o código ela digita no próprio app. A sessão fica salva; só pede de novo se ela sair.
2. **Só uma conta.** ~~Depois de criar a conta dela, os cadastros novos são desligados no painel do Supabase.~~ Revisto na 5.2: o projeto é compartilhado com o app de finanças, então os cadastros **não** são desligados (afetaria o outro app). A RLS protege os dados de qualquer forma.
3. **O computador é a fonte da primeira vez.** O primeiro aparelho a entrar envia tudo; os outros recebem. Se um aparelho que entra já tiver dados próprios, o app **pergunta** o que fazer e, antes de qualquer coisa, **baixa um backup .json automático** do que havia nele.
4. **Conflito simples e seguro** (uma pessoa, dois aparelhos):
   - Histórico de revisões (revlog): **soma** dos dois lados, nada se perde (ids únicos, só acrescenta).
   - Cartão estudado nos dois aparelhos sem internet: vale o estado do lado com a **revisão mais recente** no revlog (no lugar do "recalcular tudo pelo revlog" previsto antes, que é mais arriscado e não muda o resultado no uso real). Na prática (5.1): vence a **edição mais recente do cartão**, porque responder grava a hora no cartão; a única diferença é marcar/suspender depois no outro aparelho, e mesmo aí nenhuma resposta se perde do histórico.
   - Demais registros (notas, resumos, config, semana etc.): vale a **edição mais recente**, com a hora corrigida pelo desvio do relógio do aparelho.
   - Excluído em um lado: continua excluído (a exclusão também é uma edição com hora).
5. **Quando sincroniza:** ao abrir, ao voltar a internet, ~5 s depois de cada mudança, a cada 2 min com o app aberto e ao minimizar. Nada disso trava a tela.

### Banco na nuvem (SQL versionado em `supabase/migrations/`)
- `registros(user_id, colecao, id, dados jsonb, editado_em, atualizado_em, excluido_em, esquema_versao)`, chave `(user_id, colecao, id)`; RLS `user_id = auth.uid()` para ler e gravar.
- Gatilho preenche `atualizado_em = now()` do servidor (o cursor de "puxar") e recusa `esquema_versao` menor que a mínima (tabela `config_app`).
- O mesmo gatilho **não deixa uma edição mais velha sobrescrever uma mais nova** (compara `editado_em`; no revlog, não aceita linha viva por cima de uma desfeita). É a regra `servidorAceita()` de `dominio/sincronia.ts`; sem ela o último aparelho a sincronizar venceria sempre (a simulação com dois aparelhos da 5.1 mostrou isso).
- `dispositivos(user_id, id, nome, ultima_sync)` para saber quando é seguro expurgar marcas de exclusão (90 dias).
- Coleções = as tabelas do Dexie: `valores`, `semanasFechadas`, `modelos`, `notas`, `assuntos`, `materiasEdital`, `questoes`, `sessoes`, `baralhos`, `gruposOpcoes`, `tiposNota`, `notasFc`, `cartoes`, `revlog`. A tabela `local` (pasta de backup, coisas do aparelho) **nunca** sobe.

### Como a sincronização funciona
- **Empurrar:** pega os registros `sujo = 1`, envia em lotes de 200 (upsert). Só limpa o `sujo` se o registro não mudou durante o envio (comparando `atualizadoEm`), para não perder uma edição feita no meio.
- **Puxar:** busca `atualizado_em > cursor`, ordenado por `(atualizado_em, id)`, em páginas de 500; o cursor volta 1 min a cada vez (puxar duas vezes o mesmo registro não faz mal) para não perder gravações que terminaram fora de ordem.
- **Juntar:** registro local limpo → aplica o do servidor. Registro local sujo → regra de conflito acima. Tudo em transação do Dexie; as telas atualizam sozinhas (`useLiveQuery`).
- **Estado visível:** no rodapé da barra lateral (ao lado do backup): "Sincronizado há 2 min", "Sem internet: 12 mudanças esperando", "Erro: …", "Atualize o app". Clicar abre a tela de status com "Sincronizar agora", conta, aparelhos e tamanho usado.
- Lógica pura (decidir conflito, montar lotes, cursor, desvio do relógio) em `src/dominio/sincronia.ts`, com testes Vitest; a parte de rede em `src/dados/sincronizar.ts`, testada com um servidor falso em memória.

### Sub-etapas (paro para ela ver ao fim das marcadas ⏸)
0. **5.0 Flashcards no backup ✅ (2026-11-19, `dev`).** Descoberto ao revisar os riscos: o .json, o .zip e o backup em pasta não levavam os flashcards. Agora levam (chave `flashcards`, `backup-flashcards.ts`), com testes de ida e volta, backup antigo e arquivo com defeito. Precisa ir para a `main` antes de tudo, para o backup em pasta dela passar a guardar os cartões.
1. **5.1 Preparar o app (sem nuvem ainda) ✅ (2026-11-19, `dev`).** Desfazer resposta marca o revlog como excluído em vez de apagar (banco **v7**: o revlog ganhou `excluidoEm`; as leituras ignoram as desfeitas; importar um backup antigo não traz de volta uma resposta desfeita). Revisadas todas as gravações: todas já marcavam `sujo` e `atualizadoEm`. Id do aparelho na tabela `local` (`dados/aparelho.ts`). Regras puras em `dominio/sincronia.ts` (relógio, conflito, regra do servidor, lotes, cursor, primeira vez, expurgo) com 21 testes, incluindo simulação com dois aparelhos; travas em `dados/sincronia-banco.test.ts` (versão e tabelas do banco batem com a sincronização). Nada mudou na tela.
2. **5.2 Projeto no Supabase ⏸ (com ela).** Ela cria a conta e o projeto gratuito (região São Paulo) e me passa a **URL** e a **chave anon/publishable** (nunca a `service_role`). Eu entrego o SQL; ela cola no SQL Editor (ou autoriza a CLI). Configuro o e-mail com código, desligo cadastros depois da conta dela e testo a RLS com um segundo usuário de teste (apagado em seguida). A URL e a chave vão para `.env.local` (fora do Git) e para as variáveis do GitHub Actions (com a confirmação dela).
   - ✅ **Feita em 2026-11-19.** Projeto: **financas-app** (`hgvatppbjehwspdzdbmx`, São Paulo), compartilhado com o app de finanças dela; tudo do Ciclo tem prefixo `ciclo_` (`ciclo_registros`, `ciclo_config`, `ciclo_dispositivos`, `ciclo_agora()`, gatilho `ciclo_registros_antes_de_gravar`) e a tabela `records` do outro app não foi tocada. SQL em `supabase/migrations/0001_ciclo_sincronizacao.sql` (rodado no SQL Editor com a aprovação dela); teste em `supabase/testes/0001_testar_regras.sql` (dois usuários de mentira numa transação desfeita): edição mais velha não sobrescreve, desfeita continua desfeita, versão antiga recusada, dono forçado, sem DELETE, outro usuário não vê nem altera, anon sem acesso. Conferido depois: nada do teste ficou gravado e as 187 linhas de `records` seguem iguais. URL e chave **publishable** em `app/.env.local` (fora do Git; modelo em `app/.env.example`); a chave secreta não foi tocada. Faltam as variáveis no GitHub Actions (na 5.5, antes de publicar).
3. **5.3 Entrar e sair ✅ (2026-11-19, `dev`).** Seção **Conta na nuvem** no painel Dados e backup (`telas/SecaoConta.tsx`): e-mail e senha (decisão revista na 5.2), sessão guardada pelo Supabase (`storageKey` `ciclo-estudos-conta`), sair só neste aparelho e sem apagar dados. Código em `dados/conta.ts` (cliente do Supabase carregado sob demanda, `@supabase/supabase-js` 2.119.0 fixo), estado em `estado/conta.ts`, mensagens em português em `dados/conta-erros.ts` (testadas). Sem a URL/chave no build (como no site hoje), a seção diz que a nuvem não está configurada e nada quebra. Testado no navegador: seção aparece e o formulário vazio é recusado; o login de verdade fica para ela (eu não digito senha).
4. **5.4 Sincronização ✅ (2026-11-19).** Teste real no app de testes: "Sincronizado às 23:06", envio de 1 registro de teste (excluído), servidor ignorou versão mais velha e recusou esquema 6; os 2 registros de teste foram apagados depois (nuvem com 0 registros, 0 aparelhos; `records` com as mesmas 187 linhas). Motor `dados/sincronizar.ts` (fala com um `Servidor`; 13 cenários com nuvem simulada e dois aparelhos), ligação `dados/servidor-supabase.ts`, automático `dados/sincronia-auto.ts` (ao abrir, ao voltar a internet, 5 s após mudança, a cada 2 min, ao minimizar/voltar), estado em `estado/sincronia.ts`, pergunta da primeira vez em `componentes/perguntar-primeira-sincronia.tsx` ("Usar os dados da nuvem" ou "Juntar os dois"; backup .json baixado antes). Padrões de fábrica dos flashcards passaram a ter hora 0 e não sobem (senão o celular novo apagaria as opções personalizadas). Plano original: Motor, primeira sincronização com a pergunta e o backup automático, indicador e tela de status. Aviso ao importar um backup com a sincronização ligada (importar substitui os dados **em todos os aparelhos**).
5. **5.5 Testes e publicação ⏸.** Dois perfis do navegador (roteiro da seção Verificação: offline nos dois, mesmo cartão estudado nos dois, exclusão que não ressuscita, 3.000 registros, relógio atrasado). Depois, com a aprovação dela, vai para a `main` (o site atualiza) e ela testa no celular: instalar, entrar, estudar na rua sem internet, ver no computador.

### Riscos e respostas
- **Projeto pausado após 7 dias sem uso** (plano gratuito): o app continua funcionando local e avisa; um agendamento semanal no GitHub Actions pode manter o projeto ativo (opcional).
- **Sem backup automático na nuvem gratuita:** o backup em pasta do computador continua ligado; ele passa a ser a cópia de segurança da nuvem.
- **Limite de e-mails do Supabase** (poucos por hora no plano gratuito): só importa ao entrar, o que é raro.
- **Bug na sincronização espalhar um erro:** a primeira sincronização sempre baixa um .json antes; o revlog nunca é sobrescrito; e a versão do esquema impede um app antigo de gravar formato velho.

### Agendador SM-2 (função pura)
`responder(cartao, botao, opcoes, agora, hoje)` e `previsaoIntervalos(...)` (sem variação aleatória, para os rótulos).
- Novo/Aprendendo: Errei volta ao 1º passo; Difícil repete o passo (no 1º usa a média dos dois primeiros, ou ×1,5 com um passo só); Bom avança e no último passo gradua com 1 d; Fácil gradua com 4 d; facilidade inicial 250%.
- Revisão: Errei → lapso+1, facilidade −0,20 (mín. 1,3), reaprendizado, intervalo = max(mínimo, ivl × novo%); Difícil → −0,15 e (ivl + atraso/4) × 1,2; Bom → (ivl + atraso/2) × facilidade; Fácil → +0,15 e (ivl + atraso) × facilidade × bônus 1,3; garante difícil < bom < fácil, modificador, máximo e **fuzz** em ≥ 3 d.
- Dia: "hoje" = dia local deslocado em 4 h; aprendizado em ms exatos, revisão em número do dia. Valores finos (fuzz, atraso, enterrar irmãos) variam entre versões do Anki: reproduzo o comportamento sem prometer igualdade dia a dia.
- Opções padrão: 20 novos/dia, 200 revisões/dia, passos 1 e 10 min, reaprendizado 10 min, leech em 8 (marcar e suspender), antecipação 20 min.

### Telas do Flashcards
**Baralhos** (árvore com Novos azul / Aprendendo vermelho / Revisar verde), **Estudo**, **Adicionar/Editar**, **Navegar** (`deck:`, `tag:`, `is:`, `flag:`, `prop:`, `added:`, `rated:`, negação, frases), **Estatísticas** (hoje, previsão de 30 dias, calendário de calor, intervalos, facilidade, botões, contagem por estado) e **Opções do deck**. Atalhos como no Anki (`1–4`, `E`, `*`, `-`, `=`, `@`, `!`, `Ctrl+1..4`, `Ctrl+Z`, `I`).

## Segurança e privacidade
RLS em todas as tabelas e no bucket; imagens em bucket **privado** com URL assinada; nenhum segredo no repositório (`.env.local` fora do Git, só a URL e a chave `anon`); HTML dos cartões e dos resumos sempre sanitizado (DOMPurify/lista de tags).

## Verificação
- **Vitest:** sequências do SM-2 (novo → Bom → 10 min → Bom → 1 d; revisão 10 d, 2,5, Bom → ~25 d; Errei → facilidade 2,3 e reaprendizado; Difícil ×1,2; Fácil ×2,5×1,3; teto 36500; ordem difícil < bom < fácil; rótulos = resultado sem fuzz), limites diários, leech, virada às 4 h, cloze com 2 omissões gera 2 cartões, busca (cada operador, negação, frase), sanitização (`<script>`, `onerror`), migração do Dexie sem perder dados.
- **Importar o JSON real** do app atual e conferir ciclo, semana, notas, assuntos e questões.
- **No navegador:** layout sem rolar a página em 1920×950 e 1366×650, claro e escuro, estreito empilhando; estudo de ~50 cartões com imagens sem vazar URLs de Blob; base grande de teste (5.000 notas) abrindo sem travar.
- **PWA:** instalar e abrir sem internet; `npm run build` e `npm test` verdes; Lighthouse PWA.
- **Supabase:** dois usuários não leem os dados um do outro (teste de RLS); sincronizar entre dois perfis, editar offline nos dois e conferir o resultado; projeto pausado não quebra o app.
- **Sincronização (casos de borda):** relógio do segundo perfil atrasado em minutos não inverte o vencedor; o mesmo cartão estudado offline nos dois perfis mantém **todas** as revisões e o estado final bate com o recálculo pelo revlog; excluir um cartão num perfil e sincronizar o outro **não** o ressuscita (e continua excluído depois de 90 dias simulados); fila de imagens nunca passa de 2 envios simultâneos e retoma após queda de rede; base com 3.000 registros sincroniza em páginas sem estourar o limite de 1000; versão de esquema antiga é recusada com aviso.
- GUIA.md atualizado a cada etapa; **pedir à pessoa um teste real** no celular e no Chrome/Edge (backup em pasta e instalação do PWA).

