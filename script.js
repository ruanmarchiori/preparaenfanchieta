/* =====================================================================
   DADOS EDITÁVEIS: troque aqui e a página toda se atualiza.
   ===================================================================== */
const CONFIG = {
  preco: 36.99, // mesmo valor para os dois cadernos

  /* Página de compra de cada caderno (checkout automático: InfinitePay + PDF por e-mail).
     Quem libera a venda de cada caderno é a planilha (aba Config, "ID do PDF"): sem o PDF lá,
     a página de compra mostra "Em breve" e o link do grupo do WhatsApp. */
  linkCompraEnfermeiro: 'comprar.html?caderno=ENF',
  linkCompraTecnico: 'comprar.html?caderno=TEC',
  linkCompraCombo: 'comprar.html?caderno=ENF,TEC', // promoção dos 2 cadernos

  /* App da planilha de vendas: diz se a promoção dos 2 cadernos está ativa e qual o preço.
     A promoção só aparece quando os DOIS cadernos estiverem à venda na planilha. */
  app: 'https://script.google.com/macros/s/AKfycbxgiasctq3Oh_xgySZvMTWe5_PsK639J1LW0L-Saj3h3viDIr4I2dctkKlDgc1qiE6q/exec',
  linkReserva: 'https://chat.whatsapp.com/J3gs56NgzSqK2GQkw09Z9s?s=cl&p=i&mlu=4&ilr=4&iam=2',

  formasPagamento: 'Pagamento único · Pix ou cartão · PDF no seu e-mail',
  entrega: 'Logo depois da confirmação do pagamento, o caderno em PDF e o cronograma de estudos chegam no e-mail que você informar na compra.',
  fimInscricoes: '2026-12-14T23:59:59-03:00', // depois disso o aviso de inscrições abertas some sozinho
  prova: '2027-02-28T08:00:00-03:00' // prazo real do contador (horário de Brasília)
};

/* ===================================================================== */

document.documentElement.classList.add('js');

const brl = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const [precoInteiro, precoCentavos] = CONFIG.preco.toFixed(2).split('.');
const textos = {
  preco: `R$ ${brl(CONFIG.preco)}`,
  precoInteiro,
  precoCentavos: ',' + precoCentavos,
  formasPagamento: CONFIG.formasPagamento,
  entrega: CONFIG.entrega
};
document.querySelectorAll('[data-texto]').forEach((el) => {
  const v = textos[el.dataset.texto];
  if (v !== undefined) el.textContent = v;
});

/* Aviso de inscrições do concurso: some depois do último dia. */
if (Date.now() > new Date(CONFIG.fimInscricoes).getTime()) document.getElementById('avisoInscricoes')?.remove();

document.getElementById('ano').textContent = new Date().getFullYear();

/* ===== Compra: antes de ir para o pagamento, o aviso aparece de novo ===== */
const PRODUTOS = {
  enfermeiro: { nome: 'Caderno do Enfermeiro', link: CONFIG.linkCompraEnfermeiro },
  tecnico: { nome: 'Caderno do Técnico de Enfermagem', link: CONFIG.linkCompraTecnico },
  combo: { nome: 'Combo Enfermeiro + Técnico', link: CONFIG.linkCompraCombo, preco: '' }
};
const dialogo = document.getElementById('dialogoCompra');
const continuar = document.getElementById('dialogoContinuar');
document.querySelectorAll('[data-comprar]').forEach((botao) => {
  const p = PRODUTOS[botao.dataset.comprar];
  const destino = p.link || CONFIG.linkReserva;
  const externo = /^https?:/.test(destino); // a página de compra abre na mesma aba; o WhatsApp abre em outra
  botao.href = destino;
  if (externo) { botao.target = '_blank'; botao.rel = 'noopener'; } else { botao.removeAttribute('target'); }
  botao.addEventListener('click', (e) => {
    if (!dialogo || typeof dialogo.showModal !== 'function') return; // navegador antigo: segue direto
    e.preventDefault();
    document.getElementById('dialogoProduto').textContent = `${p.nome} · ${p.preco || textos.preco}`;
    continuar.href = destino;
    if (externo) { continuar.target = '_blank'; continuar.rel = 'noopener'; } else { continuar.removeAttribute('target'); }
    continuar.dataset.produto = botao.dataset.comprar;
    dialogo.showModal();
  });
});
continuar?.addEventListener('click', () => dialogo.close());

/* ===== Promoção dos 2 cadernos: aparece sozinha quando os dois estão à venda ===== */
fetch(`${CONFIG.app}?acao=info`, { cache: 'no-store' })
  .then((r) => r.json())
  .then((info) => {
    if (!info || !(info.combo > 0)) return;
    const [inteiro, centavos] = (info.combo / 100).toFixed(2).split('.');
    const pinta = (chave, valor) => document.querySelectorAll(`[data-combo="${chave}"]`).forEach((el) => { el.textContent = valor; });
    pinta('de', info.comboDe); pinta('inteiro', inteiro); pinta('centavos', ',' + centavos); pinta('economia', info.comboEconomia);
    PRODUTOS.combo.preco = info.comboTexto;
    const card = document.getElementById('produtoCombo');
    if (card) { card.hidden = false; requestAnimationFrame(() => card.classList.add('visivel')); }
  })
  .catch(() => {}); // sem resposta do app: a promoção simplesmente não aparece
/* Clicar fora da caixa também fecha. */
dialogo?.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });

/* ===== Contador até a prova (prazo real, nunca reinicia) ===== */
const prazo = new Date(CONFIG.prova).getTime();
const contador = document.getElementById('contador');
function textoContador(agora) {
  const resta = prazo - agora;
  if (resta <= 0) return 'É hoje!';
  const min = Math.ceil(resta / 60000);
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  if (d > 0) return h > 0 ? `${plural(d, 'dia', 'dias')} e ${plural(h, 'hora', 'horas')}` : plural(d, 'dia', 'dias');
  if (h > 0) return m > 0 ? `${plural(h, 'hora', 'horas')} e ${m} min` : plural(h, 'hora', 'horas');
  return `${m} min`;
}
function atualizarContador() {
  contador.textContent = textoContador(Date.now());
  if (Date.now() >= prazo) {
    contador.closest('.barra-topo').innerHTML = '<span>A prova do concurso é <strong>hoje</strong>. Boa prova!</span>';
    return;
  }
  setTimeout(atualizarContador, 60000 - (Date.now() % 60000) + 50);
}
atualizarContador();
window.textoContador = textoContador; // usado nos testes

/* ===== Aparecer ao rolar ===== */
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revelaveis = document.querySelectorAll('.revelar, .anima-linha');

/* Cascata: itens irmãos aparecem um depois do outro (no máximo 0,4 s de espera). */
revelaveis.forEach((el) => {
  const irmaos = [...el.parentElement.children].filter((x) => x.classList.contains('revelar'));
  const i = irmaos.indexOf(el);
  if (i > 0) el.style.setProperty('--atraso', `${Math.min(i * 0.08, 0.4)}s`);
});

/* Contagem animada dos números, quando aparecem na tela. */
function contar(el) {
  const fim = Number(el.dataset.contar);
  const formatar = (n) => n.toLocaleString('pt-BR');
  el.style.minWidth = `${formatar(fim).length}ch`;
  if (reduzir) { el.textContent = formatar(fim); return; }
  const duracao = 1200;
  const inicio = performance.now();
  const passo = (agora) => {
    const t = Math.min(1, (agora - inicio) / duracao);
    const suave = 1 - Math.pow(1 - t, 3);
    el.textContent = formatar(Math.round(fim * suave));
    if (t < 1) requestAnimationFrame(passo);
  };
  el.textContent = '0';
  requestAnimationFrame(passo);
}
const contadores = document.querySelectorAll('[data-contar]');
if ('IntersectionObserver' in window && !reduzir) {
  const obsNum = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) { contar(e.target); obsNum.unobserve(e.target); } });
  }, { threshold: 0.6 });
  contadores.forEach((el) => obsNum.observe(el));
} else {
  contadores.forEach(contar);
}

/* Barra de progresso da leitura. */
const progresso = document.getElementById('progresso');
let pedidoProgresso = 0;
function atualizarProgresso() {
  pedidoProgresso = 0;
  const total = document.documentElement.scrollHeight - innerHeight;
  progresso.style.transform = `scaleX(${total > 0 ? Math.min(1, scrollY / total) : 0})`;
}
addEventListener('scroll', () => { if (!pedidoProgresso) pedidoProgresso = requestAnimationFrame(atualizarProgresso); }, { passive: true });
atualizarProgresso();
if (reduzir || !('IntersectionObserver' in window)) {
  revelaveis.forEach((el) => el.classList.add('visivel'));
} else {
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  revelaveis.forEach((el) => obs.observe(el));
}

/* ===== Barra fixa no celular: aparece depois do hero, some na escolha do caderno e na chamada final ===== */
const barra = document.getElementById('barraCelular');
const barraBotao = barra.querySelector('a');
let heroVisivel = true;
let cadernosVisivel = false;
let finalVisivel = false;
function atualizarBarra() {
  const mostrar = !heroVisivel && !cadernosVisivel && !finalVisivel;
  barra.classList.toggle('visivel', mostrar);
  barra.setAttribute('aria-hidden', String(!mostrar));
  barraBotao.tabIndex = mostrar ? 0 : -1;
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { heroVisivel = e.isIntersecting; atualizarBarra(); }).observe(document.getElementById('topo'));
  new IntersectionObserver(([e]) => { cadernosVisivel = e.isIntersecting; atualizarBarra(); }).observe(document.getElementById('cadernos'));
  new IntersectionObserver(([e]) => { finalVisivel = e.isIntersecting; atualizarBarra(); }).observe(document.getElementById('final'));
}

/* ===== Quiz: uma pergunta por vez, comentário na hora, funciona só com teclado ===== */
const PERGUNTAS = [
  {
    texto: 'Qual lei regulamenta o exercício profissional da enfermagem?',
    opcoes: ['Lei 8.080/1990', 'Lei 7.498/1986', 'Lei 8.142/1990', 'Lei 6.259/1975'],
    certa: 1,
    explicacao: 'A Lei 8.080 é a Lei Orgânica da Saúde; a 7.498/86 trata do exercício da enfermagem.'
  },
  {
    texto: 'Na escala de Braden, quanto MENOR a pontuação, o que acontece com o risco de lesão por pressão?',
    opcoes: ['Diminui', 'Não muda', 'Aumenta', 'Depende só da idade'],
    certa: 2,
    explicacao: 'A Braden vai de 6 a 23 pontos: quanto menor a soma, maior o risco de lesão por pressão.'
  },
  {
    texto: 'Qual é a primeira meta internacional de segurança do paciente?',
    opcoes: ['Higiene das mãos', 'Cirurgia segura', 'Identificar corretamente o paciente', 'Prevenir quedas'],
    certa: 2,
    explicacao: 'A meta 1 é identificar o paciente corretamente; higiene das mãos é a meta 5.'
  }
];
const quiz = document.getElementById('quizCaixa');
let atual = 0;
let acertos = 0;

function mostrarPergunta() {
  const p = PERGUNTAS[atual];
  quiz.innerHTML = `
    <p class="quiz-progresso">Pergunta ${atual + 1} de ${PERGUNTAS.length}</p>
    <p class="quiz-pergunta" id="quizPergunta" tabindex="-1">${p.texto}</p>
    <div class="quiz-opcoes" role="group" aria-labelledby="quizPergunta">
      ${p.opcoes.map((o, i) => `<button type="button" class="quiz-opcao" data-i="${i}"><span class="quiz-letra" aria-hidden="true">${'ABCD'[i]}</span><span>${o}</span></button>`).join('')}
    </div>
    <div class="quiz-feedback hidden" role="status" aria-live="polite"></div>
    <div class="quiz-acoes hidden"><button type="button" class="quiz-proxima">${atual < PERGUNTAS.length - 1 ? 'Próxima pergunta' : 'Ver resultado'}</button></div>`;
  quiz.querySelectorAll('.quiz-opcao').forEach((b) => b.addEventListener('click', () => responder(Number(b.dataset.i))));
  quiz.querySelector('.quiz-proxima').addEventListener('click', proxima);
}

function responder(i) {
  const p = PERGUNTAS[atual];
  const botoes = quiz.querySelectorAll('.quiz-opcao');
  botoes.forEach((b) => { b.disabled = true; });
  botoes[p.certa].classList.add('certa');
  const fb = quiz.querySelector('.quiz-feedback');
  if (i === p.certa) {
    acertos++;
    fb.className = 'quiz-feedback ok';
    fb.textContent = `Isso! ${p.explicacao}`;
  } else {
    botoes[i].classList.add('errada');
    fb.className = 'quiz-feedback erro';
    fb.textContent = `Quase. A certa é a letra ${'ABCD'[p.certa]}. ${p.explicacao}`;
  }
  const acoes = quiz.querySelector('.quiz-acoes');
  acoes.classList.remove('hidden');
  acoes.querySelector('button').focus();
}

function proxima() {
  atual++;
  if (atual < PERGUNTAS.length) {
    mostrarPergunta();
    quiz.querySelector('.quiz-pergunta').focus();
    return;
  }
  /* Frase muda conforme o número de acertos. */
  const RESULTADOS = {
    3: 'Mandou bem! Agora imagine treinar assim em 200 questões, com o comentário de cada uma.',
    2: 'Quase lá! Faltou uma, e na prova cada questão específica vale 3,5 pontos. É nesse detalhe que a vaga é decidida.',
    outros: 'Questões assim fazem diferença na classificação. Com o gabarito comentado, você entende cada uma.'
  };
  const frase = RESULTADOS[acertos] || RESULTADOS.outros;
  quiz.innerHTML = `
    <div class="quiz-resultado">
      <p class="quiz-pergunta" tabindex="-1">Você acertou ${acertos} de ${PERGUNTAS.length}.</p>
      <p>${frase}</p>
      <a class="botao botao-grande" href="#cadernos">Quero treinar com 200 questões comentadas</a>
    </div>`;
  quiz.querySelector('.quiz-pergunta').focus();
}
mostrarPergunta();
