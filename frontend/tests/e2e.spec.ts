import { test, expect } from '@playwright/test';

test.describe('TrustHire Full-Stack E2E Workflows', () => {
  test('Landing page displays live database stats and searches opportunities', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Your Next Opportunity Should Be Genuine.' })
    ).toBeVisible();

    await expect(page.getByText('Verified Companies').first()).toBeVisible();
    await expect(page.getByText('Kestrel Cloud Systems').first()).toBeVisible();

    const searchInput = page.getByLabel('Verify opportunity search');
    await searchInput.fill('Kestrel');
    await page.getByRole('button', { name: /Verify an Opportunity/i }).click();

    await expect(page).toHaveURL(/\/opportunities\?q=Kestrel/);
    await expect(page.getByText('Backend Engineering Intern').first()).toBeVisible();
  });

  test('Job Seeker submits opportunity, inspects 5-axis Credibility Panel, and files fraud report', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Job Seeker \(Aarav Patel\)/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome back, Aarav Patel/i)).toBeVisible();

    // Submit suspicious opportunity
    await page.goto('/opportunities/submit');
    const uniqueTitle = `E2E Campus Trainee ${Date.now()}`;
    await page.getByPlaceholder('e.g., Software Engineering Intern').fill(uniqueTitle);
    await page.getByPlaceholder('Company name from ad').fill('E2E Suspect Hiring');
    await page.getByPlaceholder('hr@company.com').fill('fast.hr@gmail.com');
    await page.getByPlaceholder('e.g., Bengaluru / Remote').fill('Remote');
    await page.getByPlaceholder('LinkedIn, WhatsApp, Campus Cell, Portal...').fill('WhatsApp');
    await page
      .getByPlaceholder('Paste the full job description or message received...')
      .fill(
        'Guaranteed placement with no interview required. Pay registration fee immediately and share OTP for verification.'
      );

    await page.getByRole('button', { name: /Run Risk Analysis & Submit/i }).click();
    await expect(page).toHaveURL(/\/opportunities\/[0-9a-f-]+/i);
    await expect(page.getByText('Transparent Credibility Panel')).toBeVisible();
    await expect(page.getByText(/Explainable Rule-Based Risk Assessment/i)).toBeVisible();

    // Save opportunity
    await page.getByRole('button', { name: /^Save$/i }).click();
    await expect(page.getByRole('button', { name: /^Saved$/i })).toBeVisible();

    // File fraud report
    await page.goto('/reports/new');
    await page
      .getByPlaceholder('Reported company or agency name')
      .fill(`E2E Reported Org ${Date.now()}`);
    await page
      .getByPlaceholder(/Explain what happened/i)
      .fill(
        'They asked for INR 2,000 registration fee via UPI and demanded an Aadhaar scan before any interview.'
      );
    await page.getByRole('button', { name: /Submit Fraud Report/i }).click();
    await expect(page).toHaveURL(/\/reports\/[0-9a-f-]+/i);
    await expect(page.getByText('Confidential Evidence Vault')).toBeVisible();
  });

  test('Recruiter accesses Recruiter Verification Hub and views submitted listings', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Verified Recruiter \(Priya Nair\)/i }).click();
    await expect(page).toHaveURL(/\/recruiter/);
    await expect(page.getByText('Recruiter Verification Hub')).toBeVisible();
    await expect(page.getByText('Backend Engineering Intern').first()).toBeVisible();
  });

  test('Admin accesses Moderation Console, inspects reports/verifications, and views Audit Trail', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Moderator Admin \(Rohan Deshmukh\)/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Admin Moderation Console')).toBeVisible();
    await expect(page.getByText('Total Users')).toBeVisible();

    await page.getByRole('button', { name: 'Fraud Reports' }).click();
    await expect(page.getByText('Fraud Reports Queue')).toBeVisible();

    await page.getByRole('button', { name: 'Audit Trail' }).click();
    await expect(page.getByText('Security & Moderation Audit Trail')).toBeVisible();
  });

  test('Mobile viewport (375x812) renders cleanly without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const route of ['/', '/opportunities', '/companies', '/warnings']) {
      await page.goto(route);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow).toBe(false);
    }

    await page.goto('/');
    await page.getByLabel('Toggle navigation menu').click();
    await expect(page.getByRole('link', { name: 'Verify Opportunity' }).last()).toBeVisible();
  });
});
