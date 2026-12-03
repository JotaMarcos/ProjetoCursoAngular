// Contrato de /api/auth/me e /api/users.
export type Role = 'admin' | 'editor' | 'student';

export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  /** Conta de demonstração: aluno com perfil e senha fixos. */
  demo: boolean;
}

export type ProviderId = 'google' | 'microsoft' | 'github';

/** O que a tela de entrada oferece (GET /api/auth/options). */
export interface AuthOptions {
  registration: boolean;
  demo: boolean;
  /** Só os configurados na API; vazio esconde a seção. */
  providers: ProviderId[];
}

export interface Registration {
  name: string;
  username: string;
  email: string;
  password: string;
}

/** Mesmas regras da API: o front só antecipa o aviso; quem decide é o servidor. */
export const PASSWORD_MIN_LENGTH = 12;
export const USERNAME_PATTERN = '[a-z0-9](?:[a-z0-9\\-]{1,38}[a-z0-9])';

// Funções em vez de constantes: declarações de função são elevadas (hoisting) e ficam
// disponíveis mesmo quando os chunks do bundle de testes carregam em outra ordem.
export function roleLabel(role: Role): string {
  switch (role) {
    case 'admin': return 'Administrador';
    case 'editor': return 'Editor';
    default: return 'Aluno';
  }
}

/** Sugestão de nome de usuário a partir do nome: "João da Silva" vira "joao-da-silva". */
export function suggestUsername(source: string): string {
  return source
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/, '');
}

/** Primeiro nome, para saudar sem ocupar a barra de navegação inteira. */
export function firstName(user: Pick<User, 'name' | 'username'>): string {
  return user.name.trim().split(/\s+/)[0] || user.username;
}

/** Motivo devolvido pela API em /login?erro=... depois de voltar do provedor. */
export function externalLoginMessage(code: string | null): string {
  switch (code) {
    case null: return '';
    case 'cancelado': return 'A entrada foi cancelada no provedor. Você pode tentar de novo ou usar e-mail e senha.';
    case 'expirado': return 'A tentativa de entrada expirou. Clique de novo no botão do provedor.';
    case 'email-nao-verificado': return 'O provedor não confirmou o seu e-mail. Confirme o e-mail na conta do provedor ou crie a conta com e-mail e senha.';
    case 'conta-da-equipe': return 'Este e-mail é de uma conta da equipe, que entra só com usuário e senha.';
    case 'conta-desativada': return 'Esta conta está desativada. Fale com a administração do site.';
    case 'muitas-tentativas': return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.';
    default: return 'Não foi possível entrar pelo provedor agora. Tente de novo em instantes ou use e-mail e senha.';
  }
}