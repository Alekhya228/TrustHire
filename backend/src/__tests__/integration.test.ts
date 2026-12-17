import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

async function getDevToken(email: string, fullName?: string, accountType?: 'JOB_SEEKER' | 'RECRUITER') {
  const res = await request(app)
    .post('/api/auth/dev-token')
    .send({ email, fullName, accountType });
  expect(res.status).toBe(200);
  return res.body.data.token as string;
}

describe('TrustHire API Integration Tests (PostgreSQL)', () => {
  it('returns live health and public database statistics', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.data.database).toBe('connected');

    const stats = await request(app).get('/api/stats/public');
    expect(stats.status).toBe(200);
    expect(stats.body.data.verifiedCompanies).toBeGreaterThanOrEqual(2);
    expect(stats.body.data.opportunitiesChecked).toBeGreaterThanOrEqual(4);
  });

  it('prevents privilege escalation during /api/auth/sync', async () => {
    const uniqueEmail = `qa.seeker.${Date.now()}@student.edu.in`;
    const token = await getDevToken(uniqueEmail, 'QA Seeker', 'JOB_SEEKER');

    const syncRes = await request(app)
      .post('/api/auth/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'QA Seeker',
        accountType: 'ADMIN', // Should be rejected by Zod schema!
      });
    expect(syncRes.status).toBe(400);

    const validSync = await request(app)
      .post('/api/auth/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'QA Seeker',
        accountType: 'JOB_SEEKER',
      });
    expect(validSync.status).toBe(201);
    expect(validSync.body.data.role).toBe('JOB_SEEKER');
  });

  it('submits an opportunity, runs risk assessment, detects duplicates, and restricts admin moderation', async () => {
    const seekerToken = await getDevToken('aarav.patel@student.edu.in');
    const adminToken = await getDevToken('admin@trusthire.local');

    const oppPayload = {
      title: `QA Security Check Intern ${Date.now()}`,
      companyName: 'Unknown Placement Org',
      companyWebsite: 'https://unknown-org.example',
      recruiterEmail: 'unknown.hr@gmail.com',
      employmentType: 'INTERNSHIP',
      location: 'Remote',
      isRemote: true,
      salaryOrStipend: 'INR 1,10,000 / month',
      applicationUrl: 'https://bit.ly/qa-apply',
      advertisementSource: 'Telegram',
      asksRegistrationFee: true,
      registrationFeeAmount: 'INR 1,500',
      description:
        'Guaranteed placement with no interview required! Pay registration fee today for immediate joining.',
    };

    const createRes = await request(app)
      .post('/api/opportunities')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send(oppPayload);

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.opportunity.moderationStatus).toBe('PENDING_REVIEW');
    expect(createRes.body.data.assessment.riskScore).toBeGreaterThanOrEqual(75);
    const oppId = createRes.body.data.opportunity.id;

    // Duplicate detection on second identical submission
    const dupRes = await request(app)
      .post('/api/opportunities')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send(oppPayload);
    expect(dupRes.status).toBe(201);
    expect(dupRes.body.data.duplicateDetected).toBe(true);

    // Seeker cannot access admin moderation
    const forbiddenAdmin = await request(app)
      .patch(`/api/admin/opportunities/${oppId}/moderation`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ moderationStatus: 'FLAGGED', moderationNotes: 'Test' });
    expect(forbiddenAdmin.status).toBe(403);

    // Admin can flag opportunity
    const adminFlag = await request(app)
      .patch(`/api/admin/opportunities/${oppId}/moderation`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderationStatus: 'FLAGGED', moderationNotes: 'Confirmed advance fee demand' });
    expect(adminFlag.status).toBe(200);
    expect(adminFlag.body.data.moderationStatus).toBe('FLAGGED');
  });

  it('creates fraud report, uploads private PNG evidence, blocks unauthorized users (403), and allows admin inspection', async () => {
    const seekerToken = await getDevToken('aarav.patel@student.edu.in');
    const recruiterToken = await getDevToken('priya.nair@kestrelcloud.in');
    const adminToken = await getDevToken('admin@trusthire.local');

    const reportRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        category: 'REGISTRATION_FEE_SCAM',
        companyNameReported: `Fraudulent Agency ${Date.now()}`,
        recruiterDetailsReported: 'fake.hr@gmail.com',
        description:
          'Asked for INR 2,500 refundable deposit via UPI before releasing the interview link.',
        incidentDate: '2026-12-12',
      });

    expect(reportRes.status).toBe(201);
    const reportId = reportRes.body.data.report.id;
    expect(reportRes.body.data.report.reportCode).toMatch(/^TR-\d{4}-/);

    // Upload valid PNG buffer
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const uploadRes = await request(app)
      .post(`/api/reports/${reportId}/evidence`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .field('evidenceType', 'SCREENSHOT')
      .attach('file', pngBytes, { filename: 'upi-proof.png', contentType: 'image/png' });

    expect(uploadRes.status).toBe(201);
    const evidenceId = uploadRes.body.data.id;

    // Recruiter (third party) must receive 403 on private evidence & report detail
    const unauthReport = await request(app)
      .get(`/api/reports/${reportId}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(unauthReport.status).toBe(403);

    const unauthEvidence = await request(app)
      .get(`/api/reports/${reportId}/evidence/${evidenceId}/access`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(unauthEvidence.status).toBe(403);

    // Admin can access evidence and update report status
    const adminEvidence = await request(app)
      .get(`/api/reports/${reportId}/evidence/${evidenceId}/access`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminEvidence.status).toBe(200);

    const adminUpdate = await request(app)
      .patch(`/api/admin/reports/${reportId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'CONFIRMED_VIOLATION',
        escalate: true,
        resolutionSummary: 'Verified UPI demand screenshot.',
      });
    expect(adminUpdate.status).toBe(200);
    expect(adminUpdate.body.data.status).toBe('CONFIRMED_VIOLATION');
  });

  it('enforces SUPER_ADMIN exclusivity for fraud rules configuration', async () => {
    const adminToken = await getDevToken('admin@trusthire.local');
    const superAdminToken = await getDevToken('superadmin@trusthire.local');

    const adminDenied = await request(app)
      .get('/api/admin/rules')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDenied.status).toBe(403);

    const superAllowed = await request(app)
      .get('/api/admin/rules')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(superAllowed.status).toBe(200);
    expect(superAllowed.body.data.length).toBeGreaterThanOrEqual(5);
  });
});
