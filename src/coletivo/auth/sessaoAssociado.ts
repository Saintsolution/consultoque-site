const CHAVE_SESSAO = 'associado_sessao';
const CHAVE_TOKEN = 'associado_token_sessao';
const CHAVE_AVISO = 'associado_sessao_encerrada';

export const AVISO_SESSAO_ENCERRADA =
  'Sua sessão foi encerrada por segurança. Entre novamente para continuar.';

export type SessaoAssociado = {
  token_sessao: string;
  token_expira?: string;
  tipo_usuario?: string;
  cpf_assoc?: string;
  nome_assoc?: string;
  email_assoc?: string;
};

export function salvarSessaoAssociado(sessao: SessaoAssociado) {
  sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
  sessionStorage.removeItem(CHAVE_TOKEN);
  sessionStorage.removeItem(CHAVE_AVISO);
}

export function lerSessaoAssociado(): SessaoAssociado | null {
  try {
    const salva = sessionStorage.getItem(CHAVE_SESSAO);
    const dados = salva ? (JSON.parse(salva) as SessaoAssociado | null) : null;
    const token = dados?.token_sessao || sessionStorage.getItem(CHAVE_TOKEN);
    if (typeof token !== 'string' || !token.trim()) return null;

    return { ...dados, token_sessao: token.trim() };
  } catch {
    return null;
  }
}

export function limparSessaoAssociado(exibirAviso: boolean) {
  sessionStorage.removeItem(CHAVE_SESSAO);
  sessionStorage.removeItem(CHAVE_TOKEN);
  if (exibirAviso) sessionStorage.setItem(CHAVE_AVISO, '1');
}

export function consumirAvisoSessaoAssociado() {
  const exibir = sessionStorage.getItem(CHAVE_AVISO) === '1';
  sessionStorage.removeItem(CHAVE_AVISO);
  return exibir;
}

export function expiraEm(sessao: SessaoAssociado) {
  const prazo = Date.parse(sessao.token_expira ?? '');
  return Number.isFinite(prazo) ? prazo : null;
}

export function desempacotarRespostaAssociado(payload: unknown): unknown {
  const primeiro = Array.isArray(payload) ? payload[0] : payload;
  return primeiro && typeof primeiro === 'object' && 'json' in primeiro
    ? primeiro.json
    : primeiro;
}

export async function respostaDeSessaoInvalida(response: Response, aceitaCodigoNumerico: boolean) {
  if (response.status === 401) return true;

  const payload: unknown = await response.clone().json().catch(() => null);
  const dados = desempacotarRespostaAssociado(payload);

  // Os Respond to Webhook legados de inclusão e exclusão podem trazer só o status no corpo.
  if (aceitaCodigoNumerico && dados === 401) return true;
  return Boolean(dados && typeof dados === 'object' &&
    ('codigo' in dados && dados.codigo === 'SESSAO_INVALIDA'));
}
