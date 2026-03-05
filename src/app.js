import { Api, API_BASE_URL, OPENAPI_PATH } from './api.js';

const el = {
  kpiUsuarios: document.getElementById('kpi-usuarios'),
  kpiMotoristas: document.getElementById('kpi-motoristas'),
  kpiViagens: document.getElementById('kpi-viagens'),
  kpiReservas: document.getElementById('kpi-reservas'),
  apiStatus: document.getElementById('api-status'),
  apiBase: document.getElementById('api-base'),
  listaViagens: document.getElementById('lista-viagens'),
  listaUsuarios: document.getElementById('lista-usuarios'),
  listaMotoristas: document.getElementById('lista-motoristas'),
  listaPresidios: document.getElementById('lista-presidios'),
  filtroViagem: document.getElementById('filtro-viagem'),
  reservaForm: document.getElementById('reserva-form'),
  reservaFeedback: document.getElementById('reserva-feedback'),
  endpointSelect: document.getElementById('endpoint-select'),
  pathParams: document.getElementById('path-params'),
  queryParams: document.getElementById('query-params'),
  bodyJson: document.getElementById('body-json'),
  endpointOutput: document.getElementById('endpoint-output'),
  syncOpenApiBtn: document.getElementById('sync-openapi'),
};

let operations = [];

el.apiBase.textContent = `Base URL: ${API_BASE_URL} | OpenAPI: ${OPENAPI_PATH}`;

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

function card(title, lines = []) {
  return `<div class="item"><strong>${title}</strong>${lines.map((line) => `<small>${line}</small>`).join('')}</div>`;
}

function parseJsonInput(raw, fallback = {}) {
  if (!raw || !raw.trim()) return fallback;
  return JSON.parse(raw);
}

function setOutput(value, isError = false) {
  el.endpointOutput.textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  el.endpointOutput.style.border = isError ? '1px solid #b54708' : '1px solid #22346f';
}

function renderViagens(viagens) {
  if (!viagens.length) {
    el.listaViagens.innerHTML = card('Nenhuma viagem encontrada', ['Tente outro filtro ou verifique disponibilidade.']);
    return;
  }

  el.listaViagens.innerHTML = viagens.map((v) => card(v.presidioNome || 'Presídio não informado', [
    `ID: ${v.id || '-'}`,
    `Motorista: ${v.motoristaNome || v.motorista?.nome || '-'}`,
    `Saída: ${v.dataSaida ? dataHora.format(new Date(v.dataSaida)) : '-'}`,
    `Vagas: ${v.vagasDisponiveis ?? '-'} • Valor: ${v.valor ? moeda.format(v.valor) : '-'}`,
  ])).join('');
}

function renderColecao(container, list, titleFn, descFn) {
  if (!list.length) {
    container.innerHTML = card('Sem dados retornados', ['Endpoint respondeu vazio.']);
    return;
  }
  container.innerHTML = list.map((item) => card(titleFn(item), descFn(item))).join('');
}

async function loadManagerData() {
  const [usuarios, motoristas, presidios] = await Promise.all([
    Api.listarUsuarios(),
    Api.listarMotoristas(),
    Api.listarPresidios(),
  ]);

  renderColecao(
    el.listaUsuarios,
    usuarios,
    (u) => `${u.nome || 'Usuário'} (${u.status || '-'})`,
    (u) => [`ID: ${u.id || '-'}`, `Email: ${u.email || '-'}`, `Perfis: ${(u.perfis || []).join(', ') || '-'}`],
  );

  renderColecao(
    el.listaMotoristas,
    motoristas,
    (m) => m.nome || m.usuario?.nome || 'Motorista',
    (m) => [`ID: ${m.id || m.usuarioId || '-'}`, `Placa: ${m.veiculoPlaca || '-'}`, `Aprovado: ${m.aprovado ? 'Sim' : 'Não'}`],
  );

  renderColecao(
    el.listaPresidios,
    presidios,
    (p) => p.nome || 'Presídio',
    (p) => [`Cidade/UF: ${p.cidade || '-'} / ${p.estado || '-'}`, `Regras: ${p.regrasVestimenta || 'Não informado'}`],
  );
}

async function loadOperations() {
  operations = await Api.carregarOpenApi();
  el.endpointSelect.innerHTML = operations
    .map((op, index) => `<option value="${index}">${op.method} ${op.path} • ${op.summary}</option>`)
    .join('');
  setOutput({ endpointsDescobertos: operations.length, message: 'OpenAPI sincronizado com sucesso.' });
}

async function boot() {
  const [health, dashboard, viagens] = await Promise.all([
    Api.healthcheck(),
    Api.dashboard(),
    Api.listarViagens(),
  ]);

  el.apiStatus.textContent = health.status === 'offline' ? 'Offline' : 'Online';
  el.kpiUsuarios.textContent = dashboard.usuariosAtivos ?? 0;
  el.kpiMotoristas.textContent = dashboard.motoristasAprovados ?? 0;
  el.kpiViagens.textContent = dashboard.viagensAtivas ?? 0;
  el.kpiReservas.textContent = dashboard.reservasConfirmadas ?? 0;
  renderViagens(viagens);

  await loadManagerData();
  await loadOperations();
}

el.filtroViagem.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const presidio = document.getElementById('presidioBusca').value.trim();
  const viagens = await Api.listarViagens(presidio);
  renderViagens(viagens);
});

el.reservaForm.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const data = new FormData(el.reservaForm);
  const payload = {
    viagemId: data.get('viagemId'),
    passageiroId: data.get('passageiroId'),
    quantidadeVagas: Number(data.get('quantidadeVagas')),
  };

  try {
    const response = await Api.criarReserva(payload);
    el.reservaFeedback.className = 'feedback ok';
    el.reservaFeedback.textContent = `Reserva criada: ${response?.protocolo || response?.id || 'ok'}`;
    el.reservaForm.reset();
  } catch (error) {
    el.reservaFeedback.className = 'feedback warn';
    el.reservaFeedback.textContent = error.message;
  }
});

document.querySelectorAll('[data-load]').forEach((button) => {
  button.addEventListener('click', () => loadManagerData().catch((e) => setOutput(e.message, true)));
});

el.syncOpenApiBtn.addEventListener('click', () => loadOperations().catch((e) => setOutput(e.message, true)));

document.getElementById('run-endpoint').addEventListener('click', async () => {
  const selected = operations[Number(el.endpointSelect.value)];
  if (!selected) {
    setOutput('Nenhum endpoint selecionado.', true);
    return;
  }

  try {
    const response = await Api.executarOperacao({
      method: selected.method,
      path: selected.path,
      pathParams: parseJsonInput(el.pathParams.value, {}),
      queryParams: parseJsonInput(el.queryParams.value, {}),
      body: parseJsonInput(el.bodyJson.value, {}),
    });
    setOutput(response ?? { ok: true, empty: true });
  } catch (error) {
    setOutput(error.message, true);
  }
});

boot().catch((error) => {
  el.apiStatus.textContent = 'Erro ao inicializar';
  setOutput(error.message, true);
});
