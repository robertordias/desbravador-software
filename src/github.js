import axios from 'axios'

const github = axios.create({
  baseURL: 'https://api.github.com',
  timeout: 10000,
  headers: { Accept: 'application/vnd.github+json' },
})

export async function getUserWithRepos(username, signal) {
  const safeUsername = encodeURIComponent(username.trim())
  const [userResponse, firstReposResponse] = await Promise.all([
    github.get(`/users/${safeUsername}`, { signal }),
    github.get(`/users/${safeUsername}/repos`, {
      params: { per_page: 100, page: 1, type: 'owner' },
      signal,
    }),
  ])

  const repos = [...firstReposResponse.data]
  let page = 2

  while (repos.length < userResponse.data.public_repos && repos.length % 100 === 0) {
    const response = await github.get(`/users/${safeUsername}/repos`, {
      params: { per_page: 100, page, type: 'owner' },
      signal,
    })
    repos.push(...response.data)
    if (response.data.length < 100) break
    page += 1
  }

  return { user: userResponse.data, repos }
}

export async function getRepository(owner, repository, signal) {
  const response = await github.get(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`,
    { signal },
  )
  return response.data
}

export function getApiErrorMessage(error) {
  if (axios.isCancel(error)) return ''
  if (error.response?.status === 404) return 'Não encontramos esse usuário.'
  if (error.response?.status === 403) return 'O limite de consultas do GitHub foi atingido. Tente novamente mais tarde.'
  return 'Não foi possível consultar o GitHub. Verifique sua conexão e tente novamente.'
}
