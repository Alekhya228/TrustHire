import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'TrustHire REST API',
      version: '1.0.0',
      description:
        'Job & internship credibility verification, explainable fraud-risk analysis, private evidence reporting, and moderation API.',
    },
    servers: [{ url: '/api', description: 'TrustHire API Server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Firebase ID token (or local dev boundary token in non-production dev mode)',
        },
      },
    },
    tags: [
      { name: 'Health', description: 'System health and public platform statistics' },
      { name: 'Auth', description: 'Firebase token synchronization and identity' },
      { name: 'Users', description: 'User profile, dashboard, and notifications' },
      { name: 'Companies', description: 'Verified company directory and company verification' },
      { name: 'Recruiters', description: 'Recruiter profiles and verification requests' },
      { name: 'Opportunities', description: 'Opportunity submission, search, credibility, and risk analysis' },
      { name: 'Reports', description: 'Fraud reporting and private evidence management' },
      { name: 'Admin', description: 'Moderation queue, verifications, warnings, rules, and audit logs' },
    ],
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
