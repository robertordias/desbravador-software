import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Route, Routes, useParams, useSearchParams } from 'react-router-dom'
import { getApiErrorMessage, getRepository, getUserWithRepos } from './github.js'

const sortOptions = {
  stars: { label: 'Mais estrelas', compare: (a, b) => b.stargazers_count - a.stargazers_count },
  name: { label: 'Nome (A–Z)', compare: (a, b) => a.name.localeCompare(b.name) },
  updated: { label: 'Atualizados recentemente', compare: (a, b) => new Date(b.updated_at) - new Date(a.updated_at) },
}

function Layout({ children }) {
  return (
    <>
      <nav className="navbar navbar-dark bg-dark shadow-sm">
        <div className="container">
          <Link className="navbar-brand fw-semibold" to="/" aria-label="Desbravador — página inicial">
            Desbravador
          </Link>
        </div>
      </nav>
      <main className="container py-4 py-md-5">{children}</main>
    </>
  )
}

function Loading({ label = 'Consultando...' }) {
  return (
    <div className="d-flex align-items-center gap-2 py-5 justify-content-center" role="status">
      <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

function ErrorAlert({ message }) {
  return message ? <div className="alert alert-danger" role="alert">{message}</div> : null
}

function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const searchedUser = searchParams.get('usuario') || ''
  const [query, setQuery] = useState(searchedUser)
  const [data, setData] = useState(null)
  const [status, setStatus] = useState(searchedUser ? 'loading' : 'initial')
  const [error, setError] = useState('')
  const [sortBy, setSortBy] = useState('stars')
  const inputRef = useRef(null)

  useEffect(() => {
    setQuery(searchedUser)
    if (!searchedUser) {
      setData(null)
      setStatus('initial')
      return
    }

    const controller = new AbortController()
    setStatus('loading')
    setError('')
    getUserWithRepos(searchedUser, controller.signal)
      .then((result) => {
        setData(result)
        setStatus('success')
      })
      .catch((requestError) => {
        const message = getApiErrorMessage(requestError)
        if (message) {
          setData(null)
          setError(message)
          setStatus('error')
          inputRef.current?.focus()
        }
      })

    return () => controller.abort()
  }, [searchedUser])

  const sortedRepos = useMemo(
    () => data ? [...data.repos].sort(sortOptions[sortBy].compare) : [],
    [data, sortBy],
  )

  function handleSubmit(event) {
    event.preventDefault()
    const username = query.trim().replace(/^@/, '')
    if (username) setSearchParams({ usuario: username })
  }

  return (
    <>
      <section className="text-center mx-auto mb-4 hero">
        <h1 className="display-6 fw-bold">Desbravando o Github</h1>
        <p className="lead text-secondary">Encontre os maiores desafios técnicos de cada usuário.</p>
        <form className="input-group input-group-lg mx-auto" onSubmit={handleSubmit} role="search">
          <span className="input-group-text" aria-hidden="true">@</span>
          <input
            ref={inputRef}
            className="form-control"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="usuário"
            aria-label="Usuário"
            autoComplete="off"
            required
          />
          <button className="btn btn-primary px-md-4" type="submit" disabled={status === 'loading'}>Buscar</button>
        </form>
      </section>

      <ErrorAlert message={error} />
      {status === 'loading' && <Loading />}
      {status === 'success' && data && (
        <>
          <UserCard user={data.user} />
          <section className="mt-4" aria-labelledby="repos-title">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
              <div>
                <h2 className="h4 mb-0" id="repos-title">Repositórios</h2>
                <span className="text-secondary small">{sortedRepos?.length} encontrados</span>
              </div>
              <select className="form-select sort-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Ordenar">
                {Object.entries(sortOptions).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
              </select>
            </div>
            {sortedRepos?.length ? (
              <div className="row g-3">
                {sortedRepos.map((repo) => <RepositoryCard key={repo.id} repo={repo} />)}
              </div>
            ) : <div className="alert alert-light border">Este usuário ainda não possui repositórios públicos.</div>}
          </section>
        </>
      )}
    </>
  )
}

function UserCard({ user }) {
  return (
    <section className="card shadow-sm" aria-labelledby="profile-name">
      <div className="card-body p-4 d-flex flex-column flex-md-row gap-4 align-items-md-center">
        <img className="avatar rounded-circle" src={user.avatar_url} alt={`Avatar de ${user.login}`} width="112" height="112" />

        <div className="flex-grow-1 min-width-0">
          <h2 className="h3 mb-1 text-break" id="profile-name">{user.name || user.login}</h2>
          <a href={user.html_url} target="_blank" rel="noreferrer" className="text-secondary text-decoration-none">@{user.login}</a>
          {user.bio && <p className="mt-3 mb-2">{user.bio}</p>}
          <div className="d-flex flex-wrap gap-3 small">
            <span><strong>{user.followers.toLocaleString('pt-BR')}</strong> seguidores</span>
            <span><strong>{user.following.toLocaleString('pt-BR')}</strong> seguindo</span>
            <span>{user.email || 'E-mail não informado'}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function RepositoryCard({ repo }) {
  return (
    <div className="col-12 col-lg-6">
      <article className="card h-100 repo-card">
        <div className="card-body d-flex flex-column">
          <div className="d-flex justify-content-between gap-3">
            <h3 className="h5 text-break"><Link className="stretched-link text-decoration-none" to={`/repos/${repo.owner.login}/${repo.name}`}>{repo.name}</Link></h3>
            <span className="text-nowrap" title="Estrelas">★ {repo.stargazers_count.toLocaleString('pt-BR')}</span>
          </div>
          <p className="text-secondary flex-grow-1">{repo.description || 'Sem descrição.'}</p>
          <small className="text-secondary">{repo.language || 'Linguagem não informada'}</small>
        </div>
      </article>
    </div>
  )
}

function RepositoryPage() {
  const { owner, repository } = useParams()
  const [repo, setRepo] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getRepository(owner, repository, controller.signal)
      .then(setRepo)
      .catch((requestError) => setError(getApiErrorMessage(requestError)))
    return () => controller.abort()
  }, [owner, repository])

  return (
    <>
      <Link className="btn btn-link ps-0 mb-3 text-decoration-none" to={`/?usuario=${encodeURIComponent(owner)}`}>Voltar aos repositórios</Link>
      <ErrorAlert message={error} />
      {!repo && !error && <Loading label="Carregando repositório…" />}
      {repo && (
        <article className="card shadow-sm">
          <div className="card-body p-4 p-md-5">
            <span className="badge text-bg-light border mb-3">{repo.visibility === 'public' ? 'Público' : repo.visibility}</span>
            <h1 className="display-6 text-break">{repo.name}</h1>
            <p className="lead text-secondary">{repo.description || 'Este repositório não possui descrição.'}</p>
            <div className="d-flex flex-wrap gap-3 my-4">
              <span className="badge text-bg-dark fs-6">★ {repo.stargazers_count.toLocaleString('pt-BR')} estrelas</span>
              <span className="badge text-bg-secondary fs-6">{repo.language || 'Linguagem não informada'}</span>
            </div>
            <a className="btn btn-primary" href={repo.html_url} target="_blank" rel="noopener noreferrer">Abrir no GitHub <span aria-hidden="true">↗</span></a>
          </div>
        </article>
      )}
    </>
  )
}

function NotFoundPage() {
  return <div className="text-center py-5"><h1 className="display-5">Página não encontrada</h1><Link to="/">Voltar ao início</Link></div>
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/repos/:owner/:repository" element={<RepositoryPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  )
}
