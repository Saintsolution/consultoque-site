# Preparação da mensuração — 05/12/2026

Base: `origin/main` d2b7fe2330602abc4ecfdcb6723fdcb66ef3ad14. Preparação isolada; nenhuma alteração de workflow n8n, endpoints, preços, pagamentos, comissões ou widget legado Hotmart.

O contêiner público GTM-MK38VGLW retornou recurso versão 2. Em ensaio local sem Preview, o script público real foi executado com as saídas externas bloqueadas. Os dois envios de page_view interceptados não continham CPF ou referência sintéticos; para UTM válida os campos observados foram cs=hotmart, cm=referral e acquisition_channel=referencia. Na contratação, o novo documento não carregou GTM nem dataLayer e não houve requisição collect observada no intervalo testado. Não se trata de comprovação de entrega real ao GA4 nem de validação após deploy.

Pendências conhecidas: o widget Hotmart continua global e sua finalidade e dependências comerciais permanecem em avaliação; o script real não pôde ser analisado por bloqueio regional. Os testes de preços de parceiro e complemento apresentam duas falhas reproduzidas também na base original, conforme AUDITORIA_FALHAS_PRECOS_MAIN_2026-12-05.md; não houve alteração das regras para corrigir as expectativas.

Pré-condição de publicação: identificar no Netlify correto o site consultoque.com.br, deploy de produção vigente e procedimento efetivo de restauração; conferir novamente a main remota e a configuração de deploy automático imediatamente antes de qualquer push ou deploy. A conta Netlify disponível durante a preparação não retornou o site ConsulToque. Não tratar este registro como confirmação de publicação.
