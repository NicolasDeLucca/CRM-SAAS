module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      useESM: true,
      tsconfig: {
        module: 'ES2022',
        moduleResolution: 'node',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
      },
    }],
  },
  roots: ['<rootDir>/src', '<rootDir>/unit-tests'],
  testMatch: ['**/unit-tests/**/*.test.ts'],
  collectCoverageFrom: [
    // RF5: CRUD de cuentas y contactos
    'src/crm/client-management/controllers/accountController.ts',
    'src/crm/client-management/controllers/contactController.ts',
    'src/crm/client-management/repositories/implementation/accountRepository.ts',
    'src/crm/client-management/repositories/implementation/contactRepository.ts',
    'src/crm/client-management/services/implementation/accountService.ts',
    'src/crm/client-management/services/implementation/contactService.ts',
    'src/crm/client-management/domain/account.ts',
    'src/crm/client-management/domain/contact.ts',
    'src/crm/client-management/models/account-models.ts',
    'src/crm/client-management/models/contact-models.ts',
    // RF4: Gestión de API Keys
    'src/crm/user-management/controllers/apiKeyController.ts',
    'src/crm/user-management/repositories/implementation/apiKeyRepository.ts',
    'src/crm/user-management/services/implementation/apiKeyService.ts',
    'src/crm/user-management/domain/apiKey.ts',
    'src/crm/user-management/models/api-key-models.ts',
  ],
  coverageReporters: ['json', 'lcov', 'text', 'clover'],
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 79,
      lines: 76,
      statements: 75,
    },
  },
  globalSetup: './jest.global-setup.cjs',
  setupFilesAfterEnv: ['<rootDir>/unit-tests/helpers/setup.ts'],
  testTimeout: 30000,
};
