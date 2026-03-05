import { API_BASE_URL, OPENAPI_PATH } from './config.js';

const jsonHeaders = { 'Content-Type': 'application/json' };

function buildUrl(path, query) {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

async function request(path, init = {}, query) {
  const response = await fetch(buildUrl(path, query), {
    headers: { ...jsonHeaders, ...(init.headers || {}) },
    ...init,
  });

  const text = await response.text();
  const data = text ? safeParseJson(text) : null;

  if (!response.ok) {
    throw new Error(`API ${response.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
  }

  return data;
}

function safeParseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function interpolatePath(path, pathParams = {}) {
  return path.replace(/\{(.*?)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? `{${key}}`));
}

function extractOperations(openapi) {
  const operations = [];
  const paths = openapi?.paths || {};

  Object.entries(paths).forEach(([path, methods]) => {
    Object.entries(methods || {}).forEach(([method, info]) => {
      operations.push({
        method: method.toUpperCase(),
        path,
        operationId: info?.operationId || `${method}_${path}`,
        summary: info?.summary || info?.description || '-',
      });
    });
  });

  return operations.sort((a, b) => `${a.path}${a.method}`.localeCompare(`${b.path}${b.method}`));
}

export const Api = {
  healthcheck: () => request('/health').catch(() => ({ status: 'offline' })),
  dashboard: () => request('/dashboard').catch(() => ({
    usuariosAtivos: 0,
    motoristasAprovados: 0,
    viagensAtivas: 0,
    reservasConfirmadas: 0,
  })),

  listarUsuarios: () => request('/usuarios').catch(() => []),
  listarMotoristas: () => request('/motoristas').catch(() => []),
  listarPresidios: () => request('/presidios').catch(() => []),
  listarViagens: (presidio = '') => request('/viagens', {}, presidio ? { presidio } : undefined).catch(() => []),
  criarReserva: (payload) => request('/reservas', { method: 'POST', body: JSON.stringify(payload) }),

  carregarOpenApi: async () => {
    const doc = await request(OPENAPI_PATH);
    return extractOperations(doc);
  },

  executarOperacao: ({ method, path, pathParams, queryParams, body }) => {
    const resolvedPath = interpolatePath(path, pathParams);
    return request(
      resolvedPath,
      {
        method,
        body: ['GET', 'DELETE'].includes(method) ? undefined : (body ? JSON.stringify(body) : undefined),
      },
      queryParams,
    );
  },
};

export { API_BASE_URL, OPENAPI_PATH };
