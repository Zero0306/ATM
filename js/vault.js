'use strict';

/**
 * Cấu hình kho tiền mặc định: 6 mệnh giá giảm dần, mỗi loại 50 tờ (tổng 44.000.000đ).
 * Dữ liệu chỉ lưu trong bộ nhớ RAM (không dùng localStorage hay IndexedDB).
 */
const DEFAULT_NOTE_COUNT = 50;

const DENOMINATION_CONFIG = Object.freeze([
  { value: 500000, image: 'images/500k.svg' },
  { value: 200000, image: 'images/200k.svg' },
  { value: 100000, image: 'images/100k.svg' },
  { value: 50000, image: 'images/50k.svg' },
  { value: 20000, image: 'images/20k.svg' },
  { value: 10000, image: 'images/10k.svg' }
]);

/**
 * Khởi tạo mảng kho tiền mặc định.
 * @returns {Array<{value: number, count: number, image: string}>}
 */
function createDefaultVault() {
  return DENOMINATION_CONFIG.map((item) => ({
    value: item.value,
    count: DEFAULT_NOTE_COUNT,
    image: item.image
  }));
}

let atmVault = createDefaultVault();
let transactionHistory = [];

/**
 * Lấy đường dẫn hình ảnh SVG theo mệnh giá.
 * @param {number} value
 * @returns {string}
 */
function getDenominationImage(value) {
  const found = DENOMINATION_CONFIG.find((item) => item.value === value);
  return found ? found.image : '';
}

/**
 * Lấy bản sao trạng thái kho tiền hiện tại cùng tổng tiền và tổng số tờ.
 * @returns {{
 *   slots: Array<{value: number, count: number, image: string, subtotal: number}>,
 *   totalMoney: number,
 *   totalNotes: number
 * }}
 */
function getVaultState() {
  const slots = atmVault.map((slot) => ({
    value: slot.value,
    count: slot.count,
    image: slot.image,
    subtotal: slot.value * slot.count
  }));

  const totalMoney = calculateTotalVaultMoney(atmVault);
  const totalNotes = atmVault.reduce((sum, slot) => sum + slot.count, 0);

  return {
    slots,
    totalMoney,
    totalNotes
  };
}

/**
 * Thực hiện giao dịch rút tiền thông qua hàm giải thuật dùng chung.
 * Chỉ cập nhật atmVault chính thức khi giao dịch thành công (R == 0).
 * @param {number} amount
 * @returns {ReturnType<typeof executeGreedyWithdrawal>}
 */
function performWithdrawal(amount) {
  const result = executeGreedyWithdrawal(amount, atmVault);

  if (result.success) {
    atmVault = result.updatedVault;
  }

  transactionHistory.unshift({
    timestamp: new Date(),
    amount,
    success: result.success,
    totalNotes: result.totalNotes,
    message: result.message,
    dispenseResult: result.dispenseResult
  });

  if (transactionHistory.length > 8) {
    transactionHistory.pop();
  }

  return result;
}

/**
 * Nạp thêm tiền vào một khay mệnh giá cụ thể.
 * Kiểm tra chặt chẽ số lượng nạp phải là số nguyên dương.
 * @param {number} denominationValue
 * @param {string|number} rawQuantity
 * @returns {{success: boolean, message: string}}
 */
function restockVaultSlot(denominationValue, rawQuantity) {
  const trimmed = String(rawQuantity).trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      success: false,
      message: 'Lỗi nạp tiền: Số lượng nạp phải là số nguyên dương lớn hơn 0!'
    };
  }

  const quantity = Number(trimmed);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return {
      success: false,
      message: 'Lỗi nạp tiền: Số lượng nạp phải là số nguyên dương lớn hơn 0!'
    };
  }

  const targetSlot = atmVault.find((slot) => slot.value === denominationValue);
  if (!targetSlot) {
    return {
      success: false,
      message: 'Lỗi nạp tiền: Không tìm thấy khay mệnh giá hợp lệ!'
    };
  }

  targetSlot.count += quantity;
  return {
    success: true,
    message: `Đã nạp thêm ${quantity} tờ mệnh giá ${formatVND(denominationValue)} vào khay chứa.`
  };
}

/**
 * Khôi phục toàn bộ 6 khay tiền về định mức mặc định (50 tờ mỗi loại).
 * @returns {{success: boolean, message: string}}
 */
function resetVault() {
  atmVault = createDefaultVault();
  return {
    success: true,
    message: `Đã khôi phục kho tiền về mặc định (${DEFAULT_NOTE_COUNT} tờ/mệnh giá — ${formatVND(calculateTotalVaultMoney(atmVault))}).`
  };
}

/**
 * Thiết lập nhanh kho tiền theo kịch bản kiểm thử trong báo cáo (800k hoặc 110k).
 * @param {'800k'|'110k'} presetKey
 * @returns {{success: boolean, message: string}}
 */
function applyTestVaultPreset(presetKey) {
  const presets = {
    '800k': { 500000: 1, 200000: 1, 100000: 1, 50000: 0, 20000: 0, 10000: 0 },
    '110k': { 500000: 0, 200000: 0, 100000: 0, 50000: 1, 20000: 3, 10000: 0 }
  };
  const selected = presets[presetKey];
  if (!selected) {
    return { success: false, message: 'Không tìm thấy cấu hình kho mẫu.' };
  }

  atmVault = DENOMINATION_CONFIG.map((item) => ({
    value: item.value,
    count: selected[item.value] || 0,
    image: item.image
  }));

  return {
    success: true,
    message: `Đã thiết lập kho mẫu (${formatVND(calculateTotalVaultMoney(atmVault))}) để kiểm thử kịch bản trong báo cáo.`
  };
}

/**
 * Lấy danh sách lịch sử giao dịch gần nhất trong phiên làm việc.
 * @returns {Array}
 */
function getTransactionHistory() {
  return transactionHistory.slice();
}
