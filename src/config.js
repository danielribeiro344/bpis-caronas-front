const env = window?.__env || {};

export const API_BASE_URL = env.API_BASE_URL || 'http://localhost:3000';
export const OPENAPI_PATH = env.OPENAPI_PATH || '/api-json';
