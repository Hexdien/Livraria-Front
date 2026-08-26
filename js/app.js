/* Acervo — CRUD de livros.
   A lista é renderizada como uma pilha de lombadas na estante. */

const el = {
  estante:    document.getElementById('estante'),
  contador:   document.getElementById('contador'),
  formNovo:   document.getElementById('form-novo'),
  campoNome:  document.getElementById('campo-nome'),
  campoBusca: document.getElementById('campo-busca'),
  vazio:      document.getElementById('estado-vazio'),
  semBusca:   document.getElementById('estado-busca'),
  alerta:     document.getElementById('alerta'),
  alertaTexto:document.getElementById('alerta-texto'),
  alertaRetry:document.getElementById('alerta-retry'),
  toast:      document.getElementById('toast'),
  endpoint:   document.getElementById('endpoint'),
};

let livros = [];          // tudo que veio da API
let busca = '';           // filtro aplicado em memória
let editandoId = null;    // lombada em modo de renomear
let confirmandoId = null; // lombada em modo de remover
const recemAdicionados = new Set();

/* ---------- aparência da lombada ---------- */

const ENCADERNACOES = 7;

// cor estável por id: o livro mantém sua encadernação entre recargas
const encadernacao = (id) => `var(--bind-${(Number(id) % ENCADERNACOES) + 1})`;

// livros com títulos maiores são mais grossos
const espessura = (nome) => `${Math.min(88, 58 + nome.length * 0.55)}px`;

const tombo = (id) => `Nº ${String(id).padStart(3, '0')}`;

/* ---------- utilidades ---------- */

const escapar = (texto) =>
  texto.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let timerToast;
function avisar(mensagem) {
  el.toast.textContent = mensagem;
  el.toast.classList.add('is-visible');
  clearTimeout(timerToast);
  timerToast = setTimeout(() => el.toast.classList.remove('is-visible'), 2600);
}

function mostrarAlerta(mensagem) {
  el.alertaTexto.textContent = mensagem;
  el.alerta.hidden = false;
}

const esconderAlerta = () => { el.alerta.hidden = true; };

/* Traduz a falha para uma instrução acionável. */
function relatar(erro) {
  if (erro.offline) {
    mostrarAlerta(`Sem conexão com a API. Confira se o servidor está rodando em ${API.BASE}.`);
  } else if (erro.status === 404) {
    mostrarAlerta('Esse título não existe mais no acervo. A estante foi recarregada.');
    carregar();
  } else {
    mostrarAlerta(`${erro.message} Tente novamente em instantes.`);
  }
}

/* ---------- renderização ---------- */

function render() {
  const termo = busca.trim().toLowerCase();
  const visiveis = termo
    ? livros.filter((l) => (l.nome || '').toLowerCase().includes(termo))
    : livros;

  el.estante.innerHTML = visiveis.map(lombada).join('');
  recemAdicionados.clear();

  el.vazio.hidden = livros.length > 0;
  el.semBusca.hidden = livros.length === 0 || visiveis.length > 0;

  const total = livros.length;
  el.contador.textContent =
    total === 0 ? 'estante vazia'
    : total === 1 ? '1 volume na estante'
    : `${total} volumes na estante`;

  if (editandoId !== null) {
    const campo = el.estante.querySelector('.spine__edit');
    if (campo) { campo.focus(); campo.select(); }
  }
}

function lombada(livro) {
  const { id, nome = '' } = livro;
  const estilo = `--bind: ${encadernacao(id)}; --thickness: ${espessura(nome)}`;
  const novo = recemAdicionados.has(id) ? ' spine--new' : '';

  if (id === editandoId) {
    return `
      <article class="spine" style="${estilo}" data-id="${id}">
        <span class="spine__call">${tombo(id)}</span>
        <input class="spine__edit" type="text" maxlength="120"
               value="${escapar(nome)}" aria-label="Novo nome do título">
        <div class="spine__actions">
          <button class="act" data-acao="salvar">Salvar</button>
          <button class="act" data-acao="cancelar">Cancelar</button>
        </div>
      </article>`;
  }

  if (id === confirmandoId) {
    return `
      <article class="spine is-confirming" style="${estilo}" data-id="${id}">
        <span class="spine__call">${tombo(id)}</span>
        <p class="spine__ask">Remover “${escapar(nome)}” do acervo?</p>
        <div class="spine__actions">
          <button class="act act--danger" data-acao="remover">Remover</button>
          <button class="act" data-acao="cancelar">Cancelar</button>
        </div>
      </article>`;
  }

  return `
    <article class="spine${novo}" style="${estilo}" data-id="${id}">
      <span class="spine__call">${tombo(id)}</span>
      <h2 class="spine__title">${escapar(nome)}</h2>
      <div class="spine__actions">
        <button class="act" data-acao="editar" aria-label="Renomear ${escapar(nome)}">Renomear</button>
        <button class="act act--danger" data-acao="confirmar" aria-label="Remover ${escapar(nome)}">Remover</button>
      </div>
    </article>`;
}

/* ---------- operações ---------- */

async function carregar() {
  el.estante.setAttribute('aria-busy', 'true');
  try {
    livros = (await API.listar()) || [];
    esconderAlerta();
    render();
  } catch (erro) {
    if (erro.offline) mostrarAlerta(`Sem conexão com a API. Confira se o servidor está rodando em ${API.BASE}.`);
    else mostrarAlerta(`${erro.message} Não foi possível carregar a estante.`);
  } finally {
    el.estante.setAttribute('aria-busy', 'false');
  }
}

async function adicionar(evento) {
  evento.preventDefault();
  const nome = el.campoNome.value.trim();
  if (!nome) return;

  const botao = el.formNovo.querySelector('button');
  botao.disabled = true;
  try {
    const criado = await API.criar(nome);
    if (criado) {
      livros.push(criado);
      recemAdicionados.add(criado.id);
    } else {
      await API.listar().then((l) => { livros = l || []; });
    }
    el.campoNome.value = '';
    busca = '';
    el.campoBusca.value = '';
    esconderAlerta();
    render();
    avisar('Título adicionado.');
    el.campoNome.focus();
  } catch (erro) {
    relatar(erro);
  } finally {
    botao.disabled = false;
  }
}

async function salvarEdicao(id, nome) {
  const limpo = nome.trim();
  const atual = livros.find((l) => l.id === id);

  if (!limpo || limpo === atual?.nome) { editandoId = null; render(); return; }

  try {
    const atualizado = await API.atualizar(id, limpo);
    const indice = livros.findIndex((l) => l.id === id);
    if (indice > -1) livros[indice] = atualizado || { id, nome: limpo };
    editandoId = null;
    esconderAlerta();
    render();
    avisar('Título renomeado.');
  } catch (erro) {
    editandoId = null;
    relatar(erro);
  }
}

async function remover(id) {
  try {
    await API.remover(id);
    livros = livros.filter((l) => l.id !== id);
    confirmandoId = null;
    esconderAlerta();
    render();
    avisar('Título removido.');
  } catch (erro) {
    confirmandoId = null;
    relatar(erro);
  }
}

/* ---------- eventos ---------- */

el.estante.addEventListener('click', (evento) => {
  const botao = evento.target.closest('[data-acao]');
  if (!botao) return;

  const artigo = botao.closest('.spine');
  const id = Number(artigo.dataset.id);

  switch (botao.dataset.acao) {
    case 'editar':
      editandoId = id; confirmandoId = null; render(); break;
    case 'confirmar':
      confirmandoId = id; editandoId = null; render(); break;
    case 'cancelar':
      editandoId = null; confirmandoId = null; render(); break;
    case 'salvar':
      salvarEdicao(id, artigo.querySelector('.spine__edit').value); break;
    case 'remover':
      remover(id); break;
  }
});

el.estante.addEventListener('keydown', (evento) => {
  if (!evento.target.classList.contains('spine__edit')) return;
  const id = Number(evento.target.closest('.spine').dataset.id);

  if (evento.key === 'Enter') {
    evento.preventDefault();
    salvarEdicao(id, evento.target.value);
  } else if (evento.key === 'Escape') {
    editandoId = null;
    render();
  }
});

el.formNovo.addEventListener('submit', adicionar);

el.campoBusca.addEventListener('input', (evento) => {
  busca = evento.target.value;
  render();
});

el.alertaRetry.addEventListener('click', carregar);

/* ---------- início ---------- */

el.endpoint.textContent = `${API.BASE}/livros`;
carregar();
