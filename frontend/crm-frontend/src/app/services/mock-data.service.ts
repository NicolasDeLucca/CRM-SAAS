import { Injectable } from '@angular/core';
import { Account, Contact, Opportunity, OpportunityStage } from '../models';

@Injectable({
  providedIn: 'root'
})
export class MockDataService {

  getMockAccounts(): Account[] {
    return [
      {
        id: 1,
        name: 'Acme Corporation',
        industry: 'Technology',
        website: 'https://acme.com',
        address: '123 Tech Street, Silicon Valley, CA',
        employees: 500,
        enterpriseId: 1
      },
      {
        id: 2,
        name: 'Global Industries Ltd',
        industry: 'Manufacturing',
        website: 'https://globalind.com',
        address: '456 Industrial Ave, Detroit, MI',
        employees: 1200,
        enterpriseId: 1
      },
      {
        id: 3,
        name: 'StartupTech Inc',
        industry: 'Software',
        website: 'https://startuptech.io',
        address: '789 Innovation Blvd, Austin, TX',
        employees: 25,
        enterpriseId: 2
      },
      {
        id: 4,
        name: 'Healthcare Solutions Co',
        industry: 'Healthcare',
        website: 'https://healthsolutions.com',
        address: '321 Medical Center Dr, Boston, MA',
        employees: 800,
        enterpriseId: 1
      },
      {
        id: 5,
        name: 'Financial Partners LLC',
        industry: 'Finance',
        website: 'https://finpartners.com',
        address: '654 Wall Street, New York, NY',
        employees: 350,
        enterpriseId: 2
      }
    ];
  }

  getMockContacts(): Contact[] {
    return [
      {
        id: 1,
        name: 'John Smith',
        email: 'john.smith@acme.com',
        phone: '+1-555-0123',
        role: 'CEO',
        address: '123 Tech Street, Silicon Valley, CA',
        accountId: 1
      },
      {
        id: 2,
        name: 'Sarah Johnson',
        email: 'sarah.johnson@acme.com',
        phone: '+1-555-0124',
        role: 'CTO',
        address: '123 Tech Street, Silicon Valley, CA',
        accountId: 1
      },
      {
        id: 3,
        name: 'Michael Brown',
        email: 'michael.brown@globalind.com',
        phone: '+1-555-0456',
        role: 'Operations Manager',
        address: '456 Industrial Ave, Detroit, MI',
        accountId: 2
      },
      {
        id: 4,
        name: 'Emily Davis',
        email: 'emily.davis@startuptech.io',
        phone: '+1-555-0789',
        role: 'Founder',
        address: '789 Innovation Blvd, Austin, TX',
        accountId: 3
      },
      {
        id: 5,
        name: 'Robert Wilson',
        email: 'robert.wilson@healthsolutions.com',
        phone: '+1-555-0321',
        role: 'VP of Technology',
        address: '321 Medical Center Dr, Boston, MA',
        accountId: 4
      },
      {
        id: 6,
        name: 'Lisa Martinez',
        email: 'lisa.martinez@finpartners.com',
        phone: '+1-555-0654',
        role: 'Investment Director',
        address: '654 Wall Street, New York, NY',
        accountId: 5
      }
    ];
  }

  getMockOpportunities(): Opportunity[] {
    return [
      {
        id: 1,
        title: 'Enterprise Software License',
        description: 'Annual software licensing deal for enterprise platform',
        value: 250000,
        stage: OpportunityStage.PRESENTATION,
        probability: 75,
        closeDate: '2024-12-15',
        accountId: 1,
        contactId: 1
      },
      {
        id: 2,
        title: 'Manufacturing System Integration',
        description: 'Complete system integration for manufacturing processes',
        value: 500000,
        stage: OpportunityStage.PRESENTATION,
        probability: 60,
        closeDate: '2025-01-30',
        accountId: 2,
        contactId: 3
      },
      {
        id: 3,
        title: 'Startup Development Platform',
        description: 'Custom development platform for rapid prototyping',
        value: 75000,
        stage: OpportunityStage.NEGOTIATION,
        probability: 85,
        closeDate: '2024-11-20',
        accountId: 3,
        contactId: 4
      },
      {
        id: 4,
        title: 'Healthcare Analytics Suite',
        description: 'Comprehensive analytics platform for patient data',
        value: 180000,
        stage: OpportunityStage.PREPARATION,
        probability: 40,
        closeDate: '2025-03-15',
        accountId: 4,
        contactId: 5
      },
      {
        id: 5,
        title: 'Financial Risk Management Tool',
        description: 'Advanced risk assessment and management platform',
        value: 320000,
        stage: OpportunityStage.SALE,
        probability: 100,
        closeDate: '2024-09-10',
        accountId: 5,
        contactId: 6
      }
    ];
  }

  getMockApiKeys(): any[] {
    return [
      {
        id: '1',
        name: 'Production API Key',
        key: 'pk_live_abcd1234567890efghij',
        description: 'Production environment API key for main application',
        isActive: true,
        createdAt: new Date('2024-01-15'),
        lastUsed: new Date('2024-09-23'),
        permissions: ['read', 'write', 'delete']
      },
      {
        id: '2',
        name: 'Development API Key',
        key: 'pk_dev_xyz9876543210abcdefgh',
        description: 'Development environment API key for testing',
        isActive: true,
        createdAt: new Date('2024-03-10'),
        lastUsed: new Date('2024-09-22'),
        permissions: ['read', 'write']
      },
      {
        id: '3',
        name: 'Analytics API Key',
        key: 'pk_analytics_qrs4567890123456789',
        description: 'Read-only API key for analytics and reporting',
        isActive: false,
        createdAt: new Date('2024-02-20'),
        lastUsed: new Date('2024-08-15'),
        permissions: ['read']
      }
    ];
  }

  getMockCompanies(): any[] {
    return [
      {
        id: 1,
        name: 'TechCorp Solutions',
        domain: 'techcorp.com',
        industry: 'Technology',
        size: 'Enterprise',
        status: 'Active',
        createdAt: new Date('2024-01-10'),
        plan: 'Premium'
      },
      {
        id: 2,
        name: 'InnovateLab',
        domain: 'innovatelab.io',
        industry: 'Research',
        size: 'Startup',
        status: 'Active',
        createdAt: new Date('2024-02-15'),
        plan: 'Basic'
      }
    ];
  }

  getMockUsers(): any[] {
    return [
      {
        id: 1,
        username: 'admin',
        email: 'admin@example.com',
        firstName: 'Admin',
        lastName: 'User',
        roles: [{ id: 1, name: 'saas_admin', description: 'SAAS Administrator', isActive: true }],
        isActive: true,
        enterpriseId: 1,
        createdAt: new Date('2024-01-10')
      },
      {
        id: 2,
        username: 'manager',
        email: 'manager@example.com',
        firstName: 'Manager',
        lastName: 'User',
        roles: [{ id: 2, name: 'admin', description: 'Administrator', isActive: true }],
        isActive: true,
        enterpriseId: 1,
        createdAt: new Date('2024-01-15')
      },
      {
        id: 3,
        username: 'user',
        email: 'user@example.com',
        firstName: 'Regular',
        lastName: 'User',
        roles: [{ id: 3, name: 'member', description: 'Member', isActive: true }],
        isActive: true,
        enterpriseId: 2,
        createdAt: new Date('2024-02-20')
      }
    ];
  }
}