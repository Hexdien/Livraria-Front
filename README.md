# Acervo — front-end da API de livros

Front-end em HTML, CSS e JavaScript puro para o CRUD de `Livro` da API
Spring Boot em `evolution-track/Java/aula senai/projetin`.

## Como rodar

**1. Suba a API** (porta 8080):

```bash
cd "evolution-track/Java/aula senai/projetin"
./mvnw spring-boot:run
```

**2. Sirva o front** em qualquer servidor estático:

```bash
python3 -m http.server 5500
```

Abra <http://localhost:5500>.

> Abrir o `index.html` direto pelo `file://` não funciona — o navegador
> recusa as chamadas à API a partir de uma origem nula.

## Apontar para outra porta

Por padrão o front fala com `http://localhost:8080`. Para mudar sem editar
código, passe o endereço na URL:

```
http://localhost:5500/?api=http://localhost:9090
```

## Estrutura

```
index.html      marcação da página
css/style.css   design (paleta, tipografia, a estante)
js/api.js       chamadas HTTP à API
js/app.js       estado, renderização e eventos
```

## Operações

| Ação      | Chamada                |
|-----------|------------------------|
| Listar    | `GET /livros`          |
| Adicionar | `POST /livros`         |
| Renomear  | `PUT /livros/{id}`     |
| Remover   | `DELETE /livros/{id}`  |

A busca filtra em memória — a API não tem endpoint de pesquisa.

## Nota

O banco é H2 em memória: os títulos somem quando a API é reiniciada.
