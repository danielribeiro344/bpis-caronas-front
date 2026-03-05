# BPIS Caronas Front (Gerenciador Web)

Front-end web para atuar como:

1. **Gerenciador operacional do backend** (visão administrativa), e
2. **Fallback do app Android futuro** (mesmas ações essenciais do app via navegador).

## Cobertura funcional

### Ações de app (fallback web)
- Buscar viagens por presídio.
- Criar reserva de vaga.

### Ações de gestão operacional
- Listar usuários.
- Listar motoristas.
- Listar presídios.
- Visualizar indicadores de dashboard.

### Consumo de **todos os endpoints**
- Módulo **Explorer OpenAPI**:
  - Sincroniza endpoints do backend em runtime via documentação OpenAPI (`/api-json` por padrão).
  - Permite executar qualquer operação (GET/POST/PUT/PATCH/DELETE) com params e body JSON.

## Configuração de ambiente

Arquivo `env.js` (runtime):

```js
window.__env = {
  API_BASE_URL: 'https://api.seudominio.com',
  OPENAPI_PATH: '/api-json',
};
```

> Use `env.example.js` como base.

## Executar localmente

```bash
npm run start
```

ou:

```bash
python3 -m http.server 4173
```

## Verificação

```bash
npm run lint
```

## Deploy AWS

### S3 + CloudFront
1. Publicar os arquivos estáticos no bucket S3.
2. Criar distribuição CloudFront para o bucket.
3. Configurar fallback para `index.html`.
4. Definir `env.js` com URL final da API.

### CodeBuild / CodePipeline
- `buildspec.yml` incluído para pipeline de artefato estático.
