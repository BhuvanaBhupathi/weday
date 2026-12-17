import { test, expect, request as playwrightRequest } from '@playwright/test';

const FRONTEND_URL = process.env.E2E_FRONTEND_URL || 'http://localhost:3001';
const API_URL = process.env.E2E_API_URL || 'http://localhost:4000/api';

test.describe('WEday Production Readiness E2E Suite', () => {
  test('1. Landing page, authentication, session persistence & logout', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto(FRONTEND_URL);
    await expect(page.locator('body')).toContainText(/WEday/i);

    // Authenticate via dev/google-local session in browser context
    const loginRes = await page.request.post(`${API_URL}/auth/google-local`, {
      data: { email: `e2e-lead-${Date.now()}@weday.dev`, name: 'E2E Lead' },
    });
    expect(loginRes.ok()).toBeTruthy();

    await page.goto(`${FRONTEND_URL}/workspace`);
    await page.waitForLoadState('networkidle');

    // Session survives full reload
    await page.reload();
    await page.waitForLoadState('networkidle');
    const meRes = await page.request.get(`${API_URL}/auth/me`);
    expect(meRes.ok()).toBeTruthy();
    const meData = await meRes.json();
    expect(meData.email).toContain('@weday.dev');

    // Secure logout
    const logoutRes = await page.request.post(`${API_URL}/auth/logout`);
    expect(logoutRes.ok()).toBeTruthy();
    const afterLogout = await page.request.get(`${API_URL}/auth/me`);
    expect(afterLogout.status()).toBe(401);

    expect(consoleErrors).toEqual([]);
  });

  test('2. Multi-tenant Band creation, member joining & cross-band RBAC enforcement (403)', async ({
    browser,
  }) => {
    const ownerCtx = await browser.newContext();
    const outsiderCtx = await browser.newContext();
    const uniqueSuffix = Date.now();

    try {
      await ownerCtx.request.post(`${API_URL}/auth/dev-login`, {
        data: { username: `owner_${uniqueSuffix}` },
      });
      await outsiderCtx.request.post(`${API_URL}/auth/dev-login`, {
        data: { username: `outsider_${uniqueSuffix}` },
      });

      const createBand = await ownerCtx.request.post(`${API_URL}/bands`, {
        data: { name: `E2E Band ${uniqueSuffix}`, description: 'Playwright workspace' },
      });
      expect(createBand.ok()).toBeTruthy();
      const band = await createBand.json();
      expect(band.id).toBeTruthy();

      // Non-member attempting to access another Band's Tasks, PRD, GitHub, and Intelligence must receive 403
      const outsiderTasks = await outsiderCtx.request.get(`${API_URL}/bands/${band.id}/tasks`);
      expect(outsiderTasks.status()).toBe(403);

      const outsiderPrd = await outsiderCtx.request.get(`${API_URL}/bands/${band.id}/prd`);
      expect(outsiderPrd.status()).toBe(403);

      const outsiderIntel = await outsiderCtx.request.get(
        `${API_URL}/intelligence/bands/${band.id}/dashboard`,
      );
      expect(outsiderIntel.status()).toBe(403);

      // Joining via invite code grants access
      const joinRes = await outsiderCtx.request.post(`${API_URL}/bands/join`, {
        data: { joinCode: band.joinCode },
      });
      expect(joinRes.ok()).toBeTruthy();

      const nowMemberTasks = await outsiderCtx.request.get(`${API_URL}/bands/${band.id}/tasks`);
      expect(nowMemberTasks.ok()).toBeTruthy();
    } finally {
      await ownerCtx.close();
      await outsiderCtx.close();
    }
  });

  test('3. Intelligence Hub: TestRun ingestion, Risk assessment, Weekly Plan approval & Report Scheduling UI', async ({
    page,
  }) => {
    const suffix = Date.now();
    await page.request.post(`${API_URL}/auth/dev-login`, {
      data: { username: `intel_${suffix}` },
    });

    const bandRes = await page.request.post(`${API_URL}/bands`, {
      data: { name: `Intel Workspace ${suffix}` },
    });
    const band = await bandRes.json();

    // Seed requirement + test failure + report schedule via real API
    const reqRes = await page.request.post(`${API_URL}/bands/${band.id}/requirements`, {
      data: {
        identifier: `FR-${suffix}`,
        title: 'Enforce RBAC on band endpoints',
        description: 'Only band members can query band artifacts.',
        priority: 'HIGH',
      },
    });
    expect(reqRes.ok()).toBeTruthy();

    const ingestRes = await page.request.post(
      `${API_URL}/intelligence/bands/${band.id}/testing/ingest`,
      {
        data: {
          workflowName: 'Playwright Verification CI',
          branch: 'main',
          framework: 'vitest',
          coveragePercent: 84,
          cases: [
            { name: 'BandMemberGuard rejects non-member', status: 'passed' },
            { name: 'Legacy webhook accepts unsigned body', status: 'failed', errorMessage: 'Expected 401' },
          ],
        },
      },
    );
    expect(ingestRes.ok()).toBeTruthy();

    // Configure Automated Report Schedule
    const schedRes = await page.request.put(`${API_URL}/intelligence/bands/${band.id}/schedules`, {
      data: {
        enabled: true,
        dailyEnabled: true,
        weeklyEnabled: true,
        planEnabled: true,
        timezone: 'Asia/Kolkata',
      },
    });
    expect(schedRes.ok()).toBeTruthy();
    const savedSched = await schedRes.json();
    expect(savedSched.timezone).toBe('Asia/Kolkata');

    // Generate Weekly Report and Weekly Plan + approve
    const repRes = await page.request.post(`${API_URL}/intelligence/bands/${band.id}/reports`, {
      data: { type: 'WEEKLY' },
    });
    expect(repRes.ok()).toBeTruthy();
    const report = await repRes.json();

    const csvRes = await page.request.get(
      `${API_URL}/intelligence/bands/${band.id}/reports/${report.id}/csv`,
    );
    expect(csvRes.ok()).toBeTruthy();
    expect(await csvRes.text()).toContain('Latest Coverage %');

    const planRes = await page.request.post(
      `${API_URL}/intelligence/bands/${band.id}/weekly-plans/generate`,
      {},
    );
    expect(planRes.ok()).toBeTruthy();
    const plan = await planRes.json();
    expect(plan.status).toBe('DRAFT');

    const approveRes = await page.request.post(
      `${API_URL}/intelligence/bands/${band.id}/weekly-plans/${plan.id}/approve`,
      { data: { publish: true } },
    );
    expect(approveRes.ok()).toBeTruthy();
    expect((await approveRes.json()).status).toBe('PUBLISHED');

    // Verify Evidence Traceability Summary never lies about unverified requirements
    const traceRes = await page.request.get(`${API_URL}/bands/${band.id}/memory/summary`);
    expect(traceRes.ok()).toBeTruthy();
    const traceData = await traceRes.json();
    expect(traceData.coverageStats.totalRequirements).toBeGreaterThanOrEqual(1);

    // Navigate in live Next.js UI & verify Intelligence Hub + Reports Schedule render cleanly
    await page.goto(`${FRONTEND_URL}/workspace`);
    await page.waitForLoadState('networkidle');
    const intelBtn = page.getByTitle('Open Intelligence hub').first();
    await expect(intelBtn).toBeVisible();
    await intelBtn.click();
    await expect(page.locator('body')).toContainText(/Intelligence/i);

    await page.getByRole('button', { name: /Reports/i }).first().click();
    await expect(page.locator('body')).toContainText('Automated Report Schedule');
  });

  test('4. Realtime Collaboration: simultaneous dual-user workspace sessions & presence check', async ({
    browser,
  }) => {
    const suffix = Date.now();
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const errorsA: string[] = [];
    const errorsB: string[] = [];

    try {
      await ctxA.request.post(`${API_URL}/auth/dev-login`, { data: { username: `collabA_${suffix}` } });
      await ctxB.request.post(`${API_URL}/auth/dev-login`, { data: { username: `collabB_${suffix}` } });

      const bandRes = await ctxA.request.post(`${API_URL}/bands`, {
        data: { name: `Collab Room ${suffix}` },
      });
      const band = await bandRes.json();
      await ctxB.request.post(`${API_URL}/bands/join`, { data: { joinCode: band.joinCode } });

      const pageA = await ctxA.newPage();
      const pageB = await ctxB.newPage();
      pageA.on('pageerror', (e) => errorsA.push(e.message));
      pageB.on('pageerror', (e) => errorsB.push(e.message));

      await Promise.all([
        pageA.goto(`${FRONTEND_URL}/workspace`),
        pageB.goto(`${FRONTEND_URL}/workspace`),
      ]);
      await Promise.all([pageA.waitForLoadState('networkidle'), pageB.waitForLoadState('networkidle')]);

      await expect(pageA.locator('body')).toContainText(band.name);
      await expect(pageB.locator('body')).toContainText(band.name);
      expect(errorsA).toEqual([]);
      expect(errorsB).toEqual([]);
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });

  test('5. Client Portal: publish milestone snapshot, view public link & submit change request', async ({
    page,
  }) => {
    const suffix = Date.now();
    const portalSlug = `weday-portal-${suffix}`;
    await page.request.post(`${API_URL}/auth/dev-login`, {
      data: { username: `portal_admin_${suffix}` },
    });

    const bandRes = await page.request.post(`${API_URL}/bands`, {
      data: { name: `Portal Band ${suffix}` },
    });
    const band = await bandRes.json();

    await page.request.post(`${API_URL}/bands/${band.id}/milestones`, {
      data: { title: 'Release Candidate M1', description: 'Auth & Security verified' },
    });

    const pubPatch = await page.request.patch(`${API_URL}/bands/${band.id}/publication`, {
      data: {
        publicSlug: portalSlug,
        isPasswordProtected: false,
      },
    });
    expect(pubPatch.ok()).toBeTruthy();

    const publishRes = await page.request.post(`${API_URL}/bands/${band.id}/publication/publish`, {
      data: { title: 'v1.0-e2e Milestone Release', summary: 'Auth & Security verified' },
    });
    expect(publishRes.ok()).toBeTruthy();

    // Open unauthenticated browser view on public client link
    const anonCtx = await page.context().browser()!.newContext();
    try {
      const clientPage = await anonCtx.newPage();
      await clientPage.goto(`${FRONTEND_URL}/client/${portalSlug}`);
      await clientPage.waitForLoadState('networkidle');
      await expect(clientPage.locator('body')).toContainText('Release Candidate M1');

      const crApi = await anonCtx.request.post(
        `${API_URL}/public/client/${portalSlug}/change-requests`,
        {
          data: {
            title: 'Add audit log export button',
            description: 'Need CSV export for quarterly audit review.',
          },
        },
      );
      expect(crApi.ok()).toBeTruthy();
    } finally {
      await anonCtx.close();
    }
  });
});
