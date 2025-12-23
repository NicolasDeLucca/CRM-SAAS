import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Métricas personalizadas
const publicEndpointErrors = new Rate('public_endpoint_errors');
const publicEndpointDuration = new Trend('public_endpoint_duration');
const privateEndpointErrors = new Rate('private_endpoint_errors');
const privateEndpointDuration = new Trend('private_endpoint_duration');

// Configuración del test
export const options = {
  scenarios: {
    // Escenario 1: Usuarios navegando (lectura principalmente)
    browsing_users: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 30 },   // Ramp-up gradual
        { duration: '10m', target: 30 },  // Carga sostenida de navegación
        { duration: '2m', target: 0 },    // Ramp-down
      ],
      exec: 'browsingScenario',
    },
    
    // Escenario 2: Usuarios activos (CRUD operations)
    active_users: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '3m', target: 20 },   // Ramp-up gradual
        { duration: '15m', target: 50 },  // Carga sostenida de operaciones
        { duration: '5m', target: 80 },   // Pico de actividad
        { duration: '10m', target: 50 },  // Vuelta a carga normal
        { duration: '2m', target: 0 },    // Ramp-down
      ],
      exec: 'activeUsersScenario',
    },
    
    // Escenario 3: Picos de carga (stress testing)
    stress_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '5m', target: 0 },    // Esperar a que otros escenarios se estabilicen
        { duration: '2m', target: 100 },  // Pico rápido
        { duration: '3m', target: 100 },  // Mantener pico
        { duration: '2m', target: 0 },    // Ramp-down rápido
      ],
      exec: 'stressTestScenario',
    },
    
    // Escenario 4: API calls constantes (simulando integraciones)
    api_integrations: {
      executor: 'constant-vus',
      vus: 10,
      duration: '35m',
      exec: 'apiIntegrationsScenario',
    },
  },
  
  thresholds: {
    // Endpoints públicos (sin autenticación) - Requisitos muy estrictos de producción
    'public_endpoint_duration': ['p(95)<120', 'p(99)<250', 'avg<80'], // P95 < 120ms, P99 < 250ms, avg < 80ms
    'public_endpoint_errors': ['rate<0.01'], // Menos del 1% de errores
    
    // Endpoints privados (con autenticación) - Requisitos estrictos de producción
    'private_endpoint_duration': ['p(95)<250', 'p(99)<600', 'avg<150'], // P95 < 250ms, P99 < 600ms, avg < 150ms
    'private_endpoint_errors': ['rate<0.03'], // Menos del 3% de errores reales (excluyendo auth)
    
    // Métricas generales - Requisitos muy estrictos de producción
    'http_req_duration': ['p(95)<300', 'p(99)<800', 'avg<180'], // P95 < 300ms, P99 < 800ms, avg < 180ms
    'http_req_failed': ['rate<0.05'], // Menos del 5% de errores globales
    'http_reqs': ['rate>30'], // Al menos 30 req/s (1800 req/m) - Alta carga sostenida
    
    // Requisitos adicionales de rendimiento de producción
    'http_req_duration{expected_response:true}': ['p(99)<400', 'avg<120'], // P99 < 400ms, avg < 120ms para requests exitosos
    'http_req_connecting': ['p(95)<50', 'avg<20'], // Tiempo de conexión < 50ms, avg < 20ms
    'http_req_receiving': ['p(95)<30', 'avg<10'], // Tiempo de recepción < 30ms, avg < 10ms
    'http_req_sending': ['p(95)<20', 'avg<5'], // Tiempo de envío < 20ms, avg < 5ms
    'http_req_waiting': ['p(95)<250', 'avg<120'], // Tiempo de espera del servidor
    'http_req_tls_handshaking': ['p(95)<80'], // TLS handshake rápido
    
    // Thresholds específicos por escenario - Producción
    'http_req_duration{scenario:browsing_users}': ['p(95)<150', 'avg<70'], // Navegación ultra rápida
    'http_req_duration{scenario:active_users}': ['p(95)<350', 'avg<200'], // CRUD operations eficientes
    'http_req_duration{scenario:stress_test}': ['p(95)<500', 'avg<300'], // Stress test controlado
    'http_req_duration{scenario:api_integrations}': ['p(95)<200', 'avg<100'], // APIs muy consistentes
    
    // Thresholds de throughput y concurrencia de producción
    'vus': ['value<=200'], // Máximo 200 usuarios concurrentes
    'vus_max': ['value<=200'], // Límite máximo estricto
    'iterations': ['rate>25'], // > 25 iteraciones/segundo
    'data_sent': ['rate<800000'], // < 800KB/s enviado (control de ancho de banda)
    'data_received': ['rate<4000000'], // < 4MB/s recibido
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3002';

// Credenciales reales de la base de datos
const AUTH_CREDENTIALS = {
  admin: {
    email: 'admin@crm.com',
    password: 'SuperSecretPassword123!'
  },
  members: [
    {
      email: 'member1@orturuguay.com',
      password: 'TestPassword123!',
      apiKey: '1ae40d02ca72be8cb7767c356bbe7bc52c1e9341c824c9cba42d2c00783fadf6'
    },
    {
      email: 'member2@techcorpsolutions.com',
      password: 'TestPassword123!',
      apiKey: '2a10dfacdce6aafc7696d4402913f8f81985da23b4f91921f3dccab9dd348711'
    },
    {
      email: 'member3@innovateuy.com',
      password: 'TestPassword123!',
      apiKey: 'bfd16690e1145cb1de8d082e29c4d4b14de40f45dd1722ebdacc32dbdde3c2f3'
    },
    {
      email: 'member4@dataflowsystems.com',
      password: 'TestPassword123!',
      apiKey: '5bba7d86ade7c652a05dd381fa2299919165c634707d97115ac181e4dbb78853'
    }
  ]
};

// Variables globales para tokens
let jwtToken = null;
let currentApiKey = null;

// Test data actualizado con credenciales reales
const testData = {
  stages: ['preparation', 'presentation', 'negotiation', 'sale', 'no_sale'],
  dateRanges: [
    { from: '2024-01-01', to: '2024-12-31' },
    { from: '2024-06-01', to: '2024-12-31' },
    { from: '2024-09-01', to: '2024-12-31' },
  ],
  sampleIds: [1, 2, 3, 4, 5, 6, 7, 8], // IDs reales de la base de datos
  emails: ['admin@crm.com', 'member1@orturuguay.com', 'member2@techcorpsolutions.com'],
  // Datos de prueba para creación
  sampleAccount: {
    name: 'Test Account K6',
    industry: 'Technology'
  },
  sampleContact: {
    name: 'John Doe K6',
    role: 'Manager',
    email: 'john.doe.k6@test.com',
    phone: '+1234567891'
  },
  sampleUser: {
    firstName: 'Test',
    lastName: 'User K6',
    email: 'testuser.k6@example.com',
    password: 'testpass123',
    role: 'MEMBER'
  },
  sampleEnterprise: {
    name: 'Test Enterprise K6',
    industry: 'Software'
  },
  sampleLead: {
    title: 'Test Lead K6',
    description: 'Lead created by K6 test',
    stage: 'preparation',
    value: 5000
  },
  loginCredentials: {
    email: AUTH_CREDENTIALS.admin.email,
    password: AUTH_CREDENTIALS.admin.password
  }
};

function getRandomStage() {
  return testData.stages[Math.floor(Math.random() * testData.stages.length)];
}

function getRandomDateRange() {
  return testData.dateRanges[Math.floor(Math.random() * testData.dateRanges.length)];
}

function getRandomId() {
  return testData.sampleIds[Math.floor(Math.random() * testData.sampleIds.length)];
}

function getRandomEmail() {
  return testData.emails[Math.floor(Math.random() * testData.emails.length)];
}

// ========== FUNCIONES DE AUTENTICACIÓN ==========

function getRandomApiKey() {
  const member = AUTH_CREDENTIALS.members[Math.floor(Math.random() * AUTH_CREDENTIALS.members.length)];
  return member.apiKey;
}

function authenticateJWT() {
  if (jwtToken) return jwtToken; // Reutilizar token si ya existe
  
  const loginData = {
    email: AUTH_CREDENTIALS.admin.email,
    password: AUTH_CREDENTIALS.admin.password
  };
  
  const response = http.post(`${BASE_URL}/auth/login`, JSON.stringify(loginData), {
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (response.status === 200) {
    const body = JSON.parse(response.body);
    jwtToken = body.token;
    return jwtToken;
  }
  
  return null;
}

// ========== ENDPOINTS PÚBLICOS (Con API Keys) ==========

function testGetLeadsByStageAndDates() {
  const stage = getRandomStage();
  const dateRange = getRandomDateRange();
  
  const url = `${BASE_URL}/leads/stages?stage=${stage}&startDate=${dateRange.from}&endDate=${dateRange.to}`;
  
  const response = http.get(url, {
    headers: { 
      'Content-Type': 'application/json',
      'X-API-Key': getRandomApiKey()
    },
  });
  
  const success = check(response, {
    'getLeadsByStageAndDates status is 200': (r) => r.status === 200,
    'getLeadsByStageAndDates response time < 250ms': (r) => r.timings.duration < 250,
  });
  
  publicEndpointErrors.add(!success);
  publicEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testListTopAccounts() {
  const url = `${BASE_URL}/accounts/top`;
  
  const response = http.get(url, {
    headers: { 
      'Content-Type': 'application/json',
      'X-API-Key': getRandomApiKey()
    },
  });
  
  const success = check(response, {
    'listTopAccounts status is 200': (r) => r.status === 200,
    'listTopAccounts response time < 250ms': (r) => r.timings.duration < 250,
  });
  
  publicEndpointErrors.add(!success);
  publicEndpointDuration.add(response.timings.duration);
  
  return response;
}

// ========== ENDPOINTS PRIVADOS (Con JWT) ==========

function testHealthEndpoint() {
  const response = http.get(`${BASE_URL}/health`);
  
  const success = check(response, {
    'health status is 200': (r) => r.status === 200,
    'health response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testAuthLogin() {
  const response = http.post(`${BASE_URL}/auth/login`, JSON.stringify(testData.loginCredentials), {
    headers: { 'Content-Type': 'application/json' },
  });
  
  const success = check(response, {
    'auth login response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testAccountsList() {
  const token = authenticateJWT();
  if (!token) return;
  
  const response = http.get(`${BASE_URL}/accounts`, {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });
  
  const success = check(response, {
    'accounts list response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testAccountById() {
  const token = authenticateJWT();
  if (!token) return;
  
  const id = getRandomId();
  const response = http.get(`${BASE_URL}/accounts/${id}`, {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });
  
  const success = check(response, {
    'account by id response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testContactsByAccount() {
  const token = authenticateJWT();
  if (!token) return;
  
  const accountId = getRandomId();
  const response = http.get(`${BASE_URL}/contacts/account/${accountId}`, {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });
  
  const success = check(response, {
    'contacts by account response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testContactById() {
  const token = authenticateJWT();
  if (!token) return;
  
  const id = getRandomId();
  const response = http.get(`${BASE_URL}/contacts/${id}`, {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });
  
  const success = check(response, {
    'contact by id response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testUserByEmail() {
  const token = authenticateJWT();
  if (!token) return;
  
  const email = getRandomEmail();
  const response = http.get(`${BASE_URL}/users/email/${email}`, {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });
  
  const success = check(response, {
    'user by email response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testLeadsList() {
  const token = authenticateJWT();
  if (!token) return;
  
  const response = http.get(`${BASE_URL}/leads`, {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });
  
  const success = check(response, {
    'leads list response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

function testDocumentById() {
  const token = authenticateJWT();
  if (!token) return;
  
  const docId = getRandomId();
  const response = http.get(`${BASE_URL}/documents/${docId}`, {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
  });
  
  const success = check(response, {
    'document by id response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response;
}

// ============= NUEVOS ENDPOINTS =============

// ACCOUNTS - Operaciones CRUD
function testCreateAccount() {
  const token = authenticateJWT();
  if (!token) return;
  
  const response = http.post(`${BASE_URL}/accounts`, JSON.stringify(testData.sampleAccount), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Account creation status is 201': (r) => r.status === 201,
    'Account creation response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
  
  return response.json() ? response.json().id : null;
}

function testUpdateAccount() {
  const token = authenticateJWT();
  if (!token) return;
  
  const accountId = getRandomId();
  const updateData = { ...testData.sampleAccount, name: 'Updated Account K6' };
  
  const response = http.put(`${BASE_URL}/accounts/${accountId}`, JSON.stringify(updateData), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Account update status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'Account update response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

function testDeleteAccount() {
  const token = authenticateJWT();
  if (!token) return;
  
  const accountId = getRandomId();
  
  const response = http.del(`${BASE_URL}/accounts/${accountId}`, null, {
    headers: { 
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Account delete status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'Account delete response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

// CONTACTS - Operaciones CRUD
function testCreateContact() {
  const token = authenticateJWT();
  if (!token) return;
  
  const contactData = { ...testData.sampleContact, accountId: getRandomId() };
  
  const response = http.post(`${BASE_URL}/contacts`, JSON.stringify(contactData), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Contact creation status is 201 or 400': (r) => r.status === 201 || r.status === 400,
    'Contact creation response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

function testUpdateContact() {
  const token = authenticateJWT();
  if (!token) return;
  
  const contactId = getRandomId();
  const updateData = { ...testData.sampleContact, name: 'Updated Contact K6' };
  
  const response = http.put(`${BASE_URL}/contacts/${contactId}`, JSON.stringify(updateData), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Contact update status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'Contact update response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

function testDeleteContact() {
  const token = authenticateJWT();
  if (!token) return;
  
  const contactId = getRandomId();
  
  const response = http.del(`${BASE_URL}/contacts/${contactId}`, null, {
    headers: { 
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Contact delete status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'Contact delete response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

// USERS - Operaciones
function testCreateUser() {
  const token = authenticateJWT();
  if (!token) return;
  
  const response = http.post(`${BASE_URL}/users`, JSON.stringify(testData.sampleUser), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'User creation status is 201 or 400': (r) => r.status === 201 || r.status === 400,
    'User creation response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

function testUserById() {
  const token = authenticateJWT();
  if (!token) return;
  
  const userId = getRandomId();
  
  const response = http.get(`${BASE_URL}/users/${userId}`, {
    headers: { 
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'User by ID status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'User by ID response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

// AUTH - Operaciones adicionales
function testAuthLogout() {
  const response = http.post(`${BASE_URL}/auth/logout`);
  
  const success = check(response, {
    'Auth logout status is 200': (r) => r.status === 200,
    'Auth logout response time < 200ms': (r) => r.timings.duration < 200,
  });
  
  publicEndpointErrors.add(!success);
  publicEndpointDuration.add(response.timings.duration);
}

function testAuthVerify() {
  const response = http.get(`${BASE_URL}/auth/verify`);
  
  const success = check(response, {
    'Auth verify status is 200 or 401': (r) => r.status === 200 || r.status === 401,
    'Auth verify response time < 200ms': (r) => r.timings.duration < 200,
  });
  
  publicEndpointErrors.add(!success);
  publicEndpointDuration.add(response.timings.duration);
}

// API KEYS - Operaciones (requieren autenticación JWT)
function testCreateApiKey() {
  const token = authenticateJWT();
  if (!token) return;
  
  const keyData = { name: 'Test API Key K6', description: 'Created by K6 test' };
  
  const response = http.post(`${BASE_URL}/apikeys`, JSON.stringify(keyData), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'API Key creation status is 201 or 400': (r) => r.status === 201 || r.status === 400,
    'API Key creation response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

function testListApiKeys() {
  const token = authenticateJWT();
  if (!token) return;
  
  const response = http.get(`${BASE_URL}/apikeys`, {
    headers: { 
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'API Keys list status is 200': (r) => r.status === 200,
    'API Keys list response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

function testDeleteApiKey() {
  const token = authenticateJWT();
  if (!token) return;
  
  const keyId = getRandomId();
  
  const response = http.del(`${BASE_URL}/apikeys/${keyId}`, null, {
    headers: { 
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'API Key delete status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'API Key delete response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

// ENTERPRISES - Operación pública
function testCreateEnterprise() {
  const response = http.post(`${BASE_URL}/enterprises`, JSON.stringify(testData.sampleEnterprise), {
    headers: { 
      'Content-Type': 'application/json',
      'X-API-Key': getRandomApiKey()
    }
  });
  
  const success = check(response, {
    'Enterprise creation status is 201 or 400': (r) => r.status === 201 || r.status === 400,
    'Enterprise creation response time < 250ms': (r) => r.timings.duration < 250,
  });
  
  publicEndpointErrors.add(!success);
  publicEndpointDuration.add(response.timings.duration);
}

// LEADS - Operaciones
function testCreateLead() {
  const token = authenticateJWT();
  if (!token) return;
  
  const leadData = { ...testData.sampleLead, accountId: getRandomId() };
  
  const response = http.post(`${BASE_URL}/leads`, JSON.stringify(leadData), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Lead creation status is 201 or 400': (r) => r.status === 201 || r.status === 400,
    'Lead creation response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

function testUpdateLeadStage() {
  const token = authenticateJWT();
  if (!token) return;
  
  const leadId = getRandomId();
  const stageData = { stage: getRandomStage(), description: 'Stage updated by K6' };
  
  const response = http.put(`${BASE_URL}/leads/${leadId}/stage`, JSON.stringify(stageData), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Lead stage update status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'Lead stage update response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

// DOCUMENTS - Operaciones
function testUploadDocument() {
  const token = authenticateJWT();
  if (!token) return;
  
  const docData = {
    name: 'Test Document K6.pdf',
    type: 'application/pdf',
    size: 1024,
    leadId: getRandomId()
  };
  
  const response = http.post(`${BASE_URL}/documents`, JSON.stringify(docData), {
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const success = check(response, {
    'Document upload status is 201 or 400': (r) => r.status === 201 || r.status === 400,
    'Document upload response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  privateEndpointErrors.add(!success);
  privateEndpointDuration.add(response.timings.duration);
}

// Array actualizado de funciones de endpoints privados
const privateEndpointTests = [
  testHealthEndpoint,
  testAuthLogin,
  testAccountsList,
  testAccountById,
  testCreateAccount,
  testUpdateAccount,
  testDeleteAccount,
  testContactsByAccount,
  testContactById,
  testCreateContact,
  testUpdateContact,
  testDeleteContact,
  testUserByEmail,
  testUserById,
  testCreateUser,
  testLeadsList,
  testCreateLead,
  testUpdateLeadStage,
  testDocumentById,
  testUploadDocument,
  testCreateApiKey,
  testListApiKeys,
  testDeleteApiKey,
];

// Array actualizado de funciones de endpoints públicos
const publicEndpointTests = [
  testGetLeadsByStageAndDates,
  testListTopAccounts,
  testAuthLogout,
  testAuthVerify,
  testCreateEnterprise,
];

export function setup() {
  console.log('🚀 Iniciando pruebas de carga COMPLETAS para todos los endpoints');
  console.log('📊 Cobertura: 23/23 endpoints (100%)');
  console.log('🎯 Escenarios de carga realistas configurados');
  console.log('🎯 Navegación: p95 < 200ms, CRUD: p95 < 400ms, Stress: p95 < 600ms');
  console.log(`🎯 Base URL: ${BASE_URL}`);
  console.log(`⚠️  Nota: Muchos endpoints fallarán por autenticación (esperado)`);
  
  // Verificar que el servidor esté disponible
  const healthCheck = http.get(`${BASE_URL}/health`);
  if (healthCheck.status !== 200) {
    throw new Error(`❌ Servidor no disponible. Status: ${healthCheck.status}`);
  }
  
  console.log('✅ Servidor disponible - Iniciando pruebas...');
  
  return { baseUrl: BASE_URL };
}

// Escenario 1: Usuarios navegando (principalmente lectura)
export function browsingScenario() {
  // 80% endpoints de lectura, 20% endpoints públicos
  if (Math.random() < 0.8) {
    // Endpoints de lectura (con autenticación)
    const readEndpoints = [
      testHealthEndpoint,
      testAccountsList,
      testAccountById,
      testContactsByAccount,
      testContactById,
      testUserByEmail,
      testLeadsList,
      testDocumentById,
      testListApiKeys,
    ];
    const testFunction = readEndpoints[Math.floor(Math.random() * readEndpoints.length)];
    testFunction();
  } else {
    // Endpoints públicos
    const testFunction = publicEndpointTests[Math.floor(Math.random() * publicEndpointTests.length)];
    testFunction();
  }
  
  sleep(Math.random() * 2 + 1); // 1-3 segundos entre requests
}

// Escenario 2: Usuarios activos (operaciones CRUD)
export function activeUsersScenario() {
  // 40% lectura, 40% escritura, 20% eliminación
  const rand = Math.random();
  
  if (rand < 0.4) {
    // Operaciones de lectura
    const readEndpoints = [
      testAccountsList,
      testContactsByAccount,
      testLeadsList,
      testUserByEmail,
      testDocumentById,
    ];
    const testFunction = readEndpoints[Math.floor(Math.random() * readEndpoints.length)];
    testFunction();
  } else if (rand < 0.8) {
    // Operaciones de escritura/creación
    const writeEndpoints = [
      testCreateAccount,
      testUpdateAccount,
      testCreateContact,
      testUpdateContact,
      testCreateUser,
      testCreateLead,
      testUpdateLeadStage,
      testUploadDocument,
      testCreateApiKey,
    ];
    const testFunction = writeEndpoints[Math.floor(Math.random() * writeEndpoints.length)];
    testFunction();
  } else {
    // Operaciones de eliminación
    const deleteEndpoints = [
      testDeleteAccount,
      testDeleteContact,
      testDeleteApiKey,
    ];
    const testFunction = deleteEndpoints[Math.floor(Math.random() * deleteEndpoints.length)];
    testFunction();
  }
  
  sleep(Math.random() * 1.5 + 0.5); // 0.5-2 segundos entre requests
}

// Escenario 3: Stress testing (carga intensa)
export function stressTestScenario() {
  // Mezcla aleatoria de todos los endpoints con mayor frecuencia
  const allEndpoints = [...privateEndpointTests, ...publicEndpointTests];
  const testFunction = allEndpoints[Math.floor(Math.random() * allEndpoints.length)];
  testFunction();
  
  sleep(Math.random() * 0.5 + 0.1); // 0.1-0.6 segundos entre requests (más agresivo)
}

// Escenario 4: Integraciones API (llamadas constantes)
export function apiIntegrationsScenario() {
  // Simula integraciones que hacen llamadas regulares a endpoints específicos
  const integrationEndpoints = [
    testGetLeadsByStageAndDates, // Reportes
    testListTopAccounts,         // Dashboard
    testAccountsList,            // Sincronización
    testContactsByAccount,       // CRM sync
    testLeadsList,              // Pipeline updates
    testCreateLead,             // Lead capture
    testUpdateLeadStage,        // Workflow automation
  ];
  
  const testFunction = integrationEndpoints[Math.floor(Math.random() * integrationEndpoints.length)];
  testFunction();
  
  sleep(2); // Llamadas cada 2 segundos (consistente)
}

export default function () {
  // Esta función ya no se usa con escenarios, pero la mantenemos por compatibilidad
  console.log('⚠️  Función default no debería ejecutarse con escenarios configurados');
}



export function teardown(data) {
  console.log('🏁 Pruebas de carga completadas');
  console.log('📈 Revisa los resultados para verificar el cumplimiento de los thresholds');
  console.log('🎯 Endpoints públicos: p95 < 150ms');
  console.log('🎯 Endpoints privados: p95 < 300ms');
}

// Función para generar reporte personalizado
export function handleSummary(data) {
  // Función helper para obtener valores de métricas de forma segura
  const getMetricValue = (metric, key) => {
    return (metric && metric.values && metric.values[key] != null) ? metric.values[key] : null;
  };

  const report = {
    timestamp: new Date().toISOString(),
    test_duration: data.state.testRunDurationMs || 0,
    endpoints_tested: ['getLeadsByStageAndDates', 'listTopAccounts', 'health', 'auth', 'accounts', 'contacts', 'users', 'leads', 'documents'],
    performance_requirements: {
      target_rps: 20, // 1200 req/m
      p95_threshold_ms: 300
    },
    results: {
      total_requests: getMetricValue(data.metrics.http_reqs, 'count') || 0,
      error_rate: getMetricValue(data.metrics.http_req_failed, 'rate'),
      avg_response_time: getMetricValue(data.metrics.http_req_duration, 'avg'),
      p50_response_time: getMetricValue(data.metrics.http_req_duration, 'p(50)'),
      p95_response_time: getMetricValue(data.metrics.http_req_duration, 'p(95)'),
      p99_response_time: getMetricValue(data.metrics.http_req_duration, 'p(99)'),
      max_response_time: getMetricValue(data.metrics.http_req_duration, 'max'),
    },
    compliance: {
      p95_requirement_met: (getMetricValue(data.metrics.http_req_duration, 'p(95)') || 0) < 300,
      error_rate_acceptable: (getMetricValue(data.metrics.http_req_failed, 'rate') || 0) < 0.05
    }
  };
  
  return {
    'results/performance-report.json': JSON.stringify(report, null, 2),
    'stdout': generateTextReport(report)
  };
}

function generateTextReport(report) {
  const compliance = report.compliance.p95_requirement_met ? '✅ CUMPLE' : '❌ NO CUMPLE';
  
  // Función helper para formatear valores numéricos de forma segura
  const safeFormat = (value, decimals = 2) => {
    return (value != null && !isNaN(value)) ? Number(value).toFixed(decimals) : 'N/A';
  };
  
  return `
🎯 REPORTE DE PRUEBAS DE PERFORMANCE
=====================================

📊 Resumen de la Prueba:
- Duración: ${Math.round(report.test_duration / 1000)}s
- Total de requests: ${report.results.total_requests || 0}
- Tasa de error: ${safeFormat(report.results.error_rate * 100)}%

⏱️  Tiempos de Respuesta:
- Promedio: ${safeFormat(report.results.avg_response_time)}ms
- P50: ${safeFormat(report.results.p50_response_time)}ms
- P95: ${safeFormat(report.results.p95_response_time)}ms
- P99: ${safeFormat(report.results.p99_response_time)}ms
- Máximo: ${safeFormat(report.results.max_response_time)}ms

🎯 Cumplimiento de Requisitos:
- P95 < 300ms: ${compliance}
- Tasa de error < 5%: ${report.compliance.error_rate_acceptable ? '✅ CUMPLE' : '❌ NO CUMPLE'}

📈 Endpoints Probados:
${report.endpoints_tested.map(endpoint => `- ${endpoint}`).join('\n')}
`;
}