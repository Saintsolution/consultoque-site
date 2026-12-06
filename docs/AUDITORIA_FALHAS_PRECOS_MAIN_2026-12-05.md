# Registro de falhas de testes de preços preexistentes na main

Base comparada: origin/main d2b7fe2330602abc4ecfdcb6723fdcb66ef3ad14. As duas falhas foram reproduzidas tanto na base isolada sem mensuração quanto na cópia com mensuração. A suíte com mensuração teve 26 de 28 testes aprovados; as 130 verificações de funções operacionais passaram. Nenhuma regra comercial foi alterada nesta auditoria.

1. `parceiro reaproveita 30/60 sem alterar o limiar coletivo nem o cálculo padrão` (`tests/unificacao.test.ts`): para dez titulares individuais de parceiro, o teste espera R$ 300 e o cálculo da base retorna R$ 270.
2. `prévia do complemento usa modalidade contratual com composições de 1, 9, 10 e 11` (mesmo arquivo): na composição correspondente, o teste também espera R$ 300 e recebe R$ 270.

A política comercial da base aplica a faixa de dez titulares também para parceiro. Estes resultados demonstram divergência entre testes e implementação; não determinam por si só qual regra comercial está correta. Validar a regra vigente e, em etapa própria, decidir se é necessário ajustar expectativas, implementação ou ambos. Não alterar o cálculo para fazer o teste passar sem confirmar a regra aprovada.
