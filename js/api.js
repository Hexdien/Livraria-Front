/* Camada de acesso à API Spring Boot (projetin).
   Para apontar para outro endereço, use ?api=http://host:porta na URL
   ou edite BASE abaixo. */

const API = (() => {
  const parametro = new URLSearchParams(location.search).get('api');
  const BASE = (parametro || 'http://localhost:8080').replace(/\/+$/, '');
  const LIVROS = `${BASE}/livros`;

  class ErroApi extends Error {
    constructor(mensagem, status) {
      super(mensagem);
      this.status = status;
      this.offline = status === 0;
    }
  }

  async function requisitar(url, opcoes = {}) {
    let resposta;
    try {
      resposta = await fetch(url, opcoes);
    } catch {
      throw new ErroApi('Sem conexão com a API.', 0);
    }

    if (!resposta.ok) {
      throw new ErroApi(`A API respondeu ${resposta.status}.`, resposta.status);
    }
    if (resposta.status === 204) return null;

    const texto = await resposta.text();
    return texto ? JSON.parse(texto) : null;
  }

  const comCorpo = (metodo, dados) => ({
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });

  return {
    BASE,
    ErroApi,
    listar:   ()          => requisitar(LIVROS),
    criar:    (nome)      => requisitar(LIVROS, comCorpo('POST', { nome })),
    atualizar:(id, nome)  => requisitar(`${LIVROS}/${id}`, comCorpo('PUT', { nome })),
    remover:  (id)        => requisitar(`${LIVROS}/${id}`, { method: 'DELETE' }),
  };
})();
