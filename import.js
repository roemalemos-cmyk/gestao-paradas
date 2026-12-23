// ============================================================
// IMPORTADOR DO HTML DA FÁBRICA
// Lê o relatório de apontamentos e importa para o Supabase
// ============================================================

window.Importador = {
  // Converte HH:MM:SS para minutos decimais
  hmsParaMin(str) {
    if (!str) return 0;
    const p = String(str).trim().split(':').map(Number);
    if (p.length < 2) return 0;
    return (p[0] || 0) * 60 + (p[1] || 0) + (p[2] || 0) / 60;
  },

  // Converte 01/09/2026 para 2026-09-01
  dataBR(str) {
    if (!str) return '';
    const s = String(str).trim();
    const m = s.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (!m) return '';
    return `${m[3]}-${m[2]}-${m[1]}`;
  },

  // Lê o HTML e devolve uma lista de linhas estruturadas
  lerHTML(textoHTML) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(textoHTML, 'text/html');
    const linhas = [...doc.querySelectorAll('tr')];
    const out = [];

    linhas.forEach(tr => {
      const tds = [...tr.querySelectorAll('td')].map(td => td.textContent.trim());
      if (tds.length < 15) return;

      // Estrutura do HTML da fábrica:
      // 0: &nbsp; | 1: Máquina | 2: Data | 3: Hora início | 4: Hora término
      // 5: Hora | 6: Turno | 7: Registro | 8: Ordem Produção (OP) | 9: Descrição produto
      // 10: Operador | 11: Operação | 12: Duração | 13: Produção Prevista | 14: Produção | 15: Rejeitado | 16: Boas
      const maquina = tds[1] || '';
      const data = this.dataBR(tds[2]);
      if (!maquina || !data) return;

      const inicio = tds[3] || '';
      const fim = tds[4] || '';
      const turno = tds[6] || '';
      const registro = tds[7] || '';
      const of = tds[8] || '';
      const operacao = parseInt(tds[11]) || 0;
      const duracao = this.hmsParaMin(tds[12]);
      const previsto = this.numBR(tds[13]);
      const produzido = this.numBR(tds[14]);
      const rejeitado = this.numBR(tds[15]);
      const boas = this.numBR(tds[16]);

      const isProducao = /^produ/i.test(registro);

      out.push({
        maquina, data, inicio, fim, turno, registro,
        of, operacao, duracao, previsto, produzido, rejeitado, boas,
        isProducao
      });
    });

    return out;
  },

  numBR(s) {
    if (!s) return 0;
    const n = parseFloat(String(s).replace(/\./g, '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  },

  // Extrai código e nome da parada do texto "0012 - SEM EXPEDIENTE [ Parada Prevista ]"
  parseParada(registro) {
    const limpo = String(registro).replace(/\s*\[.*?\]\s*/g, '').trim();
    const m = limpo.match(/^(\d+)\s*-\s*(.+)$/);
    if (m) return { cod: m[1], nome: m[2].trim() };
    return { cod: '', nome: limpo || 'Parada sem nome' };
  },

  // Categoria heurística da parada
  categorizar(registro) {
    const r = String(registro).toLowerCase();
    if (/manut|quebra|falha mec|eletr|hidraul|pneumat/.test(r)) return 'ma';
    if (/processo|engenharia|teste|setup|ajuste/.test(r)) return 'pr';
    return 'op';
  }
};
