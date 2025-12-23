import * as dotenv from 'dotenv';
dotenv.config({ path: '../../../.env' });

import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

import logger from '../../audit/logging/logger.js';

const prisma = new PrismaClient();

async function db_seed() {
  logger.info('DB seeding started.');

  const saasAdminRole = await prisma.role.upsert({
    where: { name: 'saas_admin' },
    update: {},
    create: {
      name: 'saas_admin',
      description: 'Super administrador del sistema SaaS',
      isActive: true
    }
  });

  const memberRole = await prisma.role.upsert({
    where: { name: 'member' },
    update: {},
    create: {
      name: 'member',
      description: 'Miembro de la empresa',
      isActive: true
    }
  });

  const hashedAdminPassword = await bcrypt.hash('Password1', 10);
  const saasAdmin = await prisma.user.upsert({
    where: { email: 'admin@saas.com' },
    update: {},
    create: {
      email: 'admin@saas.com',
      password: hashedAdminPassword
    }
  });

  const hashedMemberPassword = await bcrypt.hash('Password1', 10);
  const member = await prisma.user.upsert({
    where: { email: 'usuario@saas.com' },
    update: {},
    create: {
      email: 'usuario@saas.com',
      password: hashedMemberPassword
    }
  });

  await prisma.userRole.create({
    data: {
      userId: saasAdmin.id,
      roleId: saasAdminRole.id
    }
  });

  await prisma.userRole.create({
    data: {
      userId: member.id,
      roleId: memberRole.id
    }
  });

  logger.info('SaaS Admin created:', saasAdmin.email);
  logger.info('Member created:', member.email);

  const enterprises = [
    { name: 'Ort Uruguay', address: 'Cuareim 1451, Montevideo', website: 'https://ort.edu.uy', logo: 'ort-logo.png' },
    { name: 'TechCorp Solutions', address: 'World Trade Center, Montevideo', website: 'https://techcorp.uy', logo: 'techcorp-logo.png' },
    { name: 'InnovateUY', address: 'Pocitos Plaza, Montevideo', website: 'https://innovate.uy', logo: 'innovate-logo.png' },
    { name: 'DataFlow Systems', address: 'Punta Carretas, Montevideo', website: 'https://dataflow.uy', logo: 'dataflow-logo.png' }
  ];

  const createdEnterprises = [];
  for (const enterprise of enterprises) {
    const created = await prisma.enterprise.upsert({
      where: { name: enterprise.name },
      update: {},
      create: enterprise
    });
    createdEnterprises.push(created);
  }
  logger.info(`${createdEnterprises.length} enterprises created/verified`);

  const accounts = [
    { name: 'IBM Uruguay', industry: 'Technology', enterpriseId: createdEnterprises[0].id },
    { name: 'McDonalds Uruguay', industry: 'Food Service', enterpriseId: createdEnterprises[0].id },
    { name: 'Banco Santander', industry: 'Banking', enterpriseId: createdEnterprises[1].id },
    { name: 'Antel', industry: 'Telecommunications', enterpriseId: createdEnterprises[1].id },
    { name: 'UTE', industry: 'Utilities', enterpriseId: createdEnterprises[2].id },
    { name: 'Conaprole', industry: 'Food & Beverage', enterpriseId: createdEnterprises[2].id },
    { name: 'Tata Consultancy', industry: 'IT Services', enterpriseId: createdEnterprises[3].id },
    { name: 'Mercado Libre', industry: 'E-commerce', enterpriseId: createdEnterprises[3].id }
  ];

  const createdAccounts = [];
  for (const account of accounts) {
    const createdAccount = await prisma.account.upsert({
      where: { id: -1 },
      create: account,
      update: {}
    });
    createdAccounts.push(createdAccount);
  }
  logger.info(`${createdAccounts.length} accounts created`);

  const contacts = [];
  const firstNames = ['Alberto', 'Jesus', 'Maria', 'Carlos', 'Ana', 'Luis', 'Sofia', 'Diego', 'Valentina', 'Mateo'];
  const lastNames = ['Rodriguez', 'Gonzalez', 'Martinez', 'Lopez', 'Perez', 'Garcia', 'Fernandez', 'Silva', 'Torres', 'Morales'];

  for (let i = 0; i < createdAccounts.length; i++) {
    const account = createdAccounts[i];
    const contactCount = Math.floor(Math.random() * 2) + 2;
    for (let j = 0; j < contactCount; j++) {
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${account.name.toLowerCase().replace(/\s+/g, '')}.com`;
      const contact = await prisma.contact.create({
        data: {
          name: `${firstName} ${lastName}`,
          role: ['Manager', 'Director', 'Coordinator', 'Analyst', 'Specialist'][Math.floor(Math.random() * 5)],
          email,
          phone: `+598 ${Math.floor(Math.random() * 9000) + 1000} ${Math.floor(Math.random() * 9000) + 1000}`,
          accountId: account.id
        }
      });
      contacts.push(contact);
    }
  }
  logger.info(`${contacts.length} contacts created`);

  const stages = ['preparation', 'presentation', 'negotiation', 'sale', 'no_sale'];
  const leads = [];
  for (let i = 0; i < createdAccounts.length; i++) {
    const account = createdAccounts[i];
    const leadCount = Math.floor(Math.random() * 3) + 1;
    for (let j = 0; j < leadCount; j++) {
      const stage = stages[Math.floor(Math.random() * stages.length)];
      const estimatedValue = Math.floor(Math.random() * 100000) + 10000;
      const daysFromNow = Math.floor(Math.random() * 180) + 30;
      const expectedCloseDate = new Date();
      expectedCloseDate.setDate(expectedCloseDate.getDate() + daysFromNow);
      const lead = await prisma.lead.create({
        data: {
          description: `Oportunidad de ${['Software', 'Consultoría', 'Implementación', 'Soporte', 'Licencias'][j % 5]} para ${account.name}`,
          stage: stage as any,
          estimatedValue,
          expectedCloseDate,
          accountId: account.id
        }
      });
      leads.push(lead);
    }
  }
  logger.info(`${leads.length} leads created`);

  const stageChanges = [];
  for (let i = 0; i < Math.min(leads.length, 10); i++) {
    const lead = leads[i];
    const previousStage = stages[Math.floor(Math.random() * stages.length)];
    const stageChange = await prisma.stageChange.create({
      data: {
        fromStage: previousStage as any,
        toStage: lead.stage as any,
        description: `Cambio de ${previousStage} a ${lead.stage}`,
        leadId: lead.id,
        changedById: member.id
      }
    });
    stageChanges.push(stageChange);
  }
  logger.info(`${stageChanges.length} stage changes created`);

  const apiKeys: { plainKey: any; }[] = [];
    const user = member;
    const apiKey = crypto.randomBytes(32).toString('hex');
    const keyHash = await bcrypt.hash(apiKey, 12);
    const createdApiKey = await prisma.apiKey.create({
      data: {
        name: `Test API Key ${user.email}`,
        keyHash,
        isActive: true,
        userId: user.id
      }
    });
    apiKeys.push({
      ...createdApiKey,
      plainKey: apiKey
    });

  logger.info(`${apiKeys.length} API Keys created`);
  logger.info('\n Seed completed successfully!');
  logger.info('  Summary of created data:');
  logger.info(`   - Enterprises: ${createdEnterprises.length}`);
  logger.info(`   - Accounts: ${createdAccounts.length}`);
  logger.info(`   - Contacts: ${contacts.length}`);
  logger.info(`   - Leads: ${leads.length}`);
  logger.info(`   - Stage Changes: ${stageChanges.length}`);
  logger.info(`   - API Keys: ${apiKeys.length}`);
  logger.info('\n Database is ready for load tests!');
}

db_seed()
  .catch((e) => {
    logger.error('DB SEED FAILED:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });