// ==========================================================================
// service-reports.js — SIGE-Tech v72 (Relatórios, PDF Limpo, Excel, WhatsApp & E-mail)
// Atualizado: ordem alfabética obrigatória pelo nome do aluno + envio direto
// ==========================================================================

(function () {
  function sortLoansAlphabetically(loans) {
    return [...(Array.isArray(loans) ? loans : [])].sort((a, b) => {
      const nameA = String(a.studentName || a.aluno || a.name || '').trim();
      const nameB = String(b.studentName || b.aluno || b.name || '').trim();
      return nameA.localeCompare(nameB, 'pt-BR', { sensitivity: 'base' });
    });
  }

  window.buildOrderedReportText = function (orderedLoans, schoolName, className, slotName) {
    const linhas = (orderedLoans || []).map((item, idx) => {
      const aluno = item.studentName || item.aluno || '-';
      const equip = item.equipLabel || `${item.category || 'Equip.'} ${item.brand || ''} #${item.num || '-'}`.trim();
      const sn = item.serial || item.sn || '-';
      const status = item.returnedAt ? 'DEVOLVIDO' : 'EM USO';
      return `${idx + 1}. ${aluno} | ${equip} (SN: ${sn}) | ${status}`;
    });

    return [
      `*SIGE-Tech — Relatório de Uso em Sala*`,
      `Escola: ${schoolName || 'Unidade Escolar'}`,
      `Turma: ${className || 'Todas as Turmas'} | Aulas: ${slotName || '-'}`,
      `Emissão: ${new Date().toLocaleString('pt-BR')}`,
      `Total de registros: ${linhas.length}`,
      ``,
      ...(linhas.length ? linhas : ['Nenhum registro selecionado.'])
    ].join('\n');
  };

  window.sendReportWhatsApp = function () {
    const sc = typeof window.getSchool === 'function' ? window.getSchool() : null;
    const defaultPhone = sc?.whatsapp || sc?.phone || '';
    const phone = prompt('Informe o WhatsApp da escola (DDD + Número, ex.: 11999999999):', defaultPhone);
    if (!phone) return;
    const cleanPhone = String(phone).replace(/\D/g, '');
    if (!cleanPhone) {
      alert('Número de WhatsApp inválido.');
      return;
    }
    const text = window.buildOrderedReportText(
      window._lastReportLoans || [],
      window._lastReportSchool || sc?.name || '-',
      window._lastReportClass || 'Todas as Turmas',
      window._lastReportSlot || '-'
    );
    const prefix = cleanPhone.startsWith('55') ? '' : '55';
    window.open(`https://wa.me/${prefix}${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  window.sendReportSchoolEmail = function () {
    const sc = typeof window.getSchool === 'function' ? window.getSchool() : null;
    const defaultEmail = sc?.email || '';
    const schoolEmail = prompt('Informe o e-mail institucional da escola:', defaultEmail);
    if (!schoolEmail) return;
    const subject = encodeURIComponent(`Relatório de Uso de Equipamentos — ${window._lastReportClass || 'Sala'}`);
    const body = encodeURIComponent(
      window.buildOrderedReportText(
        window._lastReportLoans || [],
        window._lastReportSchool || sc?.name || '-',
        window._lastReportClass || 'Todas as Turmas',
        window._lastReportSlot || '-'
      )
    );
    window.location.href = `mailto:${encodeURIComponent(schoolEmail)}?subject=${subject}&body=${body}`;
  };

  window.printCleanManagementReport = function (customLoans, options = {}) {
    const sc = typeof window.getSchool === 'function' ? window.getSchool() : null;
    const schoolName = options.schoolName || sc?.name || 'Unidade Escolar';
    const className = options.className || 'Todas as Turmas';
    const slotName = options.slotName || '1ª Aula';
    const rawLoans = Array.isArray(customLoans)
      ? customLoans
      : (Array.isArray(sc?.loans) ? sc.loans : []);

    // Ordenação alfabética pelo nome do aluno
    const orderedLoans = sortLoansAlphabetically(rawLoans);

    // Salva para envio via WhatsApp / E-mail
    window._lastReportLoans = orderedLoans;
    window._lastReportSchool = schoolName;
    window._lastReportClass = className;
    window._lastReportSlot = slotName;

    const total = orderedLoans.length;
    const returned = orderedLoans.filter(l => !!l.returnedAt).length;
    const inUse = total - returned;
    const teacherName = window.appState?.currentSession?.name || window.appState?.currentUser?.name || 'Professor / Responsável';

    const rowsHtml = orderedLoans.length
      ? orderedLoans.map((l, idx) => {
          const aluno = l.studentName || l.aluno || '-';
          const ra = l.studentRa || l.ra || '';
          const turma = l.className || className;
          const aula = l.slot || slotName;
          const eqCat = l.category || 'EQUIPAMENTO';
          const eqBrand = l.brand || '';
          const eqNum = l.num != null ? `Nº ${String(l.num).padStart(2, '0')}` : '-';
          const eqSn = l.serial || '-';
          const retDate = l.date || (l.createdAt ? String(l.createdAt).slice(0, 10) : '-');
          const devDate = l.returnedAt ? String(l.returnedAt).slice(0, 10) : '-';
          const statusHtml = l.returnedAt
            ? '<span style="background:#dcfce7;color:#166534;padding:3px 8px;border-radius:999px;font-weight:700;font-size:11px;">DEVOLVIDO</span>'
            : '<span style="background:#fef3c7;color:#92400e;padding:3px 8px;border-radius:999px;font-weight:700;font-size:11px;">EM USO</span>';
          return `
            <tr>
              <td style="text-align:center;">${idx + 1}</td>
              <td><strong>${aluno}</strong>${ra ? `<br><small style="color:#64748b;">RA: ${ra}</small>` : ''}</td>
              <td>${turma}<br><small style="color:#64748b;">${aula}</small></td>
              <td><strong>${eqCat}</strong><br><small style="color:#64748b;">${eqBrand}</small></td>
              <td>${eqNum}<br><small style="color:#64748b;">SN: ${eqSn}</small></td>
              <td>Ret: ${retDate}<br>Dev: ${devDate}</td>
              <td style="text-align:center;">${statusHtml}</td>
              <td style="min-width:110px;"></td>
            </tr>`;
        }).join('')
      : `<tr><td colspan="8" style="text-align:center;color:#64748b;padding:18px;">Nenhum registro de empréstimo encontrado.</td></tr>`;

    const reportHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Empréstimo e Conferência — SIGE-Tech</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 24px; }
    .no-print { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .btn-r { border: 0; border-radius: 8px; padding: 9px 14px; font-weight: 700; color: #fff; cursor: pointer; font-size: 13px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #0f2b48; padding-bottom: 10px; margin-bottom: 12px; }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 14px 0; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; text-align: center; }
    .kpi small { color: #64748b; font-weight: 700; display: block; font-size: 11px; }
    .kpi strong { font-size: 22px; color: #0f2b48; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; }
    th { background: #0f2b48; color: #fff; font-size: 11px; text-transform: uppercase; }
    .obs { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; min-height: 56px; margin-top: 14px; font-size: 12px; }
    .sig { margin-top: 38px; text-align: center; font-size: 12px; }
    .sig-line { width: 280px; border-top: 1px solid #0f172a; margin: 0 auto 6px; }
    @media print { .no-print { display: none !important; } body { margin: 10px; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button type="button" class="btn-r" style="background:#0f2b48;" onclick="window.print()">🖨️ Imprimir / Salvar PDF</button>
    <button type="button" class="btn-r" style="background:#16a34a;" onclick="window.opener ? window.opener.sendReportWhatsApp() : sendReportWhatsApp()">📲 Enviar por WhatsApp</button>
    <button type="button" class="btn-r" style="background:#2563eb;" onclick="window.opener ? window.opener.sendReportSchoolEmail() : sendReportSchoolEmail()">✉️ Enviar para E-mail da Escola</button>
  </div>
  <div class="hdr">
    <div>
      <strong style="font-size:20px;color:#0f2b48;">SIGETECH</strong><br />
      <span style="font-size:11px;color:#475569;">SISTEMA DE GESTÃO TECNOLÓGICA ESCOLAR • ${schoolName}</span>
    </div>
    <div style="text-align:right;">
      <strong style="font-size:16px;">Relatório de Empréstimo e Conferência de Equipamentos</strong><br />
      <span style="font-size:11px;color:#475569;">DOCUMENTO: CONTROLE DE SALA / LABORATÓRIO • ORDEM ALFABÉTICA</span>
    </div>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:12px;color:#334155;">
    <span><strong>Turma:</strong> ${className} &nbsp;|&nbsp; <strong>Aulas:</strong> ${slotName}</span>
    <span><strong>Emissão:</strong> ${new Date().toLocaleString('pt-BR')}</span>
  </div>
  <div class="kpis">
    <div class="kpi"><small>TOTAL DE REGISTROS</small><strong>${total}</strong></div>
    <div class="kpi"><small>EM USO (PENDENTES)</small><strong style="color:#d97706;">${inUse}</strong></div>
    <div class="kpi"><small>DEVOLVIDOS</small><strong style="color:#16a34a;">${returned}</strong></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="text-align:center;width:40px;">Nº</th>
        <th>Aluno / RA</th>
        <th>Turma / Aula</th>
        <th>Equipamento / Marca</th>
        <th>Nº / SN</th>
        <th>Retirada / Devolução</th>
        <th style="text-align:center;">Status</th>
        <th>Assinatura / Conf.</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="obs"><strong>Observações da Aula / Ocorrências:</strong></div>
  <div class="sig">
    <div class="sig-line"></div>
    <strong>${teacherName}</strong> — Professor / Responsável
  </div>
</body>
</html>`;

    const w = window.open('', '_blank', 'width=1024,height=768');
    if (!w) {
      alert('Permita pop-ups no navegador para abrir o relatório.');
      return;
    }
    w.document.open();
    w.document.write(reportHtml);
    w.document.close();
  };

  window.exportFullReportExcel = function () {
    const sc = typeof window.getSchool === 'function' ? window.getSchool() : null;
    if (!sc) {
      alert('Nenhuma escola ativa selecionada.');
      return;
    }
    const orderedLoans = sortLoansAlphabetically(sc.loans || []);
    if (typeof window.XLSX === 'undefined') {
      alert('Biblioteca XLSX não carregada.');
      return;
    }
    const rows = orderedLoans.map((l, idx) => ({
      'Nº': idx + 1,
      'Aluno': l.studentName || l.aluno || '-',
      'RA': l.studentRa || l.ra || '-',
      'Turma': l.className || '-',
      'Aula': l.slot || '-',
      'Equipamento': l.category || '-',
      'Marca': l.brand || '-',
      'S/N': l.serial || '-',
      'Retirada': l.date || '-',
      'Status': l.returnedAt ? 'DEVOLVIDO' : 'EM USO'
    }));
    const ws = window.XLSX.utils.json_to_sheet(rows);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'Relatório');
    window.XLSX.writeFile(wb, `SIGE-Tech_Relatorio_${sc.cie || 'escola'}.xlsx`);
  };
})();
