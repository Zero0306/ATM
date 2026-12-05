'use strict';

/**
 * Các thông báo chuẩn của hệ thống ATM Ngân hàng XYZ Demo.
 */
const ATM_MESSAGES = Object.freeze({
  ERR_INVALID_AMOUNT: 'Lỗi: Số tiền rút phải là bội số của 10.000 VNĐ và lớn hơn 0!',
  ERR_INSUFFICIENT_FUNDS: 'Lỗi: Số tiền trong máy ATM không đủ để thực hiện giao dịch!',
  ERR_DENOMINATION_TRAP:
    'Giao dịch không thành công: Máy ATM không có đủ cơ cấu mệnh giá tiền lẻ để chi trả chính xác số tiền yêu cầu!',
  SUCCESS_PREFIX: 'GIAO DỊCH THÀNH CÔNG'
});

/**
 * Định dạng số tiền VNĐ có dấu chấm phân cách hàng nghìn và đuôi "đ".
 * Ví dụ: 1880000 -> "1.880.000đ"
 * @param {number} amount
 * @returns {string}
 */
function formatVND(amount) {
  if (!Number.isFinite(amount)) {
    return '0đ';
  }
  const truncated = Math.trunc(amount);
  const sign = truncated < 0 ? '-' : '';
  const absStr = Math.abs(truncated).toString();
  const formatted = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return sign + formatted + 'đ';
}

/**
 * Tính tổng giá trị tiền hiện có trong kho ATM.
 * @param {Array<{value: number, count: number}>} vault
 * @returns {number}
 */
function calculateTotalVaultMoney(vault) {
  let total = 0;
  for (let i = 0; i < vault.length; i++) {
    total += vault[i].value * vault[i].count;
  }
  return total;
}

/**
 * Tạo bản sao sâu cho mảng kho tiền và đảm bảo sắp xếp giảm dần theo mệnh giá.
 * @param {Array<{value: number, count: number, image?: string}>} vault
 * @returns {Array<{value: number, count: number, image?: string}>}
 */
function cloneVault(vault) {
  return vault
    .map((slot) => ({
      value: slot.value,
      count: slot.count,
      image: slot.image || ''
    }))
    .sort((a, b) => b.value - a.value);
}

/**
 * Giải thuật Tham lam phân phối mệnh giá tiền ATM có giới hạn tồn quỹ.
 * Hàm dùng chung cho cả giao diện người dùng và bộ kiểm thử tự động.
 *
 * Quy trình 5 bước:
 * 1. Kiểm tra m <= 0 hoặc m % 10000 != 0 -> Báo Lỗi 1, giữ nguyên kho.
 * 2. Kiểm tra m > tổng tồn quỹ -> Báo Lỗi 2, giữ nguyên kho.
 * 3. Khởi tạo R = m và bản sao tempVault.
 * 4. Duyệt tempVault từ 500.000 xuống 10.000; chọn X = min(count, floor(R / A)).
 * 5. Nếu R == 0 -> thành công, trả về tempVault; nếu R > 0 -> Lỗi 3, giữ nguyên kho.
 *
 * @param {number} withdrawAmount Số tiền khách hàng yêu cầu rút (m).
 * @param {Array<{value: number, count: number, image?: string}>} currentVault Kho tiền hiện tại.
 * @returns {{
 *   success: boolean,
 *   errorCode: string|null,
 *   message: string,
 *   dispenseResult: Array<{value: number, dispensedCount: number}>,
 *   totalNotes: number,
 *   remainingAmount: number,
 *   updatedVault: Array<{value: number, count: number, image?: string}>
 * }}
 */
function executeGreedyWithdrawal(withdrawAmount, currentVault) {
  // Bước 1: Kiểm tra tính hợp lệ của số tiền rút
  if (
    typeof withdrawAmount !== 'number' ||
    !Number.isInteger(withdrawAmount) ||
    withdrawAmount <= 0 ||
    withdrawAmount % 10000 !== 0
  ) {
    return {
      success: false,
      errorCode: 'ERR_INVALID_AMOUNT',
      message: ATM_MESSAGES.ERR_INVALID_AMOUNT,
      dispenseResult: [],
      totalNotes: 0,
      remainingAmount: withdrawAmount,
      updatedVault: cloneVault(currentVault)
    };
  }

  // Bước 2: Kiểm tra tổng tồn quỹ của máy ATM
  const totalVaultMoney = calculateTotalVaultMoney(currentVault);
  if (withdrawAmount > totalVaultMoney) {
    return {
      success: false,
      errorCode: 'ERR_INSUFFICIENT_FUNDS',
      message: ATM_MESSAGES.ERR_INSUFFICIENT_FUNDS,
      dispenseResult: [],
      totalNotes: 0,
      remainingAmount: withdrawAmount,
      updatedVault: cloneVault(currentVault)
    };
  }

  // Bước 3: Khởi tạo số dư cần trả R và bản sao tạm thời tempVault
  let R = withdrawAmount;
  const tempVault = cloneVault(currentVault);
  const dispenseResult = [];

  // Bước 4: Vòng lặp Tham lam duyệt từ 500.000đ xuống 10.000đ
  for (let i = 0; i < tempVault.length; i++) {
    const slot = tempVault[i];
    const A = slot.value;
    const count = slot.count;

    if (R >= A && count > 0) {
      const X = Math.min(count, Math.floor(R / A));
      R = R - X * A;
      slot.count = count - X;
      dispenseResult.push({
        value: A,
        dispensedCount: X
      });
    }
  }

  // Bước 5: Đánh giá kết quả toàn cục và xử lý bẫy tối ưu cục bộ
  if (R === 0) {
    const totalNotes = dispenseResult.reduce((sum, item) => sum + item.dispensedCount, 0);
    return {
      success: true,
      errorCode: null,
      message: `${ATM_MESSAGES.SUCCESS_PREFIX} — Đã xuất ${totalNotes} tờ tiền (${formatVND(withdrawAmount)})`,
      dispenseResult,
      totalNotes,
      remainingAmount: 0,
      updatedVault: tempVault
    };
  }

  // R > 0: Hủy bỏ tempVault, giữ nguyên kho tiền ban đầu
  return {
    success: false,
    errorCode: 'ERR_DENOMINATION_TRAP',
    message: ATM_MESSAGES.ERR_DENOMINATION_TRAP,
    dispenseResult: [],
    totalNotes: 0,
    remainingAmount: R,
    updatedVault: cloneVault(currentVault)
  };
}
