# GuihzzyClear - Release Notes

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
