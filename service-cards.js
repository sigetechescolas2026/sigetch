// ==========================================================================
// service-cards.js — SIGE-Tech v72 (Carteirinhas Estudantis CR80)
// Atualizado: logos fixos removidos da frente e verso + upload manual de logo
// ==========================================================================

(function () {
  function getLogoKey(position) {
    const sc = typeof window.getSchool === 'function' ? window.getSchool() : null;
    return `sigetech_card_logo_${position}_${sc?.id || 'default'}`;
  }

  window.uploadCardLogo = function (event, position) {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        localStorage.setItem(getLogoKey(position), e.target.result);
        window.renderCardsView();
      } catch (err) {
        alert('Imagem muito grande para salvar no navegador. Use uma imagem menor.');
      }
    };
    reader.readAsDataURL(file);
  };

  window.clearCardLogo = function (position) {
    localStorage.removeItem(getLogoKey(position));
    window.renderCardsView();
  };

  window.getCardLogoHtml = function (position, altText) {
    const dataUrl = localStorage.getItem(getLogoKey(position));
    if (!dataUrl) return '';
    const maxH = position === 'header' ? '38px' : '22px';
    return `<img src="${dataUrl}" alt="${altText}" style="max-height:${maxH};max-width:130px;object-fit:contain;border-radius:4px;" />`;
  };

  function buildSingleCardPairHtml(student, school, className) {
    const schoolName = school?.name || 'NOME DA UNIDADE ESCOLAR';
    const cie = school?.cie || '000000';
    const year = school?.year || 2026;
    const studentName = student?.name || 'NOME DO ESTUDANTE';
    const ra = student?.ra || '000000000-0 / SP';
    const num = student?.num != null ? student.num : '-';
    const headerLogo = window.getCardLogoHtml('header', 'Logo da Escola');
    const footerLogo = window.getCardLogoHtml('footer', 'Logo Rodapé');

    const photoHtml = student?.photo
      ? `<img src="${student.photo}" alt="Foto" style="width:100%;height:100%;object-fit:cover;" />`
      : `<span>FOTO 3x4</span>`;

    return `
      <div class="cr80-pair" style="margin-bottom:18px;page-break-inside:avoid;">
        <!-- FRENTE (sem logos fixos) -->
        <div class="cr80-card">
          <div class="cr80-top">
            ${headerLogo ? `<div>${headerLogo}</div>` : ''}
            <div class="cr80-school-info">
              <strong>${schoolName.toUpperCase()}</strong>
              <small>IDENTIFICAÇÃO ESTUDANTIL • CIE: ${cie} • ${year}</small>
            </div>
            <span style="background:#16a34a;padding:3px 7px;border-radius:6px;font-size:10px;font-weight:700;">Unitário</span>
          </div>
          <div class="cr80-body">
            <div class="cr80-photo-box">${photoHtml}</div>
            <div class="cr80-student-data">
              <strong>${studentName.toUpperCase()}</strong>
              <span><b>Turma:</b> ${className || '-'}</span>
              <span><b>Nº:</b> ${num}</span>
              <span><b>RA:</b> ${ra}</span>
            </div>
            <div class="cr80-qr-box">QR CODE</div>
          </div>
          <div class="cr80-footer">
            <div>${footerLogo}</div>
            <span>SIGE-TECH</span>
          </div>
        </div>

        <!-- VERSO (sem logos fixos) -->
        <div class="cr80-card">
          <div class="cr80-top">
            <strong style="font-size:12.5px;">REGRAS DE USO DO EQUIPAMENTO</strong>
            <strong style="color:#facc15;font-size:12.5px;">${year}</strong>
          </div>
          <div class="cr80-back-body">
            <ul>
              <li><strong>Uso pedagógico:</strong> utilizar o equipamento exclusivamente para atividades escolares orientadas pelo professor.</li>
              <li><strong>Cuidado e conservação:</strong> não remover etiquetas patrimoniais, não apoiar objetos pesados e manter as mãos limpas.</li>
              <li><strong>Devolução obrigatória:</strong> devolver o aparelho ao final da aula no estado em que recebeu.</li>
              <li><strong>Avaria ou extravio:</strong> comunicar imediatamente o professor, a Gestão ou o PROATI.</li>
            </ul>
          </div>
          <div class="cr80-footer">
            <div>${footerLogo}</div>
            <span>SIGE-TECH</span>
          </div>
        </div>
      </div>`;
  }

  window.renderCardsView = function () {
    const container = document.getElementById('cardsPreviewContainer');
    if (!container) return;

    const sc = typeof window.getSchool === 'function' ? window.getSchool() : null;
    const selectEl = document.getElementById('cardsClassSelect');
    const classes = Array.isArray(sc?.classes) ? sc.classes : [];

    if (selectEl && selectEl.options.length === 0 && classes.length > 0) {
      selectEl.innerHTML = classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }

    const selectedClassId = selectEl?.value;
    const selectedClass = classes.find(c => String(c.id) === String(selectedClassId)) || classes[0] || null;
    const students = selectedClass && Array.isArray(selectedClass.students) ? selectedClass.students : [];

    if (students.length === 0) {
      // Prévia limpa sem logos fixos
      container.innerHTML = buildSingleCardPairHtml(
        { name: 'NOME DO ESTUDANTE', ra: '000000000-0 / SP', num: 1 },
        sc,
        selectedClass?.name || 'Turma Exemplo'
      );
      return;
    }

    container.innerHTML = students
      .slice()
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', { sensitivity: 'base' }))
      .map((st, idx) => buildSingleCardPairHtml(Object.assign({ num: idx + 1 }, st), sc, selectedClass.name))
      .join('');
  };

  window.printStudentCards = function () {
    window.print();
  };
})();
