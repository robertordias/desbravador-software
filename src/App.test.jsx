import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import App from './App.jsx'

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}))

vi.mock('axios', () => ({
  default: {
    create: () => ({ get: getMock }),
    isCancel: () => false,
  },
}))

it('Exibir usuário do github', async () => {
  getMock.mockResolvedValueOnce({
      data: {
        login: 'robertordias',
        name: 'Roberto Dias',
        avatar_url: 'avatar.png',
        html_url: 'https://github.com/robertordias',
        followers: 10,
        following: 5,
        public_repos: 1,
      },
    })
    .mockResolvedValueOnce({
      data: [{
        id: 1,
        name: 'Teste',
        owner: { login: 'robertordias' },
        stargazers_count: 50,
        updated_at: '2026-01-01',
      }],
    })

  render(
    <MemoryRouter initialEntries={['/?usuario=robertordias']}>
      <App />
    </MemoryRouter>,
  )

  expect(await screen.findByText('Roberto Dias')).toBeInTheDocument()
  expect(screen.getByText('Teste')).toBeInTheDocument()
})
