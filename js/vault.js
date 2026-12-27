'use strict';

/**
 * Cấu hình kho tiền mặc định: 6 mệnh giá giảm dần, mỗi loại 50 tờ (tổng 44.000.000đ).
 * Dữ liệu chỉ lưu trong bộ nhớ RAM (không dùng localStorage hay IndexedDB).
 */
const SO_TO_MAC_DINH = 50;

const CAU_HINH_MENH_GIA = Object.freeze([
  { menh_gia: 500000, anh: 'images/500k.png' },
  { menh_gia: 200000, anh: 'images/200k.png' },
  { menh_gia: 100000, anh: 'images/100k.png' },
  { menh_gia: 50000,  anh: 'images/50k.png'  },
  { menh_gia: 20000,  anh: 'images/20k.png'  },
  { menh_gia: 10000,  anh: 'images/10k.png'  }
]);

/**
 * Khởi tạo mảng kho tiền mặc định với 50 tờ cho mỗi mệnh giá.
 * @returns {Array<{menh_gia: number, so_to: number, anh: string}>}
 */
function tao_kho_tien_mac_dinh() {
  return CAU_HINH_MENH_GIA.map((muc) => ({
    menh_gia: muc.menh_gia,
    so_to: SO_TO_MAC_DINH,
    anh: muc.anh
  }));
}

let kho_tien_atm = tao_kho_tien_mac_dinh();
let lich_su_giao_dich = [];

/**
 * Lấy đường dẫn hình ảnh PNG theo giá trị mệnh giá.
 * @param {number} menh_gia
 * @returns {string}
 */
function lay_anh_menh_gia(menh_gia) {
  const tim_thay = CAU_HINH_MENH_GIA.find((muc) => muc.menh_gia === menh_gia);
  return tim_thay ? tim_thay.anh : '';
}

/**
 * Lấy trạng thái kho tiền hiện tại gồm danh sách từng khay, tổng tiền và tổng số tờ.
 * @returns {{
 *   danh_sach_khay: Array<{menh_gia: number, so_to: number, anh: string, thanh_tien: number}>,
 *   tong_tien: number,
 *   tong_so_to: number
 * }}
 */
function lay_trang_thai_kho() {
  const danh_sach_khay = kho_tien_atm.map((ngan_tien) => ({
    menh_gia: ngan_tien.menh_gia,
    so_to: ngan_tien.so_to,
    anh: ngan_tien.anh,
    thanh_tien: ngan_tien.menh_gia * ngan_tien.so_to
  }));

  const tong_tien = tinh_tong_tien_kho(kho_tien_atm);
  const tong_so_to = kho_tien_atm.reduce((tong, ngan_tien) => tong + ngan_tien.so_to, 0);

  return {
    danh_sach_khay: danh_sach_khay,
    tong_tien: tong_tien,
    tong_so_to: tong_so_to
  };
}

/**
 * Thực hiện giao dịch rút tiền thông qua hàm giải thuật dùng chung rut_tien_tham_lam.
 * Chỉ cập nhật kho tiền chính thức khi giao dịch thành công (tien_con_lai === 0).
 * @param {number} so_tien
 * @returns {ReturnType<typeof rut_tien_tham_lam>}
 */
function thuc_hien_rut_tien(so_tien) {
  const ket_qua = rut_tien_tham_lam(so_tien, kho_tien_atm);

  // Chỉ ghi đè kho tiền chính thức nếu giải thuật tìm được nghiệm hoàn chỉnh
  if (ket_qua.thanh_cong) {
    kho_tien_atm = ket_qua.kho_tien_cap_nhat;
  }

  lich_su_giao_dich.unshift({
    thoi_gian: new Date(),
    so_tien: so_tien,
    thanh_cong: ket_qua.thanh_cong,
    tong_so_to: ket_qua.tong_so_to,
    thong_bao: ket_qua.thong_bao,
    ket_qua_xuat_tien: ket_qua.ket_qua_xuat_tien
  });

  if (lich_su_giao_dich.length > 8) {
    lich_su_giao_dich.pop();
  }

  return ket_qua;
}

/**
 * Nạp thêm tiền vào một khay mệnh giá cụ thể.
 * Kiểm tra chặt chẽ số lượng nạp phải là số nguyên dương lớn hơn 0.
 * @param {number} menh_gia
 * @param {string|number} gia_tri_nhap
 * @returns {{thanh_cong: boolean, thong_bao: string}}
 */
function nap_tien_vao_khay(menh_gia, gia_tri_nhap) {
  const chuoi_sach = String(gia_tri_nhap).trim();

  // Kiểm tra định dạng chuỗi chỉ chứa các chữ số nguyên dương
  if (!/^\d+$/.test(chuoi_sach)) {
    return {
      thanh_cong: false,
      thong_bao: 'Lỗi nạp tiền: Số lượng nạp phải là số nguyên dương lớn hơn 0!'
    };
  }

  const so_luong_nap = Number(chuoi_sach);
  if (!Number.isInteger(so_luong_nap) || so_luong_nap <= 0) {
    return {
      thanh_cong: false,
      thong_bao: 'Lỗi nạp tiền: Số lượng nạp phải là số nguyên dương lớn hơn 0!'
    };
  }

  const khay_muc_tieu = kho_tien_atm.find((ngan_tien) => ngan_tien.menh_gia === menh_gia);
  if (!khay_muc_tieu) {
    return {
      thanh_cong: false,
      thong_bao: 'Lỗi nạp tiền: Không tìm thấy khay mệnh giá hợp lệ!'
    };
  }

  khay_muc_tieu.so_to += so_luong_nap;
  return {
    thanh_cong: true,
    thong_bao: `Đã nạp thêm ${so_luong_nap} tờ mệnh giá ${dinh_dang_tien_vnd(menh_gia)} vào khay chứa.`
  };
}

/**
 * Khôi phục toàn bộ 6 khay tiền về định mức mặc định (50 tờ mỗi loại).
 * @returns {{thanh_cong: boolean, thong_bao: string}}
 */
function khoi_phuc_kho_mac_dinh() {
  kho_tien_atm = tao_kho_tien_mac_dinh();
  return {
    thanh_cong: true,
    thong_bao: `Đã khôi phục kho tiền về mặc định (${SO_TO_MAC_DINH} tờ/mệnh giá — ${dinh_dang_tien_vnd(tinh_tong_tien_kho(kho_tien_atm))}).`
  };
}

/**
 * Làm rỗng toàn bộ kho tiền ATM: đặt so_to = 0 cho cả 6 mệnh giá.
 * Không làm thay đổi tài khoản người dùng hay trạng thái khóa thẻ.
 * @returns {{thanh_cong: boolean, thong_bao: string}}
 */
function lam_rong_kho() {
  kho_tien_atm = CAU_HINH_MENH_GIA.map((muc) => ({
    menh_gia: muc.menh_gia,
    so_to: 0,
    anh: muc.anh
  }));
  return {
    thanh_cong: true,
    thong_bao: 'Đã làm rỗng toàn bộ kho tiền ATM (0đ).'
  };
}

/**
 * Thiết lập nhanh kho tiền theo dữ liệu mẫu trong báo cáo (800k hoặc 110k).
 * @param {'800k'|'110k'} ma_kho_mau
 * @returns {{thanh_cong: boolean, thong_bao: string}}
 */
function ap_dung_kho_mau_kiem_thu(ma_kho_mau) {
  const danh_sach_mau = {
    '800k': { 500000: 1, 200000: 1, 100000: 1, 50000: 0, 20000: 0, 10000: 0 },
    '110k': { 500000: 0, 200000: 0, 100000: 0, 50000: 1, 20000: 3, 10000: 0 }
  };
  const cau_hinh_chon = danh_sach_mau[ma_kho_mau];
  if (!cau_hinh_chon) {
    return { thanh_cong: false, thong_bao: 'Không tìm thấy cấu hình kho mẫu.' };
  }

  kho_tien_atm = CAU_HINH_MENH_GIA.map((muc) => ({
    menh_gia: muc.menh_gia,
    so_to: cau_hinh_chon[muc.menh_gia] || 0,
    anh: muc.anh
  }));

  return {
    thanh_cong: true,
    thong_bao: `Đã thiết lập kho mẫu (${dinh_dang_tien_vnd(tinh_tong_tien_kho(kho_tien_atm))}) để kiểm thử kịch bản trong báo cáo.`
  };
}

/**
 * Lấy danh sách lịch sử giao dịch gần nhất trong phiên làm việc.
 * @returns {Array}
 */
function lay_lich_su_giao_dich() {
  return lich_su_giao_dich.slice();
}
