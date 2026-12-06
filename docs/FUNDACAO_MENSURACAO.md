# Fundação da mensuração — revisão local

Implementada em `dev/fundacao-mensuracao`, sobre `0b7470a`. Sem commit, push ou deploy nesta etapa. Não instalaram-se SDKs, pixels, GTM ou conexões publicitárias. Hotmart/Wistia existentes permanecem inalterados; suas conexões não são bloqueadas pelo novo controle, conforme aviso exibido ao visitante.

## Preferências

O controle aparece em páginas públicas elegíveis, `/contratar` e `/privacidade`. Oferece caixas independentes de análise/publicidade, “Recusar opcionais”, “Salvar escolhas” e “Aceitar opcionais”. Nada vem marcado inicialmente. O botão “Preferências de privacidade” permite mudar a escolha posteriormente. As duas ações gerais têm o mesmo estilo; salvar permite aceitar apenas uma finalidade.

A preferência versionada fica em `localStorage.ct_measurement_consent_v1`, por até 180 dias. Sem decisão, não há persistência opcional de campanha nem eventos. A campanha de entrada pode ficar temporariamente em memória para não se perder enquanto a pessoa decide; recusa a descarta. A recusa de análise apaga somente o registro de mensuração da aba. Mudanças de preferência em outras abas são recebidas pelo evento `storage`; cada aba elimina seu registro ao receber revogação. Não apagamos sessões de acesso nem indicação. Armazenamento bloqueado não pode interromper o site; preferências podem funcionar somente em memória nesse caso.

A autorização de publicidade sozinha não habilita análise nem envia dados. Nesta fase, publicidade é uma preferência registrada, sem adaptador ativo. A política de privacidade foi atualizada para descrever esse estado, sem declarar controle sobre os terceiros antigos.

## UTMs

Formato deliberadamente restrito para evitar texto livre com informações pessoais ou médicas:

| Parâmetro | Valores aceitos |
|---|---|
| `utm_source` | `google`, `youtube`, `tiktok`, `instagram`, `facebook`, `hotmart`, `newsletter`, `direct` |
| `utm_medium` | `cpc`, `paid_social`, `paid_video`, `organic`, `email`, `referral`, `social` |
| `utm_campaign` | `cmp-` seguido de 1 a 10 dígitos |
| `utm_content` | `vid-` ou `cr-` seguido de 1 a 10 dígitos |
| `utm_term` | `kw-` seguido de 1 a 10 dígitos |

Fonte e mídia são obrigatórias para atribuição válida. Valores duplicados ou inválidos em qualquer UTM descartam o conjunto. Outros parâmetros são ignorados, nunca copiados. Não há coleta de URL bruta, hash, referrer, título, termos digitados, campos, CPF, email, telefone, tokens ou referência comercial. Códigos devem ter catálogo neutro fora do evento; não usar números de documento como códigos de campanhas.

Exemplo para testar:

`http://127.0.0.1:5174/?ref=0042&utm_source=youtube&utm_medium=paid_video&utm_campaign=cmp-123&utm_content=vid-45`

Após aceitar análise, ficam registrados primeiro e último contato válidos. Acesso direto ou UTM inválida não substitui a atribuição. O estado acompanha navegação React e reloads/full navigation na mesma aba. Há teto de 30 dias para atribuição, mas o armazenamento é `sessionStorage`: não promete lembrar campanhas após encerrar a aba ou em outro dispositivo. Nenhuma alteração nos cookies ou chaves `indicador_colab`, `referenciador_id`, `cod_colab` ou `cod_pai`.

## Eventos internos

Um único coordenador, `src/measurement/Measurement.tsx`, observa React Router. `src/measurement/core.ts` valida e registra o esquema fechado, sem rede e sem aceitar payload de formulário.

| Nome | Definição nesta fase |
|---|---|
| `site_visit` | Uma primeira página pública elegível, após consentimento, por sessão da aba. Entrada direta em contratação não conta como visita pública. |
| `public_page_view` | Navegação para página pública canônica elegível; evento preparado para futura medição de pageviews. |
| `offer_view` | Pelo menos 25% do bloco de planos visível por 1 segundo, na Home ou Coletivo. Não registra preço/plano/saúde. |
| `checkout_started` | Entrada na rota canônica `/contratar`, após consentimento. Mede acesso à etapa, não preenchimento nem envio; nenhum evento dispara em alias intermediário. |

Páginas canônicas: `home`, `collective`, `affiliate`, `videos`, `video`, `checkout`. Nos vídeos não copiamos slug, título, especialidade ou indicador; o criativo pode ser identificado pelo código neutro `utm_content`.

A chave de navegação do Router evita repetição por render, atualização de consentimento, query/hash na mesma entrada e dupla montagem. Redirecionamentos intermediários, páginas privadas, autenticação, cadastro de colaboradores, complementos e ferramentas não geram eventos. Voltar a uma entrada já medida no histórico não repete o evento. Reload da entrada inicial não repete contagem. Uma nova navegação pode gerar nova visualização; isso é distinto de visitante único.

Cada evento possui somente `name`, `at`, `page` e, opcionalmente, o snapshot validado da última campanha. Não há identificador de pessoa, colaborador ou cobrança. Registro limitado a 200 eventos e 500 chaves de deduplicação por aba: não é ledger financeiro nem garantia de deduplicação ilimitada. Não há backfill de eventos anteriores à autorização. Ao aceitar no meio da página, a página atual pode ser medida a partir desse momento.

## Consultar resultados agora

Os resultados são locais, por aba e navegador: ainda não existe painel central ou persistência no servidor. Com análise aceita, no DevTools → Application → Session Storage, consultar `ct_measurement_session_v1`. Para inspecionar no console:

```js
const medicao = JSON.parse(sessionStorage.getItem('ct_measurement_session_v1') || 'null');
console.table(medicao?.events || []);
console.log(medicao?.attribution);
```

Eventos e atribuição sobrevivem a reload na mesma aba, dentro dos limites. Recusar análise elimina esse histórico local. Sem consentimento ou só com publicidade aceita, a chave de eventos não existe. Não confundir a contagem local com audiência total, faturamento ou relatório de campanhas em produção.

## Integração futura GTM/GA4

A camada interna não escreve `dataLayer`, não chama `gtag` e não carrega scripts. Ela é o ponto único para um adaptador futuro, com allowlist explícita de páginas/eventos e checagem de consentimento. O journal local é diagnóstico: não deve ser reproduzido em massa para plataformas no futuro.

Escolher um proprietário das tags (GTM ou instalação direta), nunca ambos para a mesma tag. O adaptador de pageviews deverá consumir o coordenador canônico e desativar os disparos automáticos concorrentes de histórico/configuração. Eventos internos não são automaticamente autorizados para plataformas. SDKs que sobrevivem à transição para formulário/painel exigem isolamento e teste de rede antes de ativar. TikTok segue fora do escopo.

Ao introduzir fornecedores ou finalidades reais, revisar o texto e a versão do consentimento e solicitar nova escolha quando necessário; a preferência de publicidade desta fase não é uma autorização irrestrita para qualquer integração futura.

Cobrança gerada, formulário concluído, pagamento confirmado e relatórios agregados continuam pendentes das próximas fases. Não modificamos contratos existentes para anexar campanha; a correlação servidor-servidor e a idempotência de pagamentos precisam de desenho e autorização próprios. Não inferir pagamento pelo boleto, URL ou dashboard.

## Validação

Resultado em 30/10/2026: TypeScript e build aprovados; lint sem erros com os cinco avisos anteriores; 21 testes aprovados e 132 funções operacionais comparadas com o original. O navegador de mensuração passou, inclusive revogação entre duas abas, sem requests de GA4/GTM/TikTok. As duas suítes existentes de navegador também passaram com integrações simuladas. Inspeção visual do aviso em 390px aprovada, sem overflow. O build conserva o aviso conhecido de bundle acima de 500 kB.

Ambiente de revisão iniciado em `http://127.0.0.1:5174/` (a porta 5173 já estava ocupada). Usou-se o Chromium previamente instalado via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`; snapshots em `/private/tmp/consultoque-measurement` e `/private/tmp/consultoque-regressao-fase2`.

- `npm test`: suíte existente mais testes de consentimento, UTMs inválidas, deduplicação, preservação de indicação/sessões, expiração, revogação entre abas, storage indisponível e journal limitado.
- `npm run test:measurement:browser`: navegador com todas as origens externas bloqueadas; consentimento, navegação até contratação sem enviar formulário, oferta visível, revogação entre abas, exclusão de admin e layout móvel. Definir `TEST_BASE_URL=http://127.0.0.1:5174` quando usar a porta de revisão.
- `npm run test:browser`: regressão dos fluxos existentes com integrações simuladas; o primeiro cenário recusa opcionais antes de continuar.
- `npm run typecheck`, `npm run lint`, `npm run build` e revisão de diff.

A alteração pode ser revisada em dev antes de qualquer publicação. Não usar o dev manual para enviar formulários de teste: os endpoints financeiros reais continuam preservados.

## Etapa 1 — mensuração comercial pública

A implementação local usa o contêiner `GTM-MK38VGLW` e foi preparada para a propriedade GA4 `566569546`, fluxo `16456672184`, tag `G-ZLSJFYGTEY` da conta `417961236`. A seção acima descreve a fundação anterior. O aceite da fundação v1 fica sem efeito para o Google. A implantação usa a preferência `ct_measurement_consent_v2` e a escolha de análise expira em 180 dias.

A coleta fica limitada à Home, Coletivo, Seja Afiliado, vídeos promocionais conhecidos e páginas de parceiro confirmadas pelo resolvedor. O programa usa títulos e caminhos canônicos fixos, com `/play` para os vídeos e `/parceiro` para as páginas de parceiro. A saída para uma rota excluída encerra o documento que contém o GTM antes de montar a tela excluída. `/privacidade` mantém o controle de preferências sem telemetria. Recusa, revogação e expiração cortam a coleta. A passagem para a nova página preserva o endereço necessário às regras de negócio.

### Contrato de eventos

| Evento na dataLayer | Evento GA4 | Quando |
| --- | --- | --- |
| `ct_measurement_ready` | Configuração da Google tag | Uma vez por documento elegível após aceite. |
| `ct_page_view` | `page_view` | Uma vez ao entrar em uma página comercial canônica. Alias, troca de âncora e renderização repetida não geram outra exibição. |
| `ct_cta_impression` | `cta_impression` | Uma vez por CTA e visita à página após 25% do elemento permanecer visível por 1 s. |
| `ct_cta_click` | `cta_click` | Um evento por acionamento de CTA catalogado, incluindo teclado. |
| `ct_whatsapp_click` | `whatsapp_click` | Um evento por acionamento dos dois contatos públicos. |
| `ct_offer_view` | `offer_view` | Uma vez por oferta e visita à página, a partir da exposição de seu CTA em bloco comercial. Ofertas `individual`, `familiar`, `coletivo` e `seja_colaborador`. |
| `ct_video_start` e `ct_video_complete` | `video_start` e `video_complete` | Até uma vez por marco na visita ao player Wistia de `/play/:video` ou `/videoafiliados`, após aceite. |

Todos os eventos usam `page_id`, `page_location`, `page_title`, `page_referrer`, `acquisition_channel`, `campaign_source`, `campaign_medium`, `campaign_name` e `campaign_content`. CTAs usam, adicionalmente, `cta_id`, `section`, `position`, `purpose` e `offer`. Exposição de oferta usa `offer`. Eventos de vídeo usam `video_id`, que é um identificador do catálogo do player. Evitar mapear campos fora do contrato de cada evento, pois variáveis de eventos anteriores podem permanecer no modelo da dataLayer do GTM.

O código registra `pago`, `organico`, `email`, `social`, `referencia` ou `direto_ou_desconhecido`. Em caso de UTMs inválidas ou ausentes, só usa categorias controladas de origem. `VITE_CT_MARKETING_CAMPAIGNS` e `VITE_CT_MARKETING_CREATIVES` são listas de IDs aprovados, separadas por vírgulas, sem espaços obrigatórios. Por exemplo, `cmp-123` e `vid-45,cr-46`. Quando a lista está vazia ou o código é desconhecido, origem e meio permanecem disponíveis e o código específico é omitido. `utm_term`, identificadores de colaborador, URLs brutas, credenciais, mensagens, telefones e dados de formulário ficam fora dos eventos.

O catálogo completo dos CTAs e seus metadados está em [src/measurement/catalog.ts](../src/measurement/catalog.ts). Seus IDs são a chave estável para relatórios futuros. O número dos botões `home_rodape_whatsapp` e `coletivo_rodape_whatsapp` e seus links foram preservados sem mensagem inicial adicionada. O clique registra intenção de contato. Os botões autenticados de compartilhamento em Material Promocional seguem fora da coleta.

Os players Wistia com API JavaScript existente em Play e Vídeo de Afiliados já sinalizam início e fim. Os embeds em iframe na Home, no Coletivo e em Seja Afiliado permanecem como estão. O botão de reprodução do Coletivo é medido como CTA. Para medir início e fim nos demais embeds, validar a API e o tipo de embed com Wistia em etapa própria. Hotmart e Wistia continuam independentes do controle de análise.

### Configuração manual no GTM e no GA4

1. No fluxo web indicado, desativar Mensuração otimizada nesta etapa, incluindo mudanças no histórico, formulários, links de saída, pesquisa, downloads e vídeo. Conferir que nenhum Google tag avulso ou outra versão do contêiner esteja coletando os mesmos eventos.
2. No GTM, criar uma única **Google tag** de destino `G-ZLSJFYGTEY`, disparada somente no evento personalizado `ct_measurement_ready`. Definir `send_page_view=false`. Usar as variáveis sanitizadas `page_location`, `page_title` e `page_referrer` na configuração da tag e nos eventos. Manter Google Signals, user-provided data, conversões aprimoradas e publicidade desativados. Exigir `analytics_storage` nos disparos e conferir a sequência de inicialização no Preview.
3. Criar gatilhos exclusivos para os eventos da tabela e mapear os parâmetros por tipo. A tag de `page_view` deve responder apenas a `ct_page_view`. Aplicar as variáveis de campanha da tabela à atribuição e registrar as dimensões personalizadas de escopo de evento para `page_id`, `cta_id`, `section`, `position`, `purpose`, `offer`, `acquisition_channel` e `video_id` conforme necessário. Evitar gatilhos All Pages, History Change, Just Links, Form Submission e coleta de valores do DOM.
4. Verificar Tag Assistant, DebugView e a rede com dados sintéticos. Inspecionar os parâmetros das requisições efetivas antes de liberar a configuração. Testar aceite, recusa, revogação, URLs com CPF/e-mail/token, links com indicação, botão WhatsApp, navegação para contratação e ausência de duplicidade. O teste automatizado usa um contêiner simulado e não valida o workspace real do Google.

### Teste local e compatibilidade

Para homologar códigos sintéticos no build, executar `VITE_CT_MARKETING_CAMPAIGNS=cmp-123 VITE_CT_MARKETING_CREATIVES=vid-45 npm run build`. Com a prévia local ativa, rodar `TEST_BASE_URL=http://127.0.0.1:4173 TEST_EXPECT_CAMPAIGNS=1 npm run test:measurement:browser`. As requisições a GTM, n8n e outros terceiros são simuladas ou bloqueadas no teste. A base de produção verificada para a preparação isolada foi `3c72292`. A pasta de trabalho contém diferenças anteriores, inclusive comerciais, e não deve ser usada como pacote integral da etapa 1.

Resultado em 01/12/2026. Os 28 testes locais, a verificação das 130 funções operacionais, o typecheck, o lint do módulo de mensuração e o build passaram. A suíte Chromium de mensuração passou na pasta de trabalho e na cópia isolada da produção. A cópia manteve intactos a tabela de preços, o formulário, a construção da contratação e os serviços de referência e endpoints. O teste verificou os quatro tipos de oferta, os controles de consentimento, a privacidade do payload, cliques e impressões, a indicação normal e de parceiro, a exclusão da contratação e a deduplicação dos callbacks Wistia simulados.


## Integração isolada sobre d2b7fe2

A integração preserva os links originais de WhatsApp. O teste automatizado simula o contêiner: não verifica as tags nem as requisições reais do GTM/GA4. A configuração publicada deve ser inspecionada com Preview e rede, inclusive para URLs com dados sintéticos sensíveis, antes de qualquer ativação. Um script GTM executado na página tem acesso ao ambiente do navegador; a sanitização da dataLayer, por si só, não garante a ausência de coleta automática ou de envio por tags configuradas no contêiner.


## Origem Hotmart — extensão local

A fonte UTM `hotmart` é aceita seguindo as mesmas regras de consentimento e validação. Quando não há campanha válida, os hosts exatos `hotmart.com`, `www.hotmart.com`, `go.hotmart.com` e `pay.hotmart.com` são classificados como `hotmart / referral`; apenas o rótulo fixo é transmitido, sem URL de referência ou seus parâmetros. Uma campanha válida explícita mantém prioridade. Redirecionamentos podem ocultar a origem.

A validação local de Hotmart usou GTM simulado e serviços bloqueados; a homologação da origem Hotmart no GA4 real permanece pendente. O widget Hotmart e as regras comerciais não foram alterados.


## Homologação manual do GTM em Preview — relato do responsável

Em 05/12/2026, o responsável informou ter desativado os seis mecanismos de detecção automática de eventos e os recursos de dados fornecidos pelo usuário na configuração de Preview. Informou também que o `page_view` foi validado com parâmetros na URL e apresentou valores sanitizados.

Na transição Home → contratação, cinco requisições `collect` observadas pertenciam à Home, com URLs sanitizadas e sem referências comerciais. Não foram observadas novas requisições `collect` após entrar na contratação. O responsável também havia informado a recepção dos sete tipos de eventos pelo GA4 no Preview. Esses resultados são registro do relato de homologação manual; não foram reproduzidos nem inspecionados independentemente nesta atualização.

A homologação relatada refere-se ao Preview e não confirma publicação do contêiner nem correção da versão pública anteriormente auditada. A origem `hotmart / referral` ainda requer homologação no GA4 real.
