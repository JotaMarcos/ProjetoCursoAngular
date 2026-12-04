/** Termo do glossário: explicação curta e um exemplo do próprio Master Bareh. */
export interface GlossaryTerm {
  id: string;
  term: string;
  icon: string;
  meaning: string;
  example: string;
  /** Página do site onde o termo aparece, para ver na prática. */
  link?: { label: string; path: string };
}

export interface GlossarySection {
  id: string;
  title: string;
  intro: string;
  terms: GlossaryTerm[];
}

// Função em vez de constante: elevada (hoisting), disponível mesmo com os chunks de teste em outra ordem.
export function glossary(): GlossarySection[] {
  return [
    {
      id: 'usando-o-site',
      title: 'Usando o site',
      intro: 'Palavras que aparecem nas telas do Master Bareh.',
      terms: [
        { id: 'conta', term: 'Conta', icon: 'fa-user', meaning: 'Seu cadastro no site: nome, e-mail, nome de usuário e senha. Com ela, o site lembra dos seus cursos.', example: 'Em "Criar conta" você faz a sua, de graça.', link: { label: 'Criar conta', path: '/cadastro' } },
        { id: 'login', term: 'Entrar (login)', icon: 'fa-right-to-bracket', meaning: 'Mostrar ao site que você é você, com nome de usuário ou e-mail e a senha.', example: 'O botão "Entrar", no alto da tela.', link: { label: 'Entrar', path: '/login' } },
        { id: 'nome-de-usuario', term: 'Nome de usuário', icon: 'fa-at', meaning: 'Um apelido único, em letras minúsculas, que serve no lugar do e-mail na hora de entrar.', example: 'maria-souza' },
        { id: 'senha-forte', term: 'Senha forte', icon: 'fa-key', meaning: 'Uma senha longa e difícil de adivinhar. Uma frase curta que só você conhece costuma ser fácil de lembrar e difícil de descobrir.', example: 'O site pede pelo menos 12 caracteres e conta quantos faltam.' },
        { id: 'entrar-com-google', term: 'Entrar com Google, Microsoft ou GitHub', icon: 'fa-id-badge', meaning: 'Usar a conta que você já tem nesses serviços, sem criar senha nova. O site recebe só seu nome e e-mail, nunca a sua senha de lá.', example: 'Botões "Continuar com ..." na tela de entrada, quando disponíveis.', link: { label: 'Tela de entrada', path: '/login' } },
        { id: 'matricula', term: 'Matrícula', icon: 'fa-user-graduate', meaning: 'Inscrever-se em um curso. Aqui é gratuita e leva um clique.', example: '"Matricular-se gratuitamente", na página de cada curso.', link: { label: 'Ver os cursos', path: '/courses' } },
        { id: 'progresso', term: 'Progresso', icon: 'fa-bars-progress', meaning: 'Quanto do curso você já fez, de 0% a 100%. Em 100%, o curso fica concluído.', example: '"Registrar avanço", em Meus cursos.', link: { label: 'Meus cursos', path: '/my-courses' } },
        { id: 'painel', term: 'Painel', icon: 'fa-gauge', meaning: 'Uma tela de resumo, com números e atalhos para o que importa agora.', example: '"Meu painel" mostra onde você parou e sugere cursos.', link: { label: 'Meu painel', path: '/dashboard' } }
      ]
    },
    {
      id: 'tecnologia',
      title: 'Tecnologia em palavras simples',
      intro: 'Termos comuns para quem está começando a estudar programação, com exemplos deste site.',
      terms: [
        { id: 'front-end', term: 'Front-end', icon: 'fa-display', meaning: 'A parte que você vê e usa: telas, botões, textos e cores.', example: 'A vitrine de cursos que aparece no seu navegador.', link: { label: 'Vitrine de cursos', path: '/courses' } },
        { id: 'back-end', term: 'Back-end', icon: 'fa-server', meaning: 'A parte que trabalha nos bastidores: regras, segurança e conversa com o banco de dados.', example: 'Quando você se matricula, é o back-end que confere quem você é e grava a matrícula.' },
        { id: 'api', term: 'API', icon: 'fa-plug', meaning: 'Uma porta combinada para um programa pedir coisas a outro, sempre do mesmo jeito.', example: 'A vitrine pede a lista de cursos à API do Master Bareh.' },
        { id: 'http', term: 'HTTP', icon: 'fa-globe', meaning: 'As regras de conversa entre o navegador e os sites. Cada pedido tem um tipo: buscar (GET), enviar (POST), alterar ou apagar.', example: 'Abrir a vitrine faz um pedido GET; criar a conta, um POST.' },
        { id: 'json', term: 'JSON', icon: 'fa-code', meaning: 'Um jeito de escrever dados em texto, com nomes e valores, fácil para pessoas e programas lerem.', example: '{ "nome": "Finanças pessoais", "preco": 29.9 }' },
        { id: 'banco-de-dados', term: 'Banco de dados', icon: 'fa-database', meaning: 'O lugar organizado onde as informações ficam guardadas para não se perderem.', example: 'Cursos, contas e matrículas ficam em um banco de dados PostgreSQL.' },
        { id: 'autenticacao', term: 'Autenticação', icon: 'fa-lock', meaning: 'Confirmar quem você é antes de liberar o acesso, com senha ou com uma conta conhecida.', example: 'Sem entrar, ninguém vê os seus cursos.' },
        { id: 'criptografia', term: 'Criptografia', icon: 'fa-shield-halved', meaning: 'Embaralhar uma informação para que só quem tem a chave consiga ler.', example: 'Seu e-mail e seu nome ficam guardados embaralhados no banco de dados.' }
      ]
    }
  ];
}
