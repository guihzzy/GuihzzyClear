# GuihzzyClear - Release Notes

## [26.4.0] - 2026-12-19 (V26.4)
### Novidades
- **Identidade de Cliente Unificada (Correção Definitiva de Sessão/Token):** Novo `IdentityService` central mantém User-Agent, client hints (`Sec-CH-UA`), `X-Super-Properties`, `client_build_number`, `client_launch_id`, `launch_signature` e `client_heartbeat_session_id` consistentes entre REST, Gateway, IDENTIFY e Monitoramento. Isso elimina o ciclo de invalidação de sessão `close 1001` → `4003 (Not authenticated)` → `4004 (Authentication failed)` causado quando o Discord detecta identidade divergente na mesma conta.
- **Perfis de Identidade por Origem:** Suporte a perfis `desktop` (Discord Windows/Electron), `chrome`, `brave`, `edge`, `firefox` e `mobile`, com dados públicos atualizados automaticamente a cada 30 minutos (build number atual via API de propriedades, versões dos navegadores e cookies Cloudflare da página de login).
- **Scanner e Adição Manual com Origem Correta:** O scanner local valida cada token usando a identidade compatível com o navegador/app de origem (`Google Chrome`, `Brave`, `Microsoft Edge`, `Opera`, `Vivaldi`, `Discord`, `Canary`, `PTB`). O modal de adicionar conta e o onboarding agora permitem escolher a origem do token manual, e o perfil permite alternar entre Desktop, Chrome, Brave, Edge, Firefox e Mobile.
- **Gateway Atualizado (QoS Heartbeat + Resume):** IDENTIFY com properties completas e `capabilities: 1767421`, heartbeat QoS em OP 40 (incluindo resposta a OP 1), evento OP 41 de tempo de sessão no READY e a cada 30 minutos, RESUME automático via `resume_gateway_url` e tratamento detalhado de códigos de fechamento (4004 marcado como erro fatal, 4007/4009 limpam a sessão).
- **Monitoramento Alinhado ao Cliente Real:** Conexões de monitoramento usam os mesmos headers de upgrade, IDENTIFY, heartbeats OP 40/41 e RESUME do Gateway principal, herdando a plataforma da conta correspondente quando disponível.

### Correções
- **Tokens de Navegador Queimados ao Validar:** O scanner e o cadastro de tokens agora registram a identidade da plataforma antes de qualquer requisição `/users/@me`, evitando derrubar tokens recém-gerados por divergência de User-Agent/Super-Properties.
- **Parsing em Produção:** Substituídas as propriedades fixas antigas (build `335000`, Electron/Chromium antigos) por dados atuais com fallbacks seguros.
- **Logs e Diagnóstico do Gateway:** Códigos e motivos de fechamento do WebSocket agora são registrados com clareza, e o status da conta passa a `error` imediatamente em falhas de autenticação `4004` sem loop infinito de reconexão.

---

## [26.3.0] - 2026-11-28 (V26.3)
### ✨ Novidades
- **Auto-Update Direto (Download → Instalação → Reinício):** Ao clicar em **Baixar e Atualizar** no banner de atualização, o painel baixa o novo instalador, aplica a atualização silenciosamente em segundo plano e reinicia o aplicativo automaticamente sem exigir cliques extras.
- **Pausar e Retomar Operações:** Controle ao vivo de **Pausar / Retomar** nas ferramentas **Limpar DM**, **Limpar DM Amigos**, **Limpar DMs**, **Limpar Tudo** e **Tasks**, com sincronização via WebSocket (	ool:progress), congelamento automático do cronômetro decorrido e interrupção imediata entre delays (TaskControl::wait_delay).
- **Progresso em Tempo Real Durante a Busca (BUSCANDO):** Contadores ao vivo de ENCONTRADAS, TOTAL DE MENSAGENS, TEMPO RESTANTE, VELOCIDADE e porcentagem (%) exibidos já durante a varredura de mensagens em **Limpar DM**, **Limpar DM Amigos**, **Limpar DMs**, **Limpar Tudo** e **Backups**.
- **Instalador Dark Unificado (Estilo do Painel):** Interface frameless em preto OLED sem cabeçalho dividido, controles flutuantes de janela, extração ultrarrápida em zstd e desinstalação/migração automática de versões antigas em Electron (<= 1.8.0) preservando %APPDATA%\GuihzzyClear.

### 🐛 Correções & Melhorias
- **Insígnias do Discord & Tela Inicial:** Links de badges corrigidos para o repositório oficial (guihzzy/discord-badges, incluindo **Apoiador Inicial** discordearlysupporter.svg e **Desenvolvedor Pioneiro** discordbotdev.svg), sincronização completa via /profile na tela inicial (Nitro, Boost, Quest, Orb, HypeSquad, etc.) e cura automática de URLs antigas salvas no cache local (	okens.json e ackups.json).
- **Status da Conta na Barra Lateral:** Corrigido o mapeamento de status do Gateway (connected / conta válida salva → **Conectada** com indicador verde) eliminando o falso aviso de **Inválida**.
- **Farm Call:** Exibição correta do nome e avatar da conta selecionada nos cards ativos, remoção de re-renders desnecessários que causavam *blips* visuais durante o polling e remoção do botão **Ouvir a Call (Ao Vivo)**.
- **Scanner de Contas Automático:** Deduplicação por ID de usuário, normalização de perfil/avatar/insígnias e eliminação de contas exibidas como ? DESCONHECIDO.
- **Segurança & UI:** Bloqueio do menu de contexto nativo do navegador/WebView2 (botão direito) e atalhos de inspeção em produção preservando os menus internos do painel, além da remoção da borda/bolha do botão **Pausar Operação**.

---

## [26.2.0] - 2026-11-28 (V26.2)
### ✨ Novidades
- **Pausar e Retomar Operações:** Controle ao vivo de **Pausar / Retomar** nas telas **Limpar DM**, **Limpar DM Amigos**, **Limpar DMs**, **Limpar Tudo** e **Tasks**, com atualização via WebSocket (`tool:progress`), pausa do cronômetro decorrido e interrupção imediata entre delays (`TaskControl::wait_delay`).
- **Progresso ao Vivo Durante a Busca:** Contadores em tempo real de `ENCONTRADAS`, `TOTAL DE MENSAGENS`, `TEMPO RESTANTE`, `VELOCIDADE` e porcentagem (`%`) exibidos já na etapa `BUSCANDO` de limpeza e backups.
- **Instalador Customizado no Estilo do Painel:** Janela frameless em preto OLED unificada sem cabeçalho dividido, extração `zstd` e desinstalação/migração automática do Electron (`<= 1.8.0`) mantendo `%APPDATA%\GuihzzyClear`.

### 🐛 Correções
- **Scanner de Contas Automático:** Corrigida deduplicação por ID de usuário, avatar, insígnias e eliminação de contas `? DESCONHECIDO`.
- **Verificador de Atualizações:** Suporte consistente para tags com prefixo `v`/`V` no updater desktop.

---

## [26.1.0 / 1.8.1] - 2026-11-27 (V26.1)
### 🚀 Arquitetura
- **Migração Completa para Rust + Tauri v2:** Reescrita integral do backend HTTP/WebSocket, cliente Discord Gateway/REST v9, Token Scanner DPAPI/AES-256-GCM nativo e todas as ferramentas do painel.

---

## [1.8.0] - 2026-11-25
### 🐛 Correções
- **Limite e Vínculo de Contas na Licença:** Corrigido o bug crítico causado pela diferença de nomenclatura (`snake_case` vs `camelCase`) após a migração para o Supabase, que fazia a tela de licença exibir `undefined contas`, ocultar o painel de **Contas Vinculadas** para o proprietário e travar o botão **Adicionar Conta** da barra lateral/dock em *"Limite Atingido"* após 1 conta.
- **Vínculo de Contas pelo Administrador e Múltiplas Contas Locais:** Garantido o registro automático da licença administrativa no Supabase e adicionada autorização inteligente para contas conectadas no mesmo dispositivo dentro do limite do plano, além de fallback REST ao buscar perfis do Discord para vinculação.
- **Painel Administrativo e Histórico:** Corrigida a exibição de datas de expiração, duração de códigos permanentes, códigos utilizados e histórico de ações (`userId`, `actorId`, `createdAt`, vínculos e desvínculos).
- **Correção de Sincronização de Sessão:** Adicionada a importação ausente de `setCurrentUserId` no layout principal e compartilhamento de estado em tempo real no hook `useLicense` entre Sidebar, Dock e página de Licença.

### ⚡ Melhorias
- **Mensagens Amigáveis de Conexão:** Falhas de rede com o servidor de licenças agora exibem avisos claros em português em vez de erros técnicos brutos (`TypeError: fetch failed`).
- **Validação de Vagas no Auto-Scan:** O modal de adicionar contas agora respeita o número de vagas restantes do plano durante a seleção automática.

---

## [1.7.9] - 2026-10-02
### 🛠️ Infraestrutura
- **Migração do Banco de Licenças (MongoDB → Supabase):** O sistema de licenciamento foi completamente migrado do MongoDB (hospedagem própria) para o Supabase (PostgreSQL gerenciado na nuvem), garantindo maior disponibilidade, estabilidade e zero downtime na validação de licenças:
  - **Novo Cliente Supabase:** Substituição do Mongoose por `@supabase/supabase-js`, com reconexão automática e seed de dados na inicialização (planos e código DEV).
  - **Schema PostgreSQL:** Criação das tabelas `plans`, `licenses`, `license_codes`, `license_history` e `payments` com índices otimizados, triggers de `updated_at` automático e constraints de integridade.
  - **Serviços Reescritos:** Todos os services do módulo de licença (`license`, `code`, `history`, `plan`, `payment`) foram reescritos para usar queries Supabase, mantendo 100% da lógica de negócio original.

---

## [1.7.8] - 2026-09-13
### 🐛 Correções Críticas
- **Carregamento Infinito na Busca Automática:** Corrigido o bug onde, ao escanear contas locais pela **Busca Automática** (na tela inicial de *Primeiros Passos* ou no modal de adicionar conta), o aplicativo ficava preso em um carregamento infinito após selecionar a conta e clicar para continuar, só exibindo a conta se o usuário fechasse e reabrisse o app por completo:
  - **Eliminação do Deadlock de Licença:** O verificador de licença no layout agora é totalmente reativo à chegada dos tokens na memória (`tokens.length`, `activeTokenId`), impedindo que o estado de checagem fique congelado caso a resposta dos tokens chegue após a transição de tela.
  - **Auto-seleção e Conexão no Backend:** A rota `/api/tokens/scan/add` agora define automaticamente o token escaneado selecionado como a sessão ativa (`setSelectedTokenId`), salva a preferência no armazenamento local e estabelece a conexão direta com o Discord.
  - **Fallback Instantâneo de ID:** O cliente agora extrai o ID do usuário diretamente da lista de contas locais para validar a licença imediatamente, sem depender de sincronização assíncrona prévia.
  - **Timeout de Segurança de 6 Segundos:** Adicionada salvaguarda na tela de carregamento para que a interface nunca fique travada. Caso haja lentidão na rede, é exibido aviso explicativo acompanhado de um botão *"Tentar Novamente"*.
  - **Correção no Modal da Dock:** Corrigidas as propriedades do modal de adicionar contas na barra inferior de navegação rápida, garantindo que o fechamento e a atualização da lista ocorram em tempo real.
- **Tratamento e Feedback na Entrada Manual:** Implementado o mesmo padrão de resiliência e feedback para a inserção manual de tokens:
  - **Sanitização Automática:** Limpeza automática de aspas acidentais (`"` ou `'`) e espaços nas extremidades ao colar ou digitar o token.
  - **Feedback Duplo de Erro:** Mensagem inline estilizada em vermelho (`AlertCircle`) abaixo do campo de token e notificação Toast no canto superior direito caso o token seja inválido ou esteja expirado.
  - **Auto-conexão da Sessão:** A rota `POST /tokens` agora associa o ID da nova conta na conexão do Discord (`discord.connect(token, id)`), liberando o acesso imediato sem travamentos.

---

## [1.7.7] - 2026-09-12
### ✨ Melhorias & Licenciamento
- **Resolução Inteligente de Conta no Backend:** Implementada detecção automática de conta Discord ativa no servidor de licenciamento. Caso o usuário tente ativar uma licença enquanto a conexão assíncrona do Discord ainda está inicializando, o backend identifica o perfil salvo no armazenamento local, impedindo recusas silenciosas por header ausente.
- **Feedback Visual Inline no Resgate de Licença:** Adicionado banner de alerta em vermelho estilizado logo abaixo do campo de código, informando mensagens claras sobre o status da chave (código inválido, já utilizado, revogado ou ausente).
- **Confirmação e Transição Suave:** Ao resgatar uma chave com sucesso, a interface exibe um card comemorativo em verde com ícone animado, informando o plano ativado (Basic, Clear ou Guihzzy) e o limite de contas, seguido de transição suave de 1 segundo para o painel principal.
- **Experiência do Botão "Ativar Licença":** Estado de carregamento dinâmico (*"Verificando chave..."* com spinner), cursor interativo, resposta tátil ao clique e sanitização automática de espaços ao colar a chave.

### 🐛 Correções
- **Notificações Toast Invisíveis:** Montado o componente `<Toaster />` da biblioteca `sonner` no ponto de entrada global da aplicação (`App.tsx`), restaurando a exibição de todas as notificações flutuantes de sucesso, erro e alertas em todo o sistema.
- **Resiliência na Conexão com o Banco de Licenças:** Removido bloqueio `bufferCommands: false` e adicionado middleware de conexão garantida no servidor (`ensureLicenseDB()`). Elimina falhas de inicialização com Mongoose e aguarda de forma confiável o handshake da base de dados antes de processar resgates de código.
---

## [1.7.6] - 2026-09-11
### ✨ Novidades
- **Nova Ferramenta "Limpar Tudo" (Amigos & Grupos):** Implementada uma nova e poderosa solução no topo da seção **Limpeza** do menu lateral, com ícone de faxina (`BrushCleaning`):
  - **Interface em Abas Organizadas:** Visualização dedicada e separada entre **Amigos** e **Grupos (DMs)**, com contadores dinâmicos de quantidade e busca instantânea por nome ou ID numérico.
  - **Seleção Flexível e em Massa:** Escolha exatamente quais conversas deseja limpar por meio de checkboxes com ações em lote (*Selecionar Todos*, *Desmarcar* e *Inverter Seleção*).
  - **Cards Visuais Ricos:** Exibição do avatar de perfil do Discord em alta resolução, status ao vivo (online, ausente, dnd, offline), badges oficiais do Discord, tag indicando se a DM já está aberta, e para grupos: ícone, total de membros e selo de dono/proprietário.
  - **Abertura Prévia de DMs ("Abrir DMs Selecionadas"):** Botão dedicado na barra de ferramentas para criar e abrir previamente no seu cliente Discord todas as conversas selecionadas, com feedback instantâneo.
  - **Suporte Completo a DMs de Grupos:** Seleção de grupos para varredura e exclusão apenas das suas mensagens enviadas, com opção segura e dedicada para **Sair dos Grupos** ao final do processo.
  - **Opções Avançadas e Customizáveis:**
    - *Abertura Automática:* Garante que todas as DMs com os amigos selecionados estejam abertas antes de iniciar o escaneamento.
    - *Backup Completo:* Exportação prévia de histórico de mensagens e mídia local (fotos e vídeos salvos no disco).
    - *Remover Amizade:* Desfaz a amizade automaticamente após a limpeza da conversa com cada amigo selecionado.
    - *Fechar DMs:* Oculta as conversas individuais da sua lista de mensagens diretas no Discord.
    - *Delay Ajustável:* Controle de atraso com presets rápidos (350ms, 500ms, 700ms, 1000ms) e jitter aleatório para prevenção de detecções e rate limits do Discord.
  - **Monitoramento em Tempo Real:** Tela de execução com barra de progresso, velocidade calculada (msgs/s), tempo decorrido, avatar do alvo atual, indicador de etapa (*ex: "Amigo 3 de 10"*) e botão de aborto imediato.
  - **Painel de Conclusão Detalhado:** Resumo com total de mensagens deletadas, amigos limpos, grupos limpos, tempo decorrido e atalhos para nova limpeza ou visualização de analytics.
---

## [1.7.5] - 2026-09-10
### ✨ Novidades
- **Cards Visuais Ricos de Usuários (Avatar, Nome e ID):** Em todas as telas com adição de usuários alvo (**Coleira**, **Proteger User**, **Elevador** e **Licença**), os antigos chips de texto simples com apenas o ID numérico foram substituídos por cards modernos e interativos:
  - **Identificação Completa:** Exibição do avatar/foto do Discord em alta resolução, Nome de Exibição (Global Name) em negrito, `@username` e ID numérico em fonte mono com botão de cópia em um clique e feedback visual.
  - **Busca em Tempo Real via WebSocket:** Comunicação direta e instantânea com a conta Discord ativa via WebSocket (com fallback REST e cache em memória), garantindo carregamento rápido sem sobrecarregar a API.
  - **Validação de Usuários:** Checagem preventiva contra IDs inválidos ou inexistentes com feedback de erro em tempo real antes de adicionar à lista.
  - **Grid Responsivo e Ações em Massa:** Layout organizado em grid responsivo com contador de alvos e botão **"Limpar Todos"** para remover todos os alvos de uma vez.
- **Novo estilo de navegação: Dock Flutuante (Cápsula Inferior):** Agora você pode escolher entre a barra lateral clássica e uma nova experiência com **Dock Flutuante** no estilo cápsula (macOS/iOS), liberando toda a largura da tela para o conteúdo:
  - **Visual Cápsula Flutuante:** Barra inferior arredondada com efeito vidro escuro fosco (`backdrop-blur-2xl`), bordas refinadas e sombras suaves.
  - **Item Ativo em Destaque:** Exibição da página ativa com ícone + nome em formato de pílula iluminada, com ícones minimalistas para as demais categorias.
  - **Submenus Suspensos Inteligentes:** Menus flutuantes (popovers) ao clicar em cada categoria para navegação rápida e direta entre todas as ferramentas do sistema.
  - **Miniatura da Conta Conectada:** Avatar do usuário ativo no canto direito da dock com indicador de status ao vivo, seletor de contas e atalho para adicionar novos perfis.
  - **Opção em Configurações:** Novo seletor na aba *Configurações > Aparência > Estilo de Navegação* ("Barra Lateral" vs "Dock Flutuante") com aplicação imediata em tempo real.
- **Novo tamanho de fonte "Mínimo" (9px):** Adicionada opção ultra compacta de 9px na seção *Aparência > Tamanho da Fonte*, para quem prefere aproveitar ao máximo o espaço útil da tela.
- **Controle de Opacidade do Plano de Fundo:** Adicionado seletor de visibilidade (20%, 35%, 50%, 70%, 100%) no modal de temas quando uma foto, GIF ou vídeo de fundo estiver configurado.
- **Auto-Updater no License Gate:** Adicionado o banner e botão de download do atualizador na tela de ativação de licença, garantindo que o usuário possa atualizar o aplicativo diretamente da tela de bloqueio.

### 🐛 Correções
- **Fundo Personalizado Ficando Preto (Vídeo/GIF):** Corrigido conflito em que uma animação CSS herdada sobrescrevia a opacidade inline do elemento `<video>` para zero após 0.8s, deixando o painel totalmente preto. A tag de vídeo agora conta com transição limpa e autoplay nativo garantido no Chromium/Electron.
- **Conectividade do MongoDB de Licenças:** Ajustada a rota e credenciais do banco de dados de licenciamento na porta 27017, restabelecendo a validação e geração de licenças permanentes.

---

## [1.7.4] - 2026-08-23
### ✨ Novidades
- **Suporte a Vídeos e GIFs Animados no Tema Personalizado:** Agora você pode usar tanto vídeos animados quanto GIFs como plano de fundo do aplicativo!
  - Suporta formatos de vídeo e animação: `.mp4`, `.webm`, `.mov`, `.ogg`, `.mkv`, `.gif`, além de fotos tradicionais.
  - Preservação total dos quadros e animações de GIFs (sem conversão para imagens estáticas).
  - Faça upload direto de arquivos de vídeo e GIF do seu computador ou cole o link/URL direto da internet.
  - Renderização fluida com aceleração por hardware (GPU), reprodução automática sem som e em loop contínuo, perfeitamente integrada aos efeitos visuais do painel.
  - Pré-visualização em tempo real com badges indicativos (`VÍDEO` / `GIF`) no modal de temas e no menu de configurações.
- **Sistema de Auto-Reinício Inteligente (Manutenção de Memória):**
  - O aplicativo monitora o tempo de uso contínuo e reinicia automaticamente de forma segura após 4 horas (ou o intervalo configurado).
  - **Proteção Inteligente de Tarefas:** Nunca interrompe operações ativas ou destrutivas (como limpeza de DMs, backups, remoção de amigos/servidores ou clonagem). O reinício só ocorre quando o painel está ocioso ou apenas com tarefas leves em segundo plano (farm-call, monitoramento, RPC).
  - Notificação no Windows antes de reiniciar suavemente, reciclando 100% da memória RAM e placa de vídeo sem perder sua sessão ativa.
  - Nova seção em *Configurações > Sistema* com chave seletora, personalização de intervalo (2h, 4h, 6h, 8h, 12h), contador de tempo de atividade ao vivo (*uptime*) e botão para "Reiniciar Painel Agora".

### 🚀 Performance & Estabilidade
- **Otimização Extrema de Memória no Discord.js:** Adicionados limites rigorosos de cache e *sweepers* automáticos que limpam mensagens antigas e presenças da memória a cada 2 minutos, impedindo travamentos e lentidão quando o aplicativo fica horas aberto.
- **Limpeza de Histórico no TaskManager:** O histórico de resultados e logs em memória foi limitado para reter apenas os registros mais recentes, eliminando vazamentos de memória durante limpezas em massa.

## [1.7.2] - 2026-08-07
### ✨ Novidades
- **Compartilhamento de Licenças (Contas Vinculadas):** Agora é possível compartilhar sua licença com outros perfis e amigos!
  - Proprietários podem vincular novos Discord IDs através da nova seção na página de Licença, respeitando o limite de contas do seu plano (ex: Plano Clear permite 1 dono + 3 convidados).
  - **Controle total:** adicione, liste e remova usuários autorizados a qualquer momento com apenas um clique.
  - A autorização é validada diretamente no servidor central em tempo real, permitindo que as contas vinculadas acessem o painel até mesmo em outros computadores.
- **Independência Automática:** Se um usuário vinculado decidir resgatar um código próprio ou adquirir um novo plano, o sistema desvincula ele automaticamente da licença original, tornando-o dono da sua própria assinatura.
- **Licenciamento Premium:** O sistema agora é 100% focado em planos premium, encerrando a disponibilidade da versão gratuita para novos acessos.

### 🎨 Melhorias Visuais
- **Gestão de Vínculos:** Nova interface limpa na aba de Licença exclusiva para o dono do plano, mostrando quantas vagas estão ocupadas, campo rápido para adicionar IDs e lista interativa.
- **Aviso para Convidados:** Usuários que utilizam a licença de terceiros agora recebem um banner azul informativo indicando que o acesso é vinculado a outra conta.
- Ocultado o botão de "Renovar Plano" para quem não é o dono da licença, evitando confusões.

### 🐛 Correções
- **Tema Manga Travado:** Corrigido um problema onde, ao selecionar o estilo visual "Manga", o painel ficava travado e impedia a troca para outros temas posteriormente.
- **Bug de Bloqueio de Convidados:** Resolvido um problema crítico no cliente de rede que injetava erroneamente o ID da sessão ativa durante a checagem cruzada de licenças. Com isso, os convidados não serão mais bloqueados na tela de bloqueio e poderão navegar livremente pelas contas autorizadas.
- Otimização do timeout do MercadoPago para evitar telas de carregamento infinito se a API do banco ficar offline.
## [1.7.1] - 2026-08-04
### ✨ Novidades
- **Liquid Glass:** Novo estilo de cards inspirado no design do iOS 26 da Apple, com blur profundo de 40px, brilho especular e transparência neutra.
- **FAQ sobre Banimento:** Adicionada uma nova pergunta frequente no README sobre riscos de banimento no Discord e dicas de segurança.

### 🎨 Melhorias Visuais
- **Seletor de Nível de Log:** O antigo `<select>` nativo foi substituído por um componente OptionGrid moderno e elegante, consistente com o restante do painel.
- **Remoção da Grade de Fundo:** Removida a opção obsoleta "Grade de fundo" das configurações de aparência.

### 🐛 Correções
- **Liquid Glass não salvava:** Corrigido o schema de validação Zod no servidor que rejeitava o valor `liquid-glass`, impedindo que a configuração fosse persistida.

## [1.7.0] - 2026-07-23
### ✨ Novidades
- **Nova seção Tormentar:** Aplicar ações persistentes em um usuário específico de um servidor:
  - *Toggle Mute Persistente:* reaplica mute servidor toda vez que o usuário tentar se desmutar.
  - *Toggle Deaf Persistente:* reensurdece automaticamente se ele se desensurdecer.
  - *Toggle Auto Desconectar:* expulsa do canal sempre que ele entrar em qualquer call.
  - *Toggle Apelido Forçado:* mantém o nickname travado em um valor definido, com input inline.
  - *Toggle Blacklist de Chat:* deleta toda mensagem enviada pelo alvo no servidor.
  - Item Tormentar adicionado na sidebar dentro da seção Call / Automação.
  - Item Tormentar adicionado na sidebar dentro da seção Call / Automação.
  - Toggles podem ser alterados ao vivo sem precisar reiniciar a task (via endpoint `PATCH /tools/call-utils/:taskId/torment`).
  - TaskManager ganhou `updateConfig` para sincronizar configurações em tempo real.
  - Contador unificado de ações por categoria (`Mute`, `Deaf`, `Disconnect`, `Nick`, `Chat`) no status da task.
  - **Sincronização & Reversão Automática:** Ao encerrar a tormenta ou desativar uma opção ao vivo, o sistema reverte automaticamente o mute, deaf e apelido travado no Discord.
  - **Avatar do Alvo Integrado:** Exibição do avatar real do alvo no cabeçalho da Tormenta Ativa (com selo de fogo) e no cabeçalho do painel de configuração.
  - **Sincronização com AbortSignal & Encerramento Instantâneo:** Cancelamento via WebSocket/Botão integrado ao `AbortSignal` do Node.js, matando ouvintes e loops no mesmo milissegundo.
- **Modos no Fechar DMs:** A ferramenta ganhou um seletor para você escolher exatamente o que fechar:
  - *Só DMs:* fecha apenas as conversas privadas 1-a-1.
  - *Só grupos:* sai de todos os grupos (group DMs) de uma vez.
  - *DMs + grupos:* realiza os dois na mesma passada.
  - Os textos, o botão e o progresso se adaptam ao modo escolhido, e o aviso explica que sair de grupo é irreversível enquanto DM 1-a-1 apenas fecha (sem apagar mensagens).
- **Analytics por Conta:** Agora você pode escolher de qual conta quer ver as estatísticas!
  - Seletor no topo da página com avatar de cada conta, indicador da conta conectada e contagem de limpezas/ações por conta.
  - Três modos de exibição: conta conectada (padrão), todas as contas ou uma conta específica.
  - Toda a página reflete a seleção (visão geral, limpezas, calls, servidores e conta).
  - Cada limpeza e ação passou a ser registrada junto com a conta que a executou, separando corretamente as estatísticas de cada perfil.
- **Nova ferramenta Abrir DMs:** Abra conversas em massa reutilizando o mesmo sistema do Limpar Package!
  - *Modo Usuário específico:* cole um ou vários IDs (separados por vírgula, espaço ou linha) e abra todas as DMs de uma vez.
  - *Modo Package (todos):* arraste o ZIP de dados do Discord e abra DM com todos os usuários encontrados automaticamente.
  - Whitelist de IDs para ignorar, delay configurável entre aberturas e contagem de abertas/falhas em tempo real.
  - Progresso ao vivo com avatar do usuário atual, velocidade e cancelamento a qualquer momento.
- **Nova ferramenta Alertas por Palavra-Chave:** Seja notificado quando alguém escrever uma palavra que você monitora!
  - Escuta a conta ativa em tempo real em todos os servidores e DMs.
  - Notificação do sistema a cada detecção + feed ao vivo com avatar, servidor/canal e trecho da mensagem com a palavra destacada.
  - Botão para abrir a mensagem direto no Discord.
  - Opções de filtro: ignorar suas próprias mensagens, ignorar bots, diferenciar maiúsculas, palavra inteira e apenas DMs.
  - Configuração e histórico (últimas 500 detecções) salvos em disco, com o monitoramento sobrevivendo à troca de conta.
- **Sistema de Monitoramento:** Adicionada a opção para selecionar e adicionar rapidamente os tokens que já foram salvos no modo de busca, eliminando a necessidade de colar o token manualmente toda vez. O sistema agora também permite adicionar livremente a conta que estiver ativa no momento no painel principal.

### 🎨 Melhorias Visuais
- **Design Clean:** Os indicadores de "ONLINE" e o botão "SAIR" foram removidos da navegação superior, garantindo uma experiência de painel ainda mais minimalista e focada.
- **Visualização de Alvo no Tormentar:** Incorporação dinâmica do avatar do alvo no painel de configuração e na barra de tormenta ativa.

### 🐛 Correções
- **Sincronização de Perfil em Tempo Real:** O botão "Sincronizar" no Perfil agora faz a busca do endpoint `@me` do Discord, atualizando o avatar, username e nome de exibição (`global_name`) instantaneamente.
- **Rotas de API no Tormentar:** Corrigidas as chamadas HTTP no front-end (`/tools/call-utils/...`) solucionando o erro 404 que impedia o encerramento e os patches ao vivo.
- **Ouvintes Fantasma (Ghost Listeners):** O backend agora desativa qualquer ouvinte e tarefa anterior para o mesmo alvo antes de iniciar uma nova tormenta.
- **Tela de Erro no Tormentar:** Adicionado card visual de tratamento de erros com suporte a mensagens amigáveis e botão para tentar novamente.
- **Deleção da Blacklist de Chat:** Corrigida a identificação do `guildId` em eventos de mensagem para contas Selfbot, garantindo que as mensagens do alvo sejam apagadas na hora.
- **Tela Preta (Crash) no Monitoramento:** Resolvido o erro crítico que causava tela preta e paralisava o app inteiro ao tentar abrir o seletor de "Alvo Monitorado" na aba de Mensagens Diretas (DMs).
- **Listagem de DMs:** Corrigido o erro de conexão interno (`getTokenDms`) que impedia as mensagens diretas de serem carregadas na interface do monitoramento.
- **Popup de Novidades Infinito:** Resolvido um bug incômodo em que a janela com as atualizações da versão ficava reaparecendo sempre que o aplicativo era aberto, mesmo após você já ter clicado em "Entendi!".

## [1.6.9] - 2026-07-22
### 🎨 Instalador & Setup Premium
- **Novo Design do Setup:** O instalador do aplicativo foi totalmente refeito do zero, abandonando a tela padrão do Windows.
- **Glassmorphism:** Nova tela de instalação com efeitos translúcidos, blur de fundo, cantos arredondados e borda neon pulsante que combina perfeitamente com a identidade visual do app.
- **Micro-animações:** Adicionado progresso de instalação dinâmico ("Instalando...") para feedback constante ao usuário.

### 🚀 Performance & Estabilidade
- **Delay Zero (0ms):** Adicionado novo modelo de delay super rápido para limpezas (Delay 0ms).
- **Otimização do Tema Mangá:** Desativamos o efeito de _bloom_ extremo (`blur de 100px`) nesse tema claro, o que eliminou travamentos brutais ("lag") ao tentar trocar de temas no modal.
- **Otimização de Fotos de Fundo:** A compressão de imagem foi aprimorada! Fotos enviadas agora são redimensionadas inteligentemente para 720p no formato WebP. 
  - Isso resolveu a lentidão (lag) excessiva no painel de Configurações.
  - Também resolveu o erro que impedia que fotos de fundo grandes fossem salvas corretamente.

### ✨ Novidades no Limpar DM
- **Redesign Completo:** A tela de Limpar DM (CL) foi totalmente redesenhada com um visual muito mais moderno, organizado e focado na usabilidade.
- **Fila de Usuários (Limpeza em Massa):** Agora é possível adicionar uma fila de múltiplos usuários para realizar a limpeza (dar CL) ao mesmo tempo!

### 🛠️ Correções (Bug Fixes)
- **Correção no Salvamento de Tema Personalizado:** Resolvido o problema no servidor que impedia a foto de fundo personalizada de ser salva.
- **Correção no Modal de Temas:** Resolvido o bug crítico de layout (`z-index` e `grid-rows`) que fazia o seletor de temas ficar bugado e se misturar com os botões e textos da dashboard que ficavam atrás. A rolagem agora funciona perfeitamente sem vazar elementos.

## [1.5.9] - 2026-05-14
### 🎨 Temas & Personalização (v1.5.9.3)
- **Novos Temas Exclusivos:**
    - **Panda 🐼:** Estética monocromática minimalista com paleta em tons de preto profundo e branco puro.
    - **Gatos 🐱:** Visual aconchegante com tons quentes de marrom e laranja (ginger).
- **Variantes de Fundo:**
    - **Hello Kitty:** Adicionada variante "Kitty Pattern" (hellokittybg4.png).
    - **Kuromi:** Adicionadas variantes "Midnight Style" (kuromi2.png) e "Dark Pastel" (kuromi3.png).
- **Preview de Temas:** O seletor de temas agora exibe uma miniatura (MiniPreview) com o papel de parede real do tema, facilitando a identificação visual.

### 🚀 UX & Sidebar (v1.5.9.3)
- **Reorganização da Sidebar:**
    - Novo agrupamento lógico: **Limpeza**, **Gestão de Conta**, **Controle de Call**, **Automação & Call** e **Monitoramento**.
    - Redução drástica da poluição visual e melhoria na categorização de ferramentas.
    - Atualização de ícones para maior clareza visual e ergonomia.
- **Correção: Listar Call:** Avatares dos membros agora são carregados corretamente conforme os dados do usuário, eliminando placeholders genéricos.
- **Insignias & Evolução:** Adicionado indicador de "Dias para Evoluir" (ex: 65d p/ evoluir) e preview visual da próxima insígnia de Nitro/Boost no Perfil.

### ✨ Redesign Premium (Glassmorphism v2)
- **Perfil:** Redesign completo com cards estatísticos, visualização de insígnias e layout responsivo premium.
- **Limpar DM:** 
    - Novo dashboard de progresso com métricas em tempo real.
    - Adicionado suporte para limpeza em grupos (DMs com até 10 membros).
    - Implementada aba de pesquisa para filtrar canais por Nome ou ID.
    - Padronização visual para Limpar Amigos, DMs Abertas, Package e Fechar DMs.
- **Sair de Servidores:** Novo dashboard de desvinculação com indicadores de risco e progresso detalhado.
- **Clonar Servidor:** Fluxo visual de clonagem "Origem → Destino" com componentes de seleção de servidor (`GuildPicker`) e monitoramento de sincronização.
- **Monitoramento Premium (v1.5.9.2):**
    - Redesign integral das páginas de Dashboard, Configuração, Sessão e Perfil de Usuário.
    - Implementação de Timeline de Eventos de alta fidelidade com indicadores de status dinâmicos.
    - Integração de `ChannelPicker` embedded para seleção simplificada de alvos.
    - Correções críticas de estabilidade e proteção de dados (Null-Safety) em todos os fluxos de monitoramento.
- **Backups & Visualizador de Chat (v1.5.9.2):**
    - Interface de backups completamente modernizada com sistema de busca e filtragem.
    - Visualizador de mensagens com fidelidade visual superior (estilo Discord Premium).
    - Novo **Lightbox de Mídias** com controles de zoom, navegação e download integrado.
    - Suporte aprimorado para visualização de mídias salvas localmente com indicadores visuais dedicados.
- **Analytics & Dashboards:**
    - Refatoração completa utilizando Recharts com gradientes e animações de entrada suaves.
    - Novos painéis estatísticos categorizados por área de atuação (Limpezas, Calls, Servidores, Conta).
    - Log histórico de atividades premium com visualização detalhada de parâmetros e durações.
- **Estética & UX:**
    - Ajuste global de contraste em estados "selecionados" de sidebars para garantir legibilidade máxima.
    - Padronização de cores: `Emerald` (Live), `Violet` (Atividade), `Red` (Interrupção), `Primary` (Foco).
    - Unificação de loadings (`Loader2`) e feedbacks de transição em toda a suíte.

### 🎨 UX — Pickers Embedded (v1.5.9.1)
- **Padrão Unificado de Seleção:** Todos os campos de ID (Canal, Servidor, Categoria) agora utilizam o padrão `embedded` com o botão `ChevronsUpDown` integrado dentro do próprio campo de input, seguindo o modelo do Limpar DM. Afetados: `Mutar Call`, `Ensurdecer Call`, `Listar Call`, `Elevador`, `Coleira`, `Proteger User`, `Privar Call`, `Farm Call`, `Clonar Servidor`, `Desconectar Call`, `Mover Call`.
- **Redesign: Mover Call:** Novo layout premium com separador visual animado entre Origem e Destino, screen de resultado com contadores e animação de sucesso.
- **Redesign: Desconectar Call:** Completamente refeito no padrão glassmorphism v1.5.9 com picker embedded, cards informativos e telas de sucesso/erro elaboradas.
- **GuildPicker & ChannelPicker:** Adicionada prop `embedded` em ambos os componentes. Visual do Popover atualizado para glassmorphism (`backdrop-blur`, `bg-card/90`, `rounded-2xl`).

### 🛠️ Estabilidade & Core
- **Correções Scraper/Privar/Analytics:** Resolvidos erros de `ReferenceError` (Loader2, Search, Plus) que causavam telas brancas em diversos módulos.
- **WebSocket:** Sincronização aprimorada de estados globais de tarefas (`Running Tasks`).
- **Null-Safety:** Implementação rigorosa de verificações de nulidade para evitar crashes em carregamentos assíncronos em Monitoramento e Backups.
- **Componentização:** Unificação dos estilos de cards, botões e animações (`home-fade-in`, `home-stagger`) em todo o sistema.

## Versão 1.5.7
- 🎉 **Grande Atualização de Marca:** Transição completa para GuihzzyClear.
- 🚀 **Performance:** Otimizações significativas no tempo de carregamento inicial.
- 🎨 **Interface:** Novo design do Dashboard e Menu Lateral.
- 🛠️ **Correções:** Resolvido problema crítico na inicialização do Discord RPC.
- 🔄 **Sistema:** Melhorias no fluxo de auto-atualização e notificações.

## Versão 1.5.6
- Ajustes menores na interface.
- Correção de bugs no Scanner de Tokens.
