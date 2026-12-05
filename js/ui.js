'use strict';

(function () {
  const PROCESSING_DELAY_MS = 950;
  let isProcessing = false;

  const dom = {
    liveClock: document.getElementById('live-clock'),
    lcdStageBadge: document.getElementById('lcd-stage-badge'),
    amountInput: document.getElementById('withdraw-amount-input'),
    amountPreview: document.getElementById('formatted-amount-preview'),
    statusBox: document.getElementById('atm-status-box'),
    quickButtons: document.querySelectorAll('.quick-btn'),
    keyButtons: document.querySelectorAll('.key-btn[data-key]'),
    btnClear: document.getElementById('btn-clear'),
    btnEnter: document.getElementById('btn-enter'),
    btnWithdraw: document.getElementById('btn-withdraw'),
    dispenserLed: document.getElementById('dispenser-led'),
    cashTray: document.getElementById('cash-dispenser-tray'),
    vaultTableBody: document.getElementById('vault-table-body'),
    vaultTotalMoney: document.getElementById('vault-total-money'),
    vaultTotalNotes: document.getElementById('vault-total-notes'),
    vaultFootMoney: document.getElementById('vault-foot-money'),
    vaultFootNotes: document.getElementById('vault-foot-notes'),
    vaultFeedback: document.getElementById('vault-status-message'),
    btnResetVault: document.getElementById('btn-reset-vault'),
    btnPreset800k: document.getElementById('btn-preset-800k'),
    btnPreset110k: document.getElementById('btn-preset-110k'),
    btnRunTests: document.getElementById('btn-run-tests'),
    testSummaryBanner: document.getElementById('test-summary-banner'),
    testResultsBody: document.getElementById('test-results-body')
  };

  /**
   * Cập nhật đồng hồ thời gian thực.
   */
  function updateClock() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    dom.liveClock.textContent =
      `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} | ` +
      `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
  }

  /**
   * Cập nhật nhãn trạng thái trên màn hình LCD: Chào mừng / Nhập số tiền / Đang xử lý / Kết quả.
   * @param {string} stageText
   */
  function setLcdStage(stageText) {
    dom.lcdStageBadge.textContent = stageText;
  }

  /**
   * Chuyển chuỗi nhập liệu thành số nguyên để kiểm tra.
   * @param {string} rawText
   * @returns {number}
   */
  function parseAmountInput(rawText) {
    const trimmed = String(rawText || '').trim();
    if (trimmed === '') {
      return 0;
    }
    const noSpaces = trimmed.replace(/\s+/g, '');
    if (/^-?\d{1,3}(\.\d{3})+$/.test(noSpaces)) {
      return Number(noSpaces.replace(/\./g, ''));
    }
    if (/^-?\d+$/.test(noSpaces)) {
      return Number(noSpaces);
    }
    return NaN;
  }

  /**
   * Cập nhật hiển thị số tiền chuẩn (ví dụ 1.880.000đ) và trạng thái LCD.
   */
  function syncAmountPreview() {
    const raw = dom.amountInput.value;
    const parsed = parseAmountInput(raw);
    if (raw.trim() === '') {
      dom.amountPreview.textContent = '0đ';
      if (!isProcessing) {
        setLcdStage('Chào mừng');
      }
    } else if (Number.isInteger(parsed)) {
      dom.amountPreview.textContent = formatVND(parsed);
      if (!isProcessing) {
        setLcdStage('Nhập số tiền');
      }
    } else {
      dom.amountPreview.textContent = 'Không hợp lệ';
      if (!isProcessing) {
        setLcdStage('Nhập số tiền');
      }
    }
  }

  /**
   * Khóa/mở khóa các nút ATM trong lúc đang xử lý (~1 giây).
   * @param {boolean} disabled
   */
  function setControlsDisabled(disabled) {
    dom.btnWithdraw.disabled = disabled;
    dom.btnEnter.disabled = disabled;
    dom.btnClear.disabled = disabled;
    dom.amountInput.disabled = disabled;
    dom.quickButtons.forEach((btn) => {
      btn.disabled = disabled;
    });
    dom.keyButtons.forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function clearQuickButtonHighlight() {
    dom.quickButtons.forEach((btn) => btn.classList.remove('active'));
  }

  /**
   * Hiển thị thông báo trạng thái trên màn hình LCD.
   * @param {'idle'|'processing'|'success'|'error'} type
   * @param {string} title
   * @param {string} detailHtml
   * @param {string} [extraHtml]
   */
  function renderScreenStatus(type, title, detailHtml, extraHtml) {
    dom.statusBox.className = `lcd-status status-${type}`;
    let html = `<div class="status-title">${title}</div>`;
    html += `<div class="status-detail">${detailHtml}</div>`;
    if (extraHtml) {
      html += extraHtml;
    }
    dom.statusBox.innerHTML = html;
  }

  /**
   * Hiển thị các tờ tiền trượt ra tại khay xuất tiền hoặc ẩn đi khi có lỗi.
   * @param {Array<{value: number, dispensedCount: number}>} dispenseResult
   * @param {boolean} isError
   */
  function renderCashTray(dispenseResult, isError) {
    if (isError || !dispenseResult || dispenseResult.length === 0) {
      dom.cashTray.className = 'cash-tray empty';
      dom.cashTray.innerHTML = '<p class="tray-empty-msg">Chưa có tiền được xuất ra tại khay.</p>';
      if (isError) {
        dom.dispenserLed.className = 'dispenser-led error';
        dom.dispenserLed.textContent = 'KHÓA KHAY (LỖI)';
      } else {
        dom.dispenserLed.className = 'dispenser-led';
        dom.dispenserLed.textContent = 'CHỜ LỆNH';
      }
      return;
    }

    dom.dispenserLed.className = 'dispenser-led active';
    dom.dispenserLed.textContent = 'ĐANG NHẢ TIỀN';

    const cardsHtml = dispenseResult
      .map((item, idx) => {
        const imgSrc = getDenominationImage(item.value);
        const subtotal = item.value * item.dispensedCount;
        const delayMs = idx * 100;
        return `
          <div class="dispensed-note-card" style="animation-delay: ${delayMs}ms">
            <div class="note-visual-stack">
              <img src="${imgSrc}" alt="Tiền mẫu ${formatVND(item.value)}">
              <span class="note-count-badge">&times; ${item.dispensedCount} tờ</span>
            </div>
            <div class="note-meta-denom">${formatVND(item.value)}</div>
            <div class="note-meta-sub">Thành tiền: ${formatVND(subtotal)}</div>
          </div>
        `;
      })
      .join('');

    dom.cashTray.className = 'cash-tray';
    dom.cashTray.innerHTML = `<div class="cash-tray-grid">${cardsHtml}</div>`;
  }

  /**
   * Kết xuất bảng QUẢN LÝ KHO TIỀN.
   */
  function renderVaultTable() {
    const state = getVaultState();
    dom.vaultTotalMoney.textContent = formatVND(state.totalMoney);
    dom.vaultTotalNotes.textContent = `${state.totalNotes} tờ`;
    dom.vaultFootMoney.textContent = formatVND(state.totalMoney);
    dom.vaultFootNotes.textContent = `${state.totalNotes} tờ`;

    dom.vaultTableBody.innerHTML = state.slots
      .map((slot) => {
        let badgeClass = 'count-badge';
        if (slot.count === 0) {
          badgeClass += ' empty';
        } else if (slot.count <= 5) {
          badgeClass += ' low';
        }

        return `
          <tr>
            <td>
              <div class="denom-cell">
                <img class="denom-thumb" src="${slot.image}" alt="Tiền mẫu ${formatVND(slot.value)}">
                <span>${formatVND(slot.value)}</span>
              </div>
            </td>
            <td><span class="${badgeClass}">${slot.count} tờ</span></td>
            <td><strong>${formatVND(slot.subtotal)}</strong></td>
            <td>
              <div class="restock-form">
                <input
                  type="number"
                  min="1"
                  step="1"
                  class="restock-input"
                  data-restock-input="${slot.value}"
                  placeholder="Số lượng nạp"
                  aria-label="Số lượng nạp mệnh giá ${formatVND(slot.value)}"
                >
                <button
                  type="button"
                  class="btn-restock"
                  data-restock-btn="${slot.value}"
                >NẠP TIỀN</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function showVaultFeedback(success, message) {
    dom.vaultFeedback.className = `vault-feedback ${success ? 'success' : 'error'}`;
    dom.vaultFeedback.textContent = message;
  }

  /**
   * Quy trình rút tiền với trạng thái Đang xử lý (~1 giây) rồi hiển thị Kết quả.
   */
  function handleWithdraw() {
    if (isProcessing) {
      return;
    }

    const amount = parseAmountInput(dom.amountInput.value);
    isProcessing = true;
    setControlsDisabled(true);
    setLcdStage('Đang xử lý');
    renderCashTray([], false);
    dom.dispenserLed.className = 'dispenser-led';
    dom.dispenserLed.textContent = 'ĐANG XỬ LÝ';

    renderScreenStatus(
      'processing',
      '<span class="lcd-spinner" aria-hidden="true"></span><span>Đang xử lý giao dịch...</span>',
      `Đang kiểm tra tồn quỹ và phân bổ mệnh giá cho số tiền <strong>${Number.isInteger(amount) ? formatVND(amount) : 'đang nhập'}</strong>.`,
      '<div class="lcd-progress-track"><div class="lcd-progress-fill"></div></div>'
    );

    setTimeout(() => {
      const result = performWithdrawal(amount);
      isProcessing = false;
      setControlsDisabled(false);
      setLcdStage('Kết quả');

      if (result.success) {
        const breakdownText = result.dispenseResult
          .map((item) => `${item.dispensedCount} &times; ${formatVND(item.value)}`)
          .join(' &nbsp;|&nbsp; ');

        renderScreenStatus(
          'success',
          result.message,
          `Số tiền rút: <strong>${formatVND(amount)}</strong>. Vui lòng nhận tiền tại khay bên dưới.`,
          `<div class="status-breakdown">Chi tiết xuất tiền: ${breakdownText}</div>`
        );
        renderCashTray(result.dispenseResult, false);
        renderVaultTable();
      } else {
        renderScreenStatus('error', 'GIAO DỊCH KHÔNG THÀNH CÔNG', result.message);
        renderCashTray([], true);
      }
    }, PROCESSING_DELAY_MS);
  }

  function handleClear() {
    if (isProcessing) {
      return;
    }
    dom.amountInput.value = '';
    clearQuickButtonHighlight();
    syncAmountPreview();
    setLcdStage('Chào mừng');
    renderScreenStatus(
      'idle',
      'Trạng thái: Sẵn sàng giao dịch',
      'Nhấn nút RÚT TIỀN hoặc phím ENTER sau khi nhập số tiền.'
    );
    renderCashTray([], false);
  }

  function appendDigit(digit) {
    if (isProcessing) {
      return;
    }
    clearQuickButtonHighlight();
    const rawNumeric = dom.amountInput.value.replace(/\./g, '').trim();
    if (rawNumeric === '0') {
      dom.amountInput.value = digit;
    } else {
      dom.amountInput.value = rawNumeric + digit;
    }
    syncAmountPreview();
    renderScreenStatus(
      'idle',
      'Trạng thái: Đang nhập số tiền',
      'Kiểm tra số tiền và nhấn RÚT TIỀN hoặc ENTER để xác nhận.'
    );
  }

  function triggerRestock(denom) {
    const inputEl = dom.vaultTableBody.querySelector(`[data-restock-input="${denom}"]`);
    if (!inputEl) {
      return;
    }
    const res = restockVaultSlot(denom, inputEl.value);
    if (res.success) {
      renderVaultTable();
      showVaultFeedback(true, res.message);
    } else {
      showVaultFeedback(false, res.message);
      inputEl.focus();
    }
  }

  function renderTestResults(report) {
    const allPassed = report.passedCount === report.totalCount;
    dom.testSummaryBanner.className = `test-summary ${allPassed ? 'all-pass' : 'has-fail'}`;
    dom.testSummaryBanner.textContent =
      `Kết quả kiểm thử: ĐẠT ${report.passedCount}/${report.totalCount} kịch bản (Xem chi tiết thêm tại Console F12).`;

    dom.testResultsBody.innerHTML = report.results
      .map((item) => {
        const badgeCls = item.passed ? 'pass' : 'fail';
        const badgeText = item.passed ? 'ĐẠT' : 'KHÔNG ĐẠT';
        return `
          <tr>
            <td><strong>${item.id}</strong></td>
            <td>${item.name}</td>
            <td>${item.actualSummary}</td>
            <td><span class="test-badge ${badgeCls}">${badgeText}</span></td>
          </tr>
        `;
      })
      .join('');
  }

  function bindEvents() {
    dom.amountInput.addEventListener('input', () => {
      clearQuickButtonHighlight();
      syncAmountPreview();
    });

    dom.quickButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isProcessing) {
          return;
        }
        const amount = Number(btn.getAttribute('data-amount'));
        clearQuickButtonHighlight();
        btn.classList.add('active');
        dom.amountInput.value = formatVND(amount).replace('đ', '');
        syncAmountPreview();
        renderScreenStatus(
          'idle',
          'Trạng thái: Đã chọn số tiền rút nhanh',
          'Nhấn RÚT TIỀN hoặc ENTER để thực hiện giao dịch.'
        );
      });
    });

    dom.keyButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        appendDigit(btn.getAttribute('data-key'));
      });
    });

    dom.btnClear.addEventListener('click', handleClear);
    dom.btnEnter.addEventListener('click', handleWithdraw);
    dom.btnWithdraw.addEventListener('click', handleWithdraw);

    document.addEventListener('keydown', (event) => {
      const target = event.target;
      const isRestockInput = target && target.hasAttribute && target.hasAttribute('data-restock-input');

      if (isRestockInput) {
        if (event.key === 'Enter') {
          event.preventDefault();
          const denom = Number(target.getAttribute('data-restock-input'));
          triggerRestock(denom);
        }
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        handleWithdraw();
        return;
      }

      if (event.key === 'Escape' || event.key === 'Delete') {
        event.preventDefault();
        handleClear();
        return;
      }

      if (target !== dom.amountInput && !isProcessing) {
        if (/^[0-9]$/.test(event.key)) {
          event.preventDefault();
          appendDigit(event.key);
        } else if (event.key === 'Backspace') {
          event.preventDefault();
          clearQuickButtonHighlight();
          dom.amountInput.value = dom.amountInput.value.slice(0, -1);
          syncAmountPreview();
        }
      }
    });

    dom.vaultTableBody.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-restock-btn]');
      if (!btn) {
        return;
      }
      const denom = Number(btn.getAttribute('data-restock-btn'));
      triggerRestock(denom);
    });

    dom.btnResetVault.addEventListener('click', () => {
      const res = resetVault();
      renderVaultTable();
      showVaultFeedback(res.success, res.message);
    });

    dom.btnPreset800k.addEventListener('click', () => {
      const res = applyTestVaultPreset('800k');
      renderVaultTable();
      showVaultFeedback(res.success, res.message);
    });

    dom.btnPreset110k.addEventListener('click', () => {
      const res = applyTestVaultPreset('110k');
      renderVaultTable();
      showVaultFeedback(res.success, res.message);
    });

    dom.btnRunTests.addEventListener('click', () => {
      if (typeof window.runATMTests === 'function') {
        const report = window.runATMTests();
        renderTestResults(report);
      }
    });
  }

  updateClock();
  setInterval(updateClock, 1000);
  renderVaultTable();
  syncAmountPreview();
  bindEvents();
})();
