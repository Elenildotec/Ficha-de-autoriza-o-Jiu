/* global SignaturePad, jspdf */

document.addEventListener('DOMContentLoaded', function () {

  // ============================================================
  // DATA AUTOMATICA + LOCAL PADRAO
  // ============================================================
  document.getElementById('dataAssinatura').value =
    new Date().toISOString().split('T')[0];

  document.getElementById('localAssinatura').value = 'Guarulhos - SP';

  // ============================================================
  // 1. SIGNATURE PAD
  // ============================================================
  var canvas = document.getElementById('signatureCanvas');

  var sigPad = new SignaturePad(canvas, {
    minWidth: 1.5,
    maxWidth: 3,
    penColor: '#1a3a5c'
  });

  function resizeCanvas() {
    var ratio = Math.max(window.devicePixelRatio || 1, 1);
    var data = sigPad.toData();
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    sigPad.clear();
    if (data) {
      sigPad.fromData(data);
    }
  }

  window.addEventListener('resize', function () {
    setTimeout(resizeCanvas, 200);
  });

  resizeCanvas();

  document.getElementById('clearSignature').addEventListener('click', function () {
    sigPad.clear();
    clearError('signature');
  });

  // ============================================================
  // 2. MASCARA RG
  // ============================================================
  var rgInput = document.getElementById('rg');

  rgInput.addEventListener('input', function () {
    var v = rgInput.value.replace(/[^0-9a-zA-Z]/g, '').toUpperCase();

    if (v.length > 9) {
      v = v.slice(0, 9);
    }

    if (v.length > 8) {
      v = v.slice(0, 2) + '.' + v.slice(2, 5) + '.' + v.slice(5, 8) + '-' + v.slice(8, 9);
    } else if (v.length > 5) {
      v = v.slice(0, 2) + '.' + v.slice(2, 5) + '.' + v.slice(5);
    } else if (v.length > 2) {
      v = v.slice(0, 2) + '.' + v.slice(2);
    }

    rgInput.value = v;
    validateRG();
  });

  function validateRG() {
    var raw = rgInput.value.replace(/[.\-]/g, '');
    if (raw.length < 7) {
      setInvalid(rgInput, 'err-rg', 'RG invalido (minimo 7 caracteres).');
      clearMsg('ok-rg');
      return false;
    }
    setValid(rgInput, 'err-rg');
    setSuccess('ok-rg', '✔ RG valido');
    return true;
  }

  // ============================================================
  // 3. MASCARA + VALIDACAO CPF
  // ============================================================
  var cpfInput = document.getElementById('cpf');

  cpfInput.addEventListener('input', function () {
    var v = cpfInput.value.replace(/[^0-9]/g, '');

    if (v.length > 11) {
      v = v.slice(0, 11);
    }

    if (v.length > 9) {
      v = v.slice(0, 3) + '.' + v.slice(3, 6) + '.' + v.slice(6, 9) + '-' + v.slice(9);
    } else if (v.length > 6) {
      v = v.slice(0, 3) + '.' + v.slice(3, 6) + '.' + v.slice(6);
    } else if (v.length > 3) {
      v = v.slice(0, 3) + '.' + v.slice(3);
    }

    cpfInput.value = v;
    validateCPF();
  });

  function cpfIsValid(cpf) {
    cpf = cpf.replace(/[^0-9]/g, '');

    if (cpf.length !== 11) {
      return false;
    }

    var allEqual = true;
    for (var k = 1; k < 11; k++) {
      if (cpf.charAt(k) !== cpf.charAt(0)) {
        allEqual = false;
        break;
      }
    }
    if (allEqual) {
      return false;
    }

    var sum = 0;
    var i;
    for (i = 0; i < 9; i++) {
      sum += parseInt(cpf.charAt(i), 10) * (10 - i);
    }
    var r = (sum * 10) % 11;
    if (r === 10 || r === 11) {
      r = 0;
    }
    if (r !== parseInt(cpf.charAt(9), 10)) {
      return false;
    }

    sum = 0;
    for (i = 0; i < 10; i++) {
      sum += parseInt(cpf.charAt(i), 10) * (11 - i);
    }
    r = (sum * 10) % 11;
    if (r === 10 || r === 11) {
      r = 0;
    }

    return r === parseInt(cpf.charAt(10), 10);
  }

  function validateCPF() {
    var raw = cpfInput.value.replace(/[^0-9]/g, '');
    if (raw.length < 11) {
      setInvalid(cpfInput, 'err-cpf', 'CPF incompleto.');
      clearMsg('ok-cpf');
      return false;
    }
    if (!cpfIsValid(raw)) {
      setInvalid(cpfInput, 'err-cpf', 'CPF invalido.');
      clearMsg('ok-cpf');
      return false;
    }
    setValid(cpfInput, 'err-cpf');
    setSuccess('ok-cpf', '✔ CPF valido');
    return true;
  }

  // ============================================================
  // 4. MASCARA TELEFONE
  // ============================================================
  var telIds = ['telPrincipal', 'telSecundario'];

  for (var t = 0; t < telIds.length; t++) {
    (function (id) {
      var el = document.getElementById(id);
      el.addEventListener('input', function () {
        var v = el.value.replace(/[^0-9]/g, '');
        if (v.length > 11) {
          v = v.slice(0, 11);
        }
        if (v.length > 10) {
          v = '(' + v.slice(0, 2) + ') ' + v.slice(2, 7) + '-' + v.slice(7);
        } else if (v.length > 6) {
          v = '(' + v.slice(0, 2) + ') ' + v.slice(2, 6) + '-' + v.slice(6);
        } else if (v.length > 2) {
          v = '(' + v.slice(0, 2) + ') ' + v.slice(2);
        }
        el.value = v;
      });
    })(telIds[t]);
  }

  // ============================================================
  // 5. CALCULAR IDADE
  // ============================================================
  document.getElementById('dataNasc').addEventListener('change', function () {
    var display = document.getElementById('ageDisplay');
    if (!this.value) {
      display.textContent = '';
      return;
    }
    var born = new Date(this.value);
    var today = new Date();
    var age = today.getFullYear() - born.getFullYear();
    var m = today.getMonth() - born.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < born.getDate())) {
      age--;
    }
    if (age < 0 || age > 17) {
      display.textContent = age < 0 ? 'Data invalida.' : age + ' anos — verificar idade.';
      display.style.color = '#e74c3c';
    } else {
      display.textContent = 'Idade: ' + age + ' ano(s)';
      display.style.color = '#1a3a5c';
    }
  });

  // ============================================================
  // 6. HELPERS
  // ============================================================
  function setInvalid(input, errId, msg) {
    input.classList.remove('input-valid');
    input.classList.add('input-invalid');
    var el = document.getElementById(errId);
    if (el) { el.textContent = msg; }
  }

  function setValid(input, errId) {
    input.classList.remove('input-invalid');
    input.classList.add('input-valid');
    var el = document.getElementById(errId);
    if (el) { el.textContent = ''; }
  }

  function setSuccess(id, msg) {
    var el = document.getElementById(id);
    if (el) { el.textContent = msg; }
  }

  function clearMsg(id) {
    var el = document.getElementById(id);
    if (el) { el.textContent = ''; }
  }

  function clearError(field) {
    var el = document.getElementById('err-' + field);
    if (el) { el.textContent = ''; }
  }

  function showError(field, msg) {
    var el = document.getElementById('err-' + field);
    if (el) { el.textContent = msg; }
  }

  function validateRequired(id, label) {
    var el = document.getElementById(id);
    var errId = 'err-' + id;
    if (!el.value.trim()) {
      showError(id, label + ' e obrigatorio(a).');
      el.classList.add('input-invalid');
      return false;
    }
    el.classList.remove('input-invalid');
    el.classList.add('input-valid');
    clearError(id);
    return true;
  }

  function validateCheckbox(id, msg) {
    var el = document.getElementById(id);
    var err = document.getElementById('err-' + id);
    if (!el.checked) {
      if (err) { err.textContent = msg; }
      return false;
    }
    if (err) { err.textContent = ''; }
    return true;
  }

  // ============================================================
  // 7. VALIDACAO GERAL
  // ============================================================
  function validateAll() {
    var ok = true;

    if (!validateRequired('nomeResponsavel', 'Nome do responsavel')) { ok = false; }
    if (!validateRG()) { ok = false; }
    if (!validateCPF()) { ok = false; }
    if (!validateRequired('endereco', 'Endereco')) { ok = false; }
    if (!validateRequired('nomeMenor', 'Nome do menor')) { ok = false; }
    if (!validateRequired('dataNasc', 'Data de nascimento')) { ok = false; }
    if (!validateCheckbox('checkSaude', 'Confirmacao de saude e obrigatoria.')) { ok = false; }
    if (!validateCheckbox('checkImagem', 'Autorizacao de imagem e obrigatoria.')) { ok = false; }
    if (!validateCheckbox('checkEmergencia', 'Autorizacao de emergencia e obrigatoria.')) { ok = false; }
    if (!validateRequired('nomeEmergencia', 'Nome do responsavel')) { ok = false; }

    var tel = document.getElementById('telPrincipal').value.replace(/[^0-9]/g, '');
    if (tel.length < 10) {
      showError('telPrincipal', 'Telefone invalido.');
      ok = false;
    }

    if (!validateRequired('localAssinatura', 'Local')) { ok = false; }
    if (!validateRequired('dataAssinatura', 'Data')) { ok = false; }

    if (sigPad.isEmpty()) {
      showError('signature', 'Por favor, assine o documento.');
      document.querySelector('.signature-wrapper').style.borderColor = '#e74c3c';
      ok = false;
    } else {
      clearError('signature');
      document.querySelector('.signature-wrapper').style.borderColor = '#d0d6de';
    }

    return ok;
  }

  // ============================================================
  // 8. SUBMIT
  // ============================================================
  document.getElementById('authForm').addEventListener('submit', function (e) {
    e.preventDefault();

    if (!validateAll()) {
      var firstErr = document.querySelector('.input-invalid, .error-msg:not(:empty)');
      if (firstErr) {
        firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    gerarPDF();
  });

  // ============================================================
  // 9. GERA PDF
  // ============================================================
  function gerarPDF() {

    var jsPDF = window.jspdf.jsPDF;

    var doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    var pageW = doc.internal.pageSize.getWidth();
    var pageH = doc.internal.pageSize.getHeight();

    var nomeMenor = document.getElementById('nomeMenor').value.trim();

    // ----------------------------------------------------------
    // CABECALHO — FAIXA PRETA + TRES LOGOS + TEXTOS ABAIXO
    // ----------------------------------------------------------

    var faixaH  = 30;   // altura da faixa preta
    var logoSize = 24;  // tamanho igual para os tres logos
    var logoY   = (faixaH - logoSize) / 2; // centralizado na faixa

    // Fundo preto
    doc.setFillColor(0, 0, 0);
    doc.rect(0, 0, pageW, faixaH, 'F');

    // Logo ESQUERDA — Policia Militar
    var imgPM = document.getElementById('logoPM');
    if (imgPM && imgPM.complete && imgPM.naturalWidth > 0) {
      try {
        doc.addImage(imgPM, 'PNG', 5, logoY, logoSize, logoSize);
      } catch (e) {
        console.warn('Erro logo PM:', e);
      }
    }

    // Logo CENTRO — Jiu-Jitsu
    var imgJJ = document.getElementById('logoJJ');
    if (imgJJ && imgJJ.complete && imgJJ.naturalWidth > 0) {
      try {
        doc.addImage(
          imgJJ, 'PNG',
          (pageW / 2) - (logoSize / 2),
          logoY,
          logoSize,
          logoSize
        );
      } catch (e) {
        console.warn('Erro logo JJ:', e);
      }
    }

    // Logo DIREITA — Companhia
    var imgCia = document.getElementById('logoCia');
    if (imgCia && imgCia.complete && imgCia.naturalWidth > 0) {
      try {
        doc.addImage(
          imgCia, 'PNG',
          pageW - logoSize - 5,
          logoY,
          logoSize,
          logoSize
        );
      } catch (e) {
        console.warn('Erro logo Cia:', e);
      }
    }

    // ----------------------------------------------------------
    // TEXTOS ABAIXO DA FAIXA PRETA — fundo branco
    // ----------------------------------------------------------
    var tituloY = faixaH + 8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(26, 58, 92);
    doc.text(
      'AUTORIZACAO PARA PARTICIPACAO EM AULAS DE JIU-JITSU',
      pageW / 2,
      tituloY,
      { align: 'center' }
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(80, 100, 120);
    doc.text(
      'E USO DE IMAGEM',
      pageW / 2,
      tituloY + 6,
      { align: 'center' }
    );

    doc.setFontSize(8);
    doc.setTextColor(100, 110, 120);
    doc.text(
      '3ª Companhia do 15º Batalhao de Policia Militar Metropolitano — Projeto Social',
      pageW / 2,
      tituloY + 11,
      { align: 'center' }
    );

    // Linha divisoria abaixo dos titulos
    var divisorY = faixaH + 22;
    doc.setDrawColor(26, 58, 92);
    doc.setLineWidth(0.5);
    doc.line(15, divisorY, pageW - 15, divisorY);

    // Cursor Y começa abaixo da divisoria
    var y = divisorY + 8;

    // ----------------------------------------------------------
    // DADOS
    // ----------------------------------------------------------
    function linha(label, valor) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(127, 140, 141);
      doc.text(label, 20, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(44, 62, 80);

      var linhas = doc.splitTextToSize(String(valor || ''), 120);
      doc.text(linhas, 68, y);

      y += linhas.length * 6 + 2;
    }

    linha('Responsavel:', document.getElementById('nomeResponsavel').value.trim());
    linha('RG:', document.getElementById('rg').value.trim());
    linha('CPF:', document.getElementById('cpf').value.trim());
    linha('Endereco:', document.getElementById('endereco').value.trim());
    linha('Menor:', nomeMenor);
    linha('Nascimento:', formatarData(document.getElementById('dataNasc').value));
    linha('Contato Emergencia:', document.getElementById('nomeEmergencia').value.trim());
    linha('Telefone:', document.getElementById('telPrincipal').value.trim());

    y += 4;

    // ----------------------------------------------------------
    // CAIXA DE DECLARACAO
    // ----------------------------------------------------------
    var texto =
      'Declaro estar ciente de que o Jiu-Jitsu e um esporte de contato ' +
      'fisico e autorizo a participacao do menor nas atividades promovidas ' +
      'pela 3ª Cia do 15º BPM/M, bem como autorizo o uso de imagem e ' +
      'atendimento emergencial, conforme descrito neste formulario.';

    var linhasTexto = doc.splitTextToSize(texto, 163);
    var caixaH = linhasTexto.length * 5.5 + 8;

    doc.setFillColor(247, 249, 252);
    doc.setDrawColor(26, 58, 92);
    doc.setLineWidth(0.4);
    doc.rect(20, y - 4, 170, caixaH, 'FD');

    doc.setFillColor(26, 58, 92);
    doc.rect(20, y - 4, 3, caixaH, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(44, 62, 80);
    doc.text(linhasTexto, 27, y + 1);

    y += caixaH + 10;

    // ----------------------------------------------------------
    // LOCAL E DATA
    // ----------------------------------------------------------
    var local = document.getElementById('localAssinatura').value.trim();
    var data  = formatarData(document.getElementById('dataAssinatura').value);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(44, 62, 80);
    doc.text(local + ', ' + data, 20, y);

    y += 14;

    // ----------------------------------------------------------
    // ASSINATURA
    // ----------------------------------------------------------
    var assinatura = sigPad.toDataURL('image/png');
    var sigX = (pageW / 2) - 50;

    doc.setDrawColor(127, 140, 141);
    doc.setLineWidth(0.3);
    doc.rect(sigX, y, 100, 35);
    doc.addImage(assinatura, 'PNG', sigX + 2, y + 2, 96, 30);

    y += 38;

    doc.setDrawColor(26, 58, 92);
    doc.setLineWidth(0.5);
    doc.line(sigX, y, sigX + 100, y);

    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(127, 140, 141);
    doc.text('Assinatura do responsavel legal', pageW / 2, y, { align: 'center' });

    y += 5;
    doc.text('RG: ' + document.getElementById('rg').value.trim(), pageW / 2, y, { align: 'center' });

    // ----------------------------------------------------------
    // RODAPE
    // ----------------------------------------------------------
    doc.setFontSize(8);
    doc.setTextColor(127, 140, 141);
    doc.text(
      '3a Cia do 15o BPM/M — Projeto Social Jiu-Jitsu',
      pageW / 2,
      pageH - 8,
      { align: 'center' }
    );

    // ----------------------------------------------------------
    // SALVA
    // ----------------------------------------------------------
    var nomeArquivo = 'autorizacao_' +
      nomeMenor
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '_')
        .toLowerCase() +
      '.pdf';

    doc.save(nomeArquivo);
    mostrarModal();
  }

  // ============================================================
  // 10. FORMATAR DATA
  // ============================================================
  function formatarData(dateStr) {
    if (!dateStr) { return ''; }
    var parts = dateStr.split('-');
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  // ============================================================
  // 11. MODAL
  // ============================================================
  var modalHTML =
    '<div class="modal-overlay" id="modalSucesso">' +
      '<div class="modal-box">' +
        '<span class="modal-icon">✅</span>' +
        '<h3>PDF Gerado com Sucesso!</h3>' +
        '<p>O arquivo foi baixado.</p>' +
        '<button class="modal-close" id="modalClose">OK</button>' +
      '</div>' +
    '</div>';

  document.body.insertAdjacentHTML('beforeend', modalHTML);

  function mostrarModal() {
    document.getElementById('modalSucesso').classList.add('active');
  }

  document.addEventListener('click', function (e) {
    if (e.target.id === 'modalClose' || e.target.id === 'modalSucesso') {
      document.getElementById('modalSucesso').classList.remove('active');
    }
  });

}); // fim DOMContentLoaded