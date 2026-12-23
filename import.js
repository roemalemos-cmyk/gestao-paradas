// ============================================================
// IMPORTADOR DO HTML DA FÁBRICA (V2 - normalizado)
// ============================================================

window.Importador = {
  hmsParaMin(str) {
    if (!str) return 0;
    const p = String(str).trim().split(':').map(Number);
    if (p.length < 2) return 0;
    return (p[0] || 0) * 60 + (p[1] || 0) + (p[2] || 0) / 60;
  },

  dataBR(str) {
    if (!str) return '';
    const m = String(str).trim().match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (!m) return '';
    return `${m[3]}-${m[2]}-${m[1]}`;
  },

  // Normaliza nome de máquina: "PR - 70" / "PR-070" / "pr-70" -> "PR-70"
  normNome(s) {
    if (!s) return '';
    return String(s)
      .toUpperCase()
      .replace(/\s+/g, '')          // tira espaços
      .replace(/-/g, '-');          // mantém hífen
  },

  numBR(s) {
    if (!s) return 0;
    const n = parseFloat(String(s).replace(/\./g, '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  },

  lerHTML(textoHTML) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(textoHTML, 'text/html');
    const linhas = [...doc.querySelectorAll('tr')];
    const out = [];

    linhas.forEach(tr => {
      const tds = [...tr.querySelectorAll('td')].map(td => td.textContent.trim());
      if (tds.length < 15) return;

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

  parseParada(registro) {
    const limpo = String(registro).replace(/\s*\[.*?\]\s*/g, '').trim();
    const m = limpo.match(/^(\d+)\s*-\s*(.+)$/);
    if (m) return { cod: m[1], nome: m[2].trim() };
    return { cod: '', nome: limpo || 'Parada sem nome' };
  },

  categorizar(registro) {
    const r = String(registro).toLowerCase();
    if (/manut|quebra|falha mec|eletr|hidraul|pneumat/.test(r)) return 'ma';
    if (/processo|engenharia|teste|setup|ajuste/.test(r)) return 'pr';
    return 'op';
  }
};
