import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // 所有接口返回模拟数据，不访问真实后端。
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url())
    const method = route.request().method()

    if (url.pathname === '/api/companies' && method === 'GET') {
      await route.fulfill({
        json: [
          {
            id: 1,
            name: 'Test Nordic Company',
            domain: 'test-company.example',
            market: 'Sweden',
            industry: 'Software',
            stage: 'Qualified',
            score: 75,
            follow_up: false,
            description: 'A test company.',
            fit_reason: 'A test rationale.',
            source_url: 'https://example.com/source',
          },
        ],
      })
      return
    }

    if (url.pathname === '/api/prospects' && method === 'GET') {
      await route.fulfill({ json: [] })
      return
    }

    if (url.pathname === '/api/auth/me' && method === 'GET') {
      await route.fulfill({
        status: 401,
        json: { detail: 'Not logged in.' },
      })
      return
    }

    if (url.pathname === '/api/auth/login' && method === 'POST') {
      await route.fulfill({
        json: {
          id: 1,
          email: 'test@example.com',
        },
      })
      return
    }

    if (
      url.pathname === '/api/discovery/jobs' &&
      method === 'POST'
    ) {
      await route.fulfill({
        status: 202,
        json: {
          id: '11111111-1111-4111-8111-111111111111',
          status: 'queued',
        },
      })
      return
    }

    if (
      url.pathname.endsWith('/drafts') ||
      url.pathname.endsWith('/pipeline')
    ) {
      await route.fulfill({ json: [] })
      return
    }

    await route.fulfill({
      status: 500,
      json: { detail: 'Unexpected test request.' },
    })
  })
})


test('successful login opens the search page', async ({ page }) => {
  await page.goto('/account')

  await page.getByLabel('Email').fill('test@example.com')
  await page
    .getByLabel('Password — at least 10 characters')
    .fill('test-password-123')

  await page.getByRole('button', { name: 'Log in' }).click()

  await expect(page).toHaveURL(/\/discover$/)
  await expect(page.getByRole('heading', { name: 'Discover' })).toBeVisible()
})

test('sign up requests an email verification link', async ({ page }) => {
  await page.route('**/api/auth/email/status', route => route.fulfill({ json: { enabled: true } }))
  await page.route('**/api/auth/email/register', route => route.fulfill({ json: { message: 'Check your email.' } }))
  await page.goto('/account')
  await page.getByRole('button', { name: 'Create an account' }).click()
  await page.getByLabel('Email').fill('test@example.com')
  await page.getByLabel('Password — at least 10 characters').fill('test-password-123')
  await expect(page.getByText('Choose a password now', { exact: false })).toBeVisible()
  const request = page.waitForRequest(request => request.url().endsWith('/api/auth/email/register') && request.method() === 'POST')
  await page.getByRole('button', { name: 'Sign up' }).click()
  expect((await request).postDataJSON()).toEqual({ email: 'test@example.com', password: 'test-password-123' })
  await expect(page.getByText('Check your email.')).toBeVisible()
})

test('failed login stays on the account page', async ({ page }) => {
  await page.route('**/api/auth/login', route => route.fulfill({ status: 401, json: { detail: 'Invalid credentials.' } }))
  await page.goto('/account')
  await page.getByLabel('Email').fill('test@example.com')
  await page.getByLabel('Password — at least 10 characters').fill('wrong-password')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.getByText('Invalid credentials.')).toBeVisible()
})

test('short passwords receive a clear message without a login request', async ({ page }) => {
  let loginRequests = 0
  await page.route('**/api/auth/login', async route => { loginRequests++; await route.fulfill({ json: {} }) })
  await page.goto('/account')
  await page.getByLabel('Email').fill('test@example.com')
  await page.getByLabel('Password — at least 10 characters').fill('short')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByText('Please enter a password of at least 10 characters.')).toBeVisible()
  expect(loginRequests).toBe(0)
})

test('non-JSON rate limit response gives a useful message', async ({ page }) => {
  await page.route('**/api/auth/login', route => route.fulfill({ status: 429, contentType: 'text/html', body: 'Too many requests' }))
  await page.goto('/account')
  await page.getByLabel('Email').fill('test@example.com')
  await page.getByLabel('Password — at least 10 characters').fill('test-password-123')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByText('Too many requests. Please wait a moment and try again.')).toBeVisible()
})

test('login reads values filled without input events', async ({ page }) => {
  await page.goto('/account')
  for (const [label, value] of [['Email', 'test@example.com'], ['Password — at least 10 characters', 'test-password-123']]) {
    await page.getByLabel(label).evaluate((element, filled) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(element, filled)
    }, value)
  }
  const request = page.waitForRequest(request => request.url().endsWith('/api/auth/login') && request.method() === 'POST')
  await page.getByRole('button', { name: 'Log in' }).click()
  expect((await request).postDataJSON()).toEqual({ email: 'test@example.com', password: 'test-password-123' })
  await expect(page).toHaveURL(/\/discover$/)
})


test('prospect list opens a company detail page', async ({ page }) => {
  await page.goto('/prospects')

  await expect(page.getByRole('columnheader', { name: 'Industry' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Follow-up' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'View source' })).toHaveAttribute('href', 'https://example.com/source')

  await page
    .getByRole('link', { name: /Test Nordic Company/ })
    .click()

  await expect(
    page.getByRole('heading', { name: 'Test Nordic Company' }),
  ).toBeVisible()

  await expect(
    page.getByRole('heading', { name: 'Email drafts' }),
  ).toBeVisible()

  await expect(
    page.getByRole('heading', { name: 'Sales progress' }),
  ).toBeVisible()
})


test('discover submits a real web search without a source selector', async ({ page }) => {
  await page.goto('/discover')
  await expect(page.getByText('Demo companies')).toHaveCount(0)
  await expect(page.getByLabel('Source')).toHaveCount(0)
  await page.getByLabel('Company or industry').fill('fintech')
  await page.getByLabel('Market').selectOption({ label: 'China' })
  const request = page.waitForRequest(request => request.url().endsWith('/api/discovery/jobs') && request.method() === 'POST')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  expect((await request).postDataJSON()).toMatchObject({ source: 'direct', keyword: 'fintech', market: 'China' })
})

test('old batch search link opens discover', async ({ page }) => {
  await page.goto('/batch-search')
  await expect(page).toHaveURL(/\/discover$/)
  await expect(page.getByRole('heading', { name: 'Discover' })).toBeVisible()
})

test('old database companies link opens prospects', async ({ page }) => {
  await page.goto('/database-companies')
  await expect(page).toHaveURL(/\/prospects$/)
  await expect(page.getByRole('heading', { name: 'Prospects' })).toBeVisible()
})

test('language selection persists and stage filters retain their values', async ({ page }) => {
  await page.goto('/prospects')
  await expect(page.getByText('Test Nordic Company')).toBeVisible()
  await page.getByLabel('Language / 语言').selectOption('zh')
  await expect(page.getByRole('heading', { name: '潜在客户' })).toBeVisible()
  await page.getByLabel('销售阶段').selectOption('Qualified')
  await expect(page.getByText('Test Nordic Company')).toBeVisible()
  await page.getByLabel('销售阶段').selectOption('Contacted')
  await expect(page.getByText('Test Nordic Company')).not.toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '潜在客户' })).toBeVisible()
  await expect(page.getByLabel('销售阶段')).toHaveValue('Contacted')
})
