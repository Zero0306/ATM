'use strict';

/**
 * Bộ kiểm thử 5 kịch bản chuẩn theo báo cáo đồ án.
 * Sử dụng trực tiếp hàm executeGreedyWithdrawal dùng chung từ js/algorithm.js.
 */
(function () {
  function makeVault(countsByValue) {
    const order = [500000, 200000, 100000, 50000, 20000, 10000];
    return order.map((value) => ({
      value,
      count: Object.prototype.hasOwnProperty.call(countsByValue, value) ? countsByValue[value] : 50,
      image: getDenominationImage(value)
    }));
  }

  function formatBreakdown(dispenseResult) {
    if (!dispenseResult || dispenseResult.length === 0) {
      return 'Không xuất tiền';
    }
    return dispenseResult.map((d) => `${d.dispensedCount}×${formatVND(d.value)}`).join(', ');
  }

  function hasExpectedNotes(dispenseResult, expectedMap) {
    const actualMap = {};
    dispenseResult.forEach((d) => {
      actualMap[d.value] = d.dispensedCount;
    });
    const expectedKeys = Object.keys(expectedMap);
    if (Object.keys(actualMap).length !== expectedKeys.length) {
      return false;
    }
    return expectedKeys.every((key) => actualMap[key] === expectedMap[key]);
  }

  function vaultsEqual(v1, v2) {
    if (v1.length !== v2.length) {
      return false;
    }
    for (let i = 0; i < v1.length; i++) {
      if (v1[i].value !== v2[i].value || v1[i].count !== v2[i].count) {
        return false;
      }
    }
    return true;
  }

  function runATMTests() {
    const results = [];

    // Kịch bản 1: Kho mặc định, rút 1.880.000
    {
      const vault1 = createDefaultVault();
      const beforeTotal = calculateTotalVaultMoney(vault1);
      const res1 = executeGreedyWithdrawal(1880000, vault1);
      const afterTotal = calculateTotalVaultMoney(res1.updatedVault);
      const expectedNotes = {
        500000: 3,
        200000: 1,
        100000: 1,
        50000: 1,
        20000: 1,
        10000: 1
      };
      const passed =
        res1.success === true &&
        res1.totalNotes === 8 &&
        hasExpectedNotes(res1.dispenseResult, expectedNotes) &&
        beforeTotal - afterTotal === 1880000;

      results.push({
        id: 1,
        name: 'Kho mặc định, rút 1.880.000đ',
        passed,
        actualSummary: `${res1.totalNotes} tờ (${formatBreakdown(res1.dispenseResult)}); Tồn quỹ còn ${formatVND(afterTotal)}`
      });
    }

    // Kịch bản 2: 500k=0, 200k=1, 100k=10, các loại khác 50. Rút 700.000
    {
      const vault2 = makeVault({ 500000: 0, 200000: 1, 100000: 10 });
      const res2 = executeGreedyWithdrawal(700000, vault2);
      const expectedNotes = { 200000: 1, 100000: 5 };
      const passed =
        res2.success === true &&
        res2.totalNotes === 6 &&
        hasExpectedNotes(res2.dispenseResult, expectedNotes);

      results.push({
        id: 2,
        name: 'Cạn 500k (200k=1, 100k=10), rút 700.000đ',
        passed,
        actualSummary: `${res2.totalNotes} tờ (${formatBreakdown(res2.dispenseResult)})`
      });
    }

    // Kịch bản 3: Rút 125.000 hoặc -50.000 -> Lỗi 1, kho không đổi
    {
      const vault3 = createDefaultVault();
      const res3a = executeGreedyWithdrawal(125000, vault3);
      const res3b = executeGreedyWithdrawal(-50000, vault3);
      const passed =
        res3a.success === false &&
        res3a.message === ATM_MESSAGES.ERR_INVALID_AMOUNT &&
        vaultsEqual(vault3, res3a.updatedVault) &&
        res3b.success === false &&
        res3b.message === ATM_MESSAGES.ERR_INVALID_AMOUNT &&
        vaultsEqual(vault3, res3b.updatedVault);

      results.push({
        id: 3,
        name: 'Số tiền không hợp lệ (125.000đ & -50.000đ)',
        passed,
        actualSummary: `${res3a.message} (Kho giữ nguyên ${formatVND(calculateTotalVaultMoney(res3a.updatedVault))})`
      });
    }

    // Kịch bản 4: Tổng kho 800.000, rút 1.000.000 -> Lỗi 2
    {
      const vault4 = makeVault({
        500000: 1,
        200000: 1,
        100000: 1,
        50000: 0,
        20000: 0,
        10000: 0
      });
      const res4 = executeGreedyWithdrawal(1000000, vault4);
      const afterTotal = calculateTotalVaultMoney(res4.updatedVault);
      const passed =
        res4.success === false &&
        res4.message === ATM_MESSAGES.ERR_INSUFFICIENT_FUNDS &&
        afterTotal === 800000 &&
        vaultsEqual(vault4, res4.updatedVault);

      results.push({
        id: 4,
        name: 'Tổng kho 800.000đ, rút 1.000.000đ',
        passed,
        actualSummary: `${res4.message} (Kho giữ nguyên ${formatVND(afterTotal)})`
      });
    }

    // Kịch bản 5: Kho 50k=1, 20k=3, các loại khác 0 (tổng 110.000). Rút 60.000 -> Lỗi 3
    {
      const vault5 = makeVault({
        500000: 0,
        200000: 0,
        100000: 0,
        50000: 1,
        20000: 3,
        10000: 0
      });
      const res5 = executeGreedyWithdrawal(60000, vault5);
      const afterTotal = calculateTotalVaultMoney(res5.updatedVault);
      const passed =
        res5.success === false &&
        res5.message === ATM_MESSAGES.ERR_DENOMINATION_TRAP &&
        afterTotal === 110000 &&
        vaultsEqual(vault5, res5.updatedVault);

      results.push({
        id: 5,
        name: 'Bẫy tối ưu cục bộ (50k=1, 20k=3), rút 60.000đ',
        passed,
        actualSummary: `${res5.message} (Kho vẫn còn ${formatVND(afterTotal)})`
      });
    }

    const passedCount = results.filter((r) => r.passed).length;

    console.group('=== KIỂM THỬ ATM NGÂN HÀNG XYZ DEMO (5 KỊCH BẢN) ===');
    results.forEach((r) => {
      console.log(`[${r.passed ? 'ĐẠT' : 'LỖI'}] Kịch bản ${r.id}: ${r.name} -> ${r.actualSummary}`);
    });
    console.log(`Tổng kết: ${passedCount}/${results.length} kịch bản ĐẠT`);
    console.groupEnd();

    return {
      passedCount,
      totalCount: results.length,
      results
    };
  }

  window.runATMTests = runATMTests;
})();
