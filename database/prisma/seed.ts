import {
  PrismaClient,
  UserRole,
  VerificationStatus,
  EmploymentType,
  ModerationStatus,
  RiskCategory,
  FraudReportCategory,
  ReportStatus,
  ReportPriority,
  WarningSeverity,
  WarningStatus,
  NotificationType,
} from '@prisma/client';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

if (!process.env.DATABASE_URL) {
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (match) {
        process.env[match[1].trim()] = match[2].trim();
      }
    }
  }
}

const prisma = new PrismaClient();

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

async function main() {
  console.log('Seeding TrustHire PostgreSQL database...');

  // 1. Seed Users (no passwords stored; Firebase UID is identity reference)
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@trusthire.local' },
    update: {},
    create: {
      firebaseUid: 'dev-uid-superadmin',
      email: 'superadmin@trusthire.local',
      fullName: 'Ananya Sharma',
      role: UserRole.SUPER_ADMIN,
      emailVerified: true,
      profile: {
        create: {
          headline: 'Head of Trust & Platform Integrity',
          location: 'Bengaluru, India',
          universityOrOrg: 'TrustHire Security Council',
          bio: 'Oversees platform fraud rules, moderation policies, and audit trails.',
        },
      },
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@trusthire.local' },
    update: {},
    create: {
      firebaseUid: 'dev-uid-admin',
      email: 'admin@trusthire.local',
      fullName: 'Rohan Deshmukh',
      role: UserRole.ADMIN,
      emailVerified: true,
      profile: {
        create: {
          headline: 'Lead Trust & Safety Investigator',
          location: 'Pune, India',
          universityOrOrg: 'TrustHire Moderation Team',
        },
      },
    },
  });

  const verifiedRecruiterUser = await prisma.user.upsert({
    where: { email: 'priya.nair@kestrelcloud.in' },
    update: {},
    create: {
      firebaseUid: 'dev-uid-recruiter-verified',
      email: 'priya.nair@kestrelcloud.in',
      fullName: 'Priya Nair',
      role: UserRole.RECRUITER,
      emailVerified: true,
      profile: {
        create: {
          headline: 'Senior Talent Partner at Kestrel Cloud Systems',
          location: 'Hyderabad, India',
          universityOrOrg: 'Kestrel Cloud Systems Pvt. Ltd.',
        },
      },
    },
  });

  const pendingRecruiterUser = await prisma.user.upsert({
    where: { email: 'vikram.mehta@veridianlabs.io' },
    update: {},
    create: {
      firebaseUid: 'dev-uid-recruiter-pending',
      email: 'vikram.mehta@veridianlabs.io',
      fullName: 'Vikram Mehta',
      role: UserRole.RECRUITER,
      emailVerified: true,
      profile: {
        create: {
          headline: 'Campus Hiring Lead',
          location: 'Mumbai, India',
          universityOrOrg: 'Veridian Labs',
        },
      },
    },
  });

  const seekerUser = await prisma.user.upsert({
    where: { email: 'aarav.patel@student.edu.in' },
    update: {},
    create: {
      firebaseUid: 'dev-uid-seeker',
      email: 'aarav.patel@student.edu.in',
      fullName: 'Aarav Patel',
      role: UserRole.JOB_SEEKER,
      emailVerified: true,
      profile: {
        create: {
          headline: 'Final Year B.Tech Computer Science Student',
          location: 'Ahmedabad, India',
          universityOrOrg: 'Institute of Technology, Ahmedabad',
          preferredIndustries: ['Software & Cloud', 'FinTech', 'Data Science'],
        },
      },
    },
  });

  // 2. Seed Companies
  const kestrel = await prisma.company.upsert({
    where: { slug: 'kestrel-cloud-systems' },
    update: {},
    create: {
      name: 'Kestrel Cloud Systems',
      slug: 'kestrel-cloud-systems',
      officialWebsite: 'https://kestrelcloud.in',
      businessEmailDomain: 'kestrelcloud.in',
      industry: 'Software & Cloud',
      location: 'Hyderabad, India',
      headquarters: 'HITEC City, Hyderabad',
      companySize: '201-500 employees',
      description:
        'Enterprise cloud observability and distributed systems company offering structured engineering internships and full-time roles.',
      registrationNumber: 'CIN-U72900TG2020PTC140211',
      verificationStatus: VerificationStatus.VERIFIED,
      lastVerifiedAt: new Date('2026-11-18T10:00:00Z'),
    },
  });

  const finbridge = await prisma.company.upsert({
    where: { slug: 'finbridge-payments' },
    update: {},
    create: {
      name: 'FinBridge Payments',
      slug: 'finbridge-payments',
      officialWebsite: 'https://finbridgepay.com',
      businessEmailDomain: 'finbridgepay.com',
      industry: 'FinTech',
      location: 'Bengaluru, India',
      headquarters: 'Koramangala, Bengaluru',
      companySize: '501-1000 employees',
      description:
        'RBI-compliant payment infrastructure provider running audited graduate analyst and backend engineering hiring tracks.',
      registrationNumber: 'CIN-U67190KA2019PTC128455',
      verificationStatus: VerificationStatus.VERIFIED,
      lastVerifiedAt: new Date('2026-11-28T14:30:00Z'),
    },
  });

  const veridian = await prisma.company.upsert({
    where: { slug: 'veridian-labs' },
    update: {},
    create: {
      name: 'Veridian Labs',
      slug: 'veridian-labs',
      officialWebsite: 'https://veridianlabs.io',
      businessEmailDomain: 'veridianlabs.io',
      industry: 'AI & Analytics',
      location: 'Mumbai, India',
      headquarters: 'Lower Parel, Mumbai',
      companySize: '51-200 employees',
      description:
        'Applied data engineering studio currently undergoing domain and incorporation verification on TrustHire.',
      verificationStatus: VerificationStatus.VERIFICATION_PENDING,
    },
  });

  const apexPlacement = await prisma.company.upsert({
    where: { slug: 'apex-campus-careers' },
    update: {},
    create: {
      name: 'Apex Campus Careers',
      slug: 'apex-campus-careers',
      officialWebsite: 'https://apexcampus-example.org',
      businessEmailDomain: null,
      industry: 'Staffing & Recruiting',
      location: 'Remote / Pan-India',
      companySize: '11-50 employees',
      description:
        'Unverified third-party placement agency flagged in community reports for requesting mandatory training deposits.',
      verificationStatus: VerificationStatus.SUSPENDED,
    },
  });

  // Company Verifications
  await prisma.companyVerification.upsert({
    where: { id: '11111111-1111-4111-8111-111111111101' },
    update: {},
    create: {
      id: '11111111-1111-4111-8111-111111111101',
      companyId: kestrel.id,
      submittedByUserId: verifiedRecruiterUser.id,
      status: VerificationStatus.VERIFIED,
      officialEmailUsed: 'priya.nair@kestrelcloud.in',
      domainProofNotes: 'Verified corporate DNS TXT & MCA incorporation registration.',
      reviewerId: admin.id,
      reviewerNotes: 'Incorporation document and business email domain match official records.',
      reviewedAt: new Date('2026-11-18T10:00:00Z'),
    },
  });

  await prisma.companyVerification.upsert({
    where: { id: '11111111-1111-4111-8111-111111111102' },
    update: {},
    create: {
      id: '11111111-1111-4111-8111-111111111102',
      companyId: veridian.id,
      submittedByUserId: pendingRecruiterUser.id,
      status: VerificationStatus.VERIFICATION_PENDING,
      officialEmailUsed: 'vikram.mehta@veridianlabs.io',
      domainProofNotes: 'Submitted GST certificate and official HR domain record for review.',
    },
  });

  // 3. Seed Recruiter Profiles
  const verifiedRecruiter = await prisma.recruiterProfile.upsert({
    where: { userId: verifiedRecruiterUser.id },
    update: {},
    create: {
      userId: verifiedRecruiterUser.id,
      companyId: kestrel.id,
      fullName: 'Priya Nair',
      professionalEmail: 'priya.nair@kestrelcloud.in',
      position: 'Senior Talent Acquisition Partner',
      department: 'Engineering Hiring',
      linkedinUrl: 'https://linkedin.com/in/priya-nair-kestrel',
      identityVerificationStatus: VerificationStatus.VERIFIED,
      companyAssociationStatus: VerificationStatus.VERIFIED,
      bio: 'Leads university and early-career engineering recruitment at Kestrel Cloud Systems.',
    },
  });

  const pendingRecruiter = await prisma.recruiterProfile.upsert({
    where: { userId: pendingRecruiterUser.id },
    update: {},
    create: {
      userId: pendingRecruiterUser.id,
      companyId: veridian.id,
      fullName: 'Vikram Mehta',
      professionalEmail: 'vikram.mehta@veridianlabs.io',
      position: 'Campus Hiring Lead',
      department: 'People Operations',
      identityVerificationStatus: VerificationStatus.VERIFICATION_PENDING,
      companyAssociationStatus: VerificationStatus.VERIFICATION_PENDING,
    },
  });

  await prisma.recruiterVerification.upsert({
    where: { id: '22222222-2222-4222-8222-222222222201' },
    update: {},
    create: {
      id: '22222222-2222-4222-8222-222222222201',
      recruiterId: verifiedRecruiter.id,
      companyId: kestrel.id,
      status: VerificationStatus.VERIFIED,
      workEmailVerified: true,
      notes: 'Verified via corporate email domain and employment authorization letter.',
      reviewerId: admin.id,
      reviewerNotes: 'Approved identity and Kestrel Cloud Systems association.',
      reviewedAt: new Date('2026-11-18T10:15:00Z'),
    },
  });

  await prisma.recruiterVerification.upsert({
    where: { id: '22222222-2222-4222-8222-222222222202' },
    update: {},
    create: {
      id: '22222222-2222-4222-8222-222222222202',
      recruiterId: pendingRecruiter.id,
      companyId: veridian.id,
      status: VerificationStatus.VERIFICATION_PENDING,
      workEmailVerified: true,
      notes: 'Awaiting admin review of employment letter.',
    },
  });

  // 4. Seed Job Opportunities + Risk Assessments
  const opp1 = await prisma.jobOpportunity.upsert({
    where: { slug: 'backend-engineering-intern-kestrel-cloud' },
    update: {},
    create: {
      title: 'Backend Engineering Intern (Summer 2027)',
      slug: 'backend-engineering-intern-kestrel-cloud',
      companyId: kestrel.id,
      submittedByUserId: verifiedRecruiterUser.id,
      recruiterId: verifiedRecruiter.id,
      companyNameSnapshot: 'Kestrel Cloud Systems',
      companyWebsiteSnapshot: 'https://kestrelcloud.in',
      recruiterNameSnapshot: 'Priya Nair',
      recruiterEmailSnapshot: 'priya.nair@kestrelcloud.in',
      description:
        'Work with Kestrel Cloud distributed telemetry teams using TypeScript, PostgreSQL, and Go. Three-stage technical interview process with zero fees. Official offer letters issued strictly via @kestrelcloud.in.',
      employmentType: EmploymentType.INTERNSHIP,
      location: 'Hyderabad, India (Hybrid)',
      isRemote: false,
      salaryOrStipend: 'INR 45,000 / month',
      applicationUrl: 'https://kestrelcloud.in/careers/backend-intern',
      advertisementSource: 'Official Company Careers Portal',
      requiredDocuments: 'Resume, Academic Transcript',
      asksRegistrationFee: false,
      moderationStatus: ModerationStatus.APPROVED,
      duplicateHash: sha256('backend engineering intern|kestrel cloud systems'),
      lastReviewedAt: new Date('2026-12-01T09:00:00Z'),
    },
  });

  await prisma.opportunityRiskAssessment.upsert({
    where: { id: '33333333-3333-4333-8333-333333333301' },
    update: {},
    create: {
      id: '33333333-3333-4333-8333-333333333301',
      opportunityId: opp1.id,
      riskScore: 8,
      riskCategory: RiskCategory.LOW_RISK,
      indicators: [],
      explanations: [
        'No suspicious fee, OTP, or guaranteed-placement keywords detected.',
        'Recruiter email domain (kestrelcloud.in) matches the official company website.',
      ],
      suggestedNextSteps: [
        'Verify that interview emails arrive from @kestrelcloud.in before sharing documents.',
        'Never pay any deposit even for verified listings.',
      ],
      disclaimer:
        'Automated risk scores are preliminary rule-based signals and do not guarantee legitimacy or prove fraud.',
    },
  });

  const opp2 = await prisma.jobOpportunity.upsert({
    where: { slug: 'junior-product-analyst-finbridge' },
    update: {},
    create: {
      title: 'Junior Product Analyst (Campus Placement Track)',
      slug: 'junior-product-analyst-finbridge',
      companyId: finbridge.id,
      submittedByUserId: seekerUser.id,
      companyNameSnapshot: 'FinBridge Payments',
      companyWebsiteSnapshot: 'https://finbridgepay.com',
      recruiterNameSnapshot: 'Campus Talent Desk',
      recruiterEmailSnapshot: 'campus@finbridgepay.com',
      description:
        'Graduate analyst role focused on payment funnel analytics, SQL reporting, and risk operations. Structured aptitude test and two panel interviews.',
      employmentType: EmploymentType.CAMPUS_PLACEMENT,
      location: 'Bengaluru, India',
      isRemote: false,
      salaryOrStipend: 'INR 9.5 LPA',
      applicationUrl: 'https://finbridgepay.com/careers/campus-analyst',
      advertisementSource: 'University Placement Cell',
      requiredDocuments: 'Resume',
      asksRegistrationFee: false,
      moderationStatus: ModerationStatus.APPROVED,
      duplicateHash: sha256('junior product analyst|finbridge payments'),
      lastReviewedAt: new Date('2026-12-05T11:30:00Z'),
    },
  });

  await prisma.opportunityRiskAssessment.upsert({
    where: { id: '33333333-3333-4333-8333-333333333302' },
    update: {},
    create: {
      id: '33333333-3333-4333-8333-333333333302',
      opportunityId: opp2.id,
      riskScore: 14,
      riskCategory: RiskCategory.LOW_RISK,
      indicators: [
        {
          code: 'UNLINKED_INDIVIDUAL_RECRUITER',
          label: 'No individual verified recruiter linked yet',
          severity: 'LOW_RISK',
          weight: 10,
        },
      ],
      explanations: [
        'Company identity is verified, though this listing was submitted by a student rather than an individual verified recruiter.',
      ],
      suggestedNextSteps: [
        'Confirm the campus drive schedule with your university placement office.',
      ],
      disclaimer:
        'Automated risk scores are preliminary rule-based signals and do not guarantee legitimacy or prove fraud.',
    },
  });

  const opp3 = await prisma.jobOpportunity.upsert({
    where: { slug: 'guaranteed-remote-software-trainee-apex' },
    update: {},
    create: {
      title: 'Guaranteed Remote Software Trainee — Immediate Joining',
      slug: 'guaranteed-remote-software-trainee-apex',
      companyId: apexPlacement.id,
      submittedByUserId: seekerUser.id,
      companyNameSnapshot: 'Apex Campus Careers',
      companyWebsiteSnapshot: 'https://apexcampus-example.org',
      recruiterNameSnapshot: 'HR Desk (WhatsApp Only)',
      recruiterEmailSnapshot: 'apex.hr.fasttrack@gmail.com',
      description:
        'Guaranteed placement with no interview required! Earn unrealistic salary up to INR 1,20,000/month as a fresher. Pay registration fee of INR 1,999 and training fee compulsory to receive offer letter today. Urgent payment required.',
      employmentType: EmploymentType.INTERNSHIP,
      location: 'Remote',
      isRemote: true,
      salaryOrStipend: 'INR 1,20,000 / month',
      applicationUrl: 'https://bit.ly/apex-fast-offer-form',
      advertisementSource: 'WhatsApp Forward / Telegram Channel',
      requiredDocuments: 'Aadhaar Copy, PAN Card, UPI Receipt',
      asksRegistrationFee: true,
      registrationFeeAmount: 'INR 1,999 refundable security deposit',
      contactDetails: '+91-90000-00000 (WhatsApp only)',
      moderationStatus: ModerationStatus.FLAGGED,
      moderationNotes: 'Flagged due to registration fee demand and multiple confirmed community reports.',
      duplicateHash: sha256('guaranteed remote software trainee|apex campus careers'),
      lastReviewedAt: new Date('2026-12-10T16:20:00Z'),
    },
  });

  await prisma.opportunityRiskAssessment.upsert({
    where: { id: '33333333-3333-4333-8333-333333333303' },
    update: {},
    create: {
      id: '33333333-3333-4333-8333-333333333303',
      opportunityId: opp3.id,
      riskScore: 92,
      riskCategory: RiskCategory.CRITICAL_RISK,
      indicators: [
        { code: 'FEE_DEMAND_FLAG', label: 'Registration or training fee requested', severity: 'CRITICAL_RISK', weight: 35 },
        { code: 'PERSONAL_EMAIL_DOMAIN', label: 'Free webmail recruiter address (gmail.com)', severity: 'HIGH_RISK', weight: 20 },
        { code: 'NO_INTERVIEW_GUARANTEE', label: 'Guaranteed placement / no interview claim', severity: 'HIGH_RISK', weight: 20 },
        { code: 'SHORTENED_URL', label: 'URL shortener used for application link', severity: 'MODERATE_RISK', weight: 12 },
      ],
      explanations: [
        'Listing requests an upfront registration/training fee before onboarding.',
        'Recruiter contact uses a free personal gmail.com address despite claiming corporate affiliation.',
        'Contains phrases associated with recruitment scams ("no interview required", "guaranteed placement", "urgent payment required").',
      ],
      suggestedNextSteps: [
        'Do NOT transfer money, UPI payments, or share Aadhaar/PAN/OTP details.',
        'Review community warnings and submit additional evidence if contacted.',
      ],
      disclaimer:
        'Automated risk scores are preliminary rule-based signals and do not guarantee legitimacy or prove fraud.',
    },
  });

  const opp4 = await prisma.jobOpportunity.upsert({
    where: { slug: 'data-engineering-freelance-veridian' },
    update: {},
    create: {
      title: 'Data Pipeline Consultant (3-Month Freelance)',
      slug: 'data-engineering-freelance-veridian',
      companyId: veridian.id,
      submittedByUserId: pendingRecruiterUser.id,
      recruiterId: pendingRecruiter.id,
      companyNameSnapshot: 'Veridian Labs',
      companyWebsiteSnapshot: 'https://veridianlabs.io',
      recruiterNameSnapshot: 'Vikram Mehta',
      recruiterEmailSnapshot: 'vikram.mehta@veridianlabs.io',
      description:
        'Build ETL connectors in Python and PostgreSQL for retail forecasting datasets. Paid milestone contract.',
      employmentType: EmploymentType.FREELANCE,
      location: 'Mumbai, India (Remote OK)',
      isRemote: true,
      salaryOrStipend: 'INR 85,000 / month',
      applicationUrl: 'https://veridianlabs.io/work-with-us',
      advertisementSource: 'Recruiter Direct Submission',
      requiredDocuments: 'Portfolio, GitHub Profile',
      asksRegistrationFee: false,
      moderationStatus: ModerationStatus.UNDER_REVIEW,
      duplicateHash: sha256('data pipeline consultant|veridian labs'),
    },
  });

  await prisma.opportunityRiskAssessment.upsert({
    where: { id: '33333333-3333-4333-8333-333333333304' },
    update: {},
    create: {
      id: '33333333-3333-4333-8333-333333333304',
      opportunityId: opp4.id,
      riskScore: 28,
      riskCategory: RiskCategory.MODERATE_RISK,
      indicators: [
        {
          code: 'COMPANY_VERIFICATION_PENDING',
          label: 'Company verification is currently pending review',
          severity: 'MODERATE_RISK',
          weight: 18,
        },
      ],
      explanations: [
        'Recruiter email matches domain veridianlabs.io, but company and recruiter verification documents are still under admin review.',
      ],
      suggestedNextSteps: [
        'Wait for verification completion or request a signed milestone agreement before starting work.',
      ],
      disclaimer:
        'Automated risk scores are preliminary rule-based signals and do not guarantee legitimacy or prove fraud.',
    },
  });

  // 5. Seed Fraud Reports & Community Warning
  const report1 = await prisma.fraudReport.upsert({
    where: { reportCode: 'TR-2026-0001' },
    update: {},
    create: {
      reportCode: 'TR-2026-0001',
      reporterId: seekerUser.id,
      companyId: apexPlacement.id,
      opportunityId: opp3.id,
      category: FraudReportCategory.REGISTRATION_FEE_SCAM,
      companyNameReported: 'Apex Campus Careers',
      recruiterDetailsReported: 'apex.hr.fasttrack@gmail.com / WhatsApp +91-90000-00000',
      advertisementUrl: 'https://bit.ly/apex-fast-offer-form',
      description:
        'Received a WhatsApp message offering a guaranteed remote internship if I transferred INR 1,999 via UPI within 2 hours for "ID card & training portal activation".',
      incidentDate: new Date('2026-12-08T09:00:00Z'),
      status: ReportStatus.CONFIRMED_VIOLATION,
      priority: ReportPriority.HIGH,
      assignedAdminId: admin.id,
      resolutionSummary:
        'Verified payment demand screenshots and confirmed unauthorized use of fake offer letter templates. Public community warning issued.',
      isPublicSummaryApproved: true,
    },
  });

  await prisma.communityWarning.upsert({
    where: { slug: 'warning-apex-campus-careers-registration-fee' },
    update: {},
    create: {
      title: 'Advance Fee Demand Warning: Apex Campus Careers',
      slug: 'warning-apex-campus-careers-registration-fee',
      summary:
        'Multiple corroborated reports show individuals operating under "Apex Campus Careers" requesting INR 1,999 registration/training fees via UPI before onboarding.',
      warningType: 'REGISTRATION_FEE_SCAM',
      severity: WarningSeverity.HIGH_ALERT,
      companyId: apexPlacement.id,
      opportunityId: opp3.id,
      sourceReportId: report1.id,
      issuedByAdminId: admin.id,
      evidenceSummary:
        'Moderation team reviewed redacted UPI payment requests and unverified Gmail correspondence. Do not send fees or identity documents.',
      status: WarningStatus.ACTIVE,
      publishedAt: new Date('2026-12-10T17:00:00Z'),
    },
  });

  // 6. Seed Default Fraud Rules (Configurable by SUPER_ADMIN)
  const defaultRules = [
    {
      code: 'RULE_FEE_KEYWORDS',
      name: 'Upfront Registration or Training Fee Keywords',
      description: 'Detects phrases asking candidates to pay registration, security, or training fees.',
      category: 'MONETARY_REQUEST',
      patternOrKeywords: [
        'pay registration fee',
        'registration fee',
        'immediate joining fee',
        'deposit refundable security',
        'refundable security amount',
        'training fee compulsory',
        'urgent payment required',
        'processing fee',
      ],
      weight: 35,
      severity: RiskCategory.CRITICAL_RISK,
    },
    {
      code: 'RULE_SENSITIVE_DATA_OTP',
      name: 'OTP / Banking Credential Solicitation',
      description: 'Detects requests for OTPs, bank PINs, or premature sensitive KYC.',
      category: 'CREDENTIAL_HARVESTING',
      patternOrKeywords: ['share otp', 'send otp', 'bank login', 'cvv', 'upi pin'],
      weight: 35,
      severity: RiskCategory.CRITICAL_RISK,
    },
    {
      code: 'RULE_NO_INTERVIEW_GUARANTEE',
      name: 'No-Interview / Guaranteed Placement Claims',
      description: 'Flags unrealistic hiring guarantees typical of placement scams.',
      category: 'MISLEADING_PROMISE',
      patternOrKeywords: [
        'guaranteed placement',
        'no interview required',
        'direct offer without interview',
        'earn unrealistic salary',
        '100% job guarantee',
      ],
      weight: 22,
      severity: RiskCategory.HIGH_RISK,
    },
    {
      code: 'RULE_FREE_WEBMAIL_RECRUITER',
      name: 'Free Webmail Recruiter Address',
      description: 'Flags corporate-named listings using Gmail/Yahoo/Outlook/Proton addresses.',
      category: 'DOMAIN_ANOMALY',
      patternOrKeywords: ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'proton.me'],
      weight: 18,
      severity: RiskCategory.MODERATE_RISK,
    },
    {
      code: 'RULE_SHORTENED_URL',
      name: 'Shortened or Obfuscated Application URL',
      description: 'Flags bit.ly, tinyurl, t.co, or messaging-only application funnels.',
      category: 'URL_ANOMALY',
      patternOrKeywords: ['bit.ly', 'tinyurl.com', 'cutt.ly', 'shorturl.at', 'wa.me/'],
      weight: 14,
      severity: RiskCategory.MODERATE_RISK,
    },
  ];

  for (const rule of defaultRules) {
    await prisma.fraudRule.upsert({
      where: { code: rule.code },
      update: {},
      create: {
        ...rule,
        isActive: true,
        updatedById: superAdmin.id,
      },
    });
  }

  // 7. Seed Platform Settings
  const defaultSettings = [
    {
      key: 'MODERATION_POLICY',
      value: {
        requireAdminApprovalForListings: true,
        autoFlagRiskThreshold: 70,
        maxReportsPerUserPerDay: 10,
      },
      description: 'Core moderation thresholds and abuse-prevention limits.',
    },
    {
      key: 'EVIDENCE_RETENTION_POLICY',
      value: {
        retentionDaysActiveReports: 365,
        retentionDaysResolvedReports: 180,
        redactReporterIdentityInPublicWarnings: true,
      },
      description: 'DPDP-aligned evidence retention and redaction settings.',
    },
  ];

  for (const setting of defaultSettings) {
    await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: {
        ...setting,
        updatedById: superAdmin.id,
      },
    });
  }

  // 8. Seed Sample Notification & Saved Opportunity
  await prisma.savedOpportunity.upsert({
    where: {
      userId_opportunityId: {
        userId: seekerUser.id,
        opportunityId: opp1.id,
      },
    },
    update: {},
    create: {
      userId: seekerUser.id,
      opportunityId: opp1.id,
      notes: 'Verified company & verified recruiter — apply before Jan 15.',
    },
  });

  await prisma.notification.upsert({
    where: { id: '44444444-4444-4444-8444-444444444401' },
    update: {},
    create: {
      id: '44444444-4444-4444-8444-444444444401',
      userId: seekerUser.id,
      type: NotificationType.REPORT_STATUS_UPDATED,
      title: 'Report TR-2026-0001 Confirmed',
      message:
        'Your fraud report against Apex Campus Careers has been reviewed and a public community warning has been issued.',
      linkUrl: `/reports/${report1.id}`,
      isRead: false,
    },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
