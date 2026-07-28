# Desbravador

Aplicação client-side para buscar usuários do GitHub, visualizar seus dados públicos e explorar repositórios ordenados por popularidade.

## Executar os comandos abaixo para aplicação local

Requer Node.js 18+

```bash
npm install
npm run dev
```

## Testes

Para executar o teste automatizado:

```bash
npm test
```


## Funcionalidades

- Busca de usuário preservada na URL (`?usuario=...`)
- Perfil com avatar, bio, e-mail, seguidores e seguindo
- Repositórios públicos paginados, inicialmente ordenados por estrelas
- Ordenação por estrelas, nome ou atualização recente.
- Estados de carregamento, vazio e erro, incluindo limite da API
