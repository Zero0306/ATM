'use strict';

/**
 * Module xác thực, phân quyền (user / admin) và khóa thẻ cho ATM Ngân hàng XYZ Demo.
 * Dữ liệu tài khoản và phiên đăng nhập được lưu trong localStorage để giữ nguyên
 * trạng thái khóa thẻ khi người dùng tải lại trang.
 */

const KHOA_LUU_TAI_KHOAN = 'atm_xyz_danh_sach_tai_khoan';
const KHOA_LUU_PHIEN = 'atm_xyz_current_user';
const SO_LAN_SAI_TOI_DA = 3;

const THONG_BAO_XAC_THUC = Object.freeze({
  THIEU_SO_THE: 'Vui lòng nhập số thẻ hoặc mã tài khoản!',
  PIN_KHONG_HOP_LE: 'Mã PIN phải gồm đúng 6 chữ số!',
  TAI_KHOAN_KHONG_TON_TAI: 'Số thẻ hoặc tài khoản không tồn tại trong hệ thống!',
  THE_BI_KHOA:
    'Thẻ/tài khoản đã bị khóa do nhập sai mã PIN 3 lần. Vui lòng liên hệ quản trị viên để mở khóa!',
  KHONG_CO_QUYEN_ADMIN: 'Bạn không có quyền quản trị viên để thực hiện thao tác mở khóa!'
});

/**
 * Danh sách tài khoản mẫu khởi tạo ban đầu khi chưa có dữ liệu trong localStorage.
 */
const DANH_SACH_TAI_KHOAN_MAC_DINH = Object.freeze([
  {
    soThe: '1001',
    maPin: '123456',
    tenHienThi: 'Nguyễn Văn A',
    role: 'user',
    soLanSai: 0,
    biKhoa: false
  },
  {
    soThe: '1002',
    maPin: '654321',
    tenHienThi: 'Trần Thị B',
    role: 'user',
    soLanSai: 0,
    biKhoa: false
  },
  {
    soThe: '9999',
    maPin: '999999',
    tenHienThi: 'Quản trị viên ATM',
    role: 'admin',
    soLanSai: 0,
    biKhoa: false
  }
]);

/**
 * Tạo bản sao sâu cho danh sách tài khoản mặc định để tránh làm thay đổi dữ liệu gốc.
 * @returns {Array<{soThe: string, maPin: string, tenHienThi: string, role: string, soLanSai: number, biKhoa: boolean}>}
 */
function tao_danh_sach_tai_khoan_mac_dinh() {
  return DANH_SACH_TAI_KHOAN_MAC_DINH.map((tai_khoan) => ({
    soThe: tai_khoan.soThe,
    maPin: tai_khoan.maPin,
    tenHienThi: tai_khoan.tenHienThi,
    role: tai_khoan.role,
    soLanSai: tai_khoan.soLanSai,
    biKhoa: tai_khoan.biKhoa
  }));
}

/**
 * Đọc danh sách tài khoản từ localStorage; tự khởi tạo dữ liệu mẫu nếu chưa tồn tại hoặc lỗi định dạng.
 * @returns {Array<{soThe: string, maPin: string, tenHienThi: string, role: string, soLanSai: number, biKhoa: boolean}>}
 */
function doc_danh_sach_tai_khoan() {
  try {
    const du_lieu_tho = localStorage.getItem(KHOA_LUU_TAI_KHOAN);
    if (!du_lieu_tho) {
      const mac_dinh = tao_danh_sach_tai_khoan_mac_dinh();
      luu_danh_sach_tai_khoan(mac_dinh);
      return mac_dinh;
    }

    const danh_sach = JSON.parse(du_lieu_tho);
    if (!Array.isArray(danh_sach) || danh_sach.length === 0) {
      const mac_dinh = tao_danh_sach_tai_khoan_mac_dinh();
      luu_danh_sach_tai_khoan(mac_dinh);
      return mac_dinh;
    }

    return danh_sach;
  } catch (loi) {
    const mac_dinh = tao_danh_sach_tai_khoan_mac_dinh();
    luu_danh_sach_tai_khoan(mac_dinh);
    return mac_dinh;
  }
}

/**
 * Lưu toàn bộ danh sách tài khoản vào localStorage.
 * @param {Array} danh_sach
 */
function luu_danh_sach_tai_khoan(danh_sach) {
  localStorage.setItem(KHOA_LUU_TAI_KHOAN, JSON.stringify(danh_sach));
}

/**
 * Tạo bản sao thông tin tài khoản an toàn (ẩn mã PIN) khi trả ra giao diện.
 * @param {{soThe: string, tenHienThi: string, role: string, soLanSai: number, biKhoa: boolean}} tai_khoan
 * @returns {{soThe: string, tenHienThi: string, role: string, soLanSai: number, biKhoa: boolean}}
 */
function tao_ban_sao_an_toan(tai_khoan) {
  return {
    soThe: tai_khoan.soThe,
    tenHienThi: tai_khoan.tenHienThi,
    role: tai_khoan.role,
    soLanSai: tai_khoan.soLanSai,
    biKhoa: tai_khoan.biKhoa
  };
}

/**
 * Đọc phiên đăng nhập hiện tại (currentUser) từ localStorage.
 * @returns {{soThe: string, tenHienThi: string, role: string, soLanSai: number, biKhoa: boolean}|null}
 */
function doc_phien_dang_nhap() {
  try {
    const du_lieu_phien = localStorage.getItem(KHOA_LUU_PHIEN);
    if (!du_lieu_phien) {
      return null;
    }
    const phien = JSON.parse(du_lieu_phien);
    if (!phien || !phien.soThe || !phien.role) {
      return null;
    }
    return phien;
  } catch (loi) {
    return null;
  }
}

// Khởi tạo dữ liệu tài khoản và phiên đăng nhập ngay khi nạp module
let danh_sach_tai_khoan = doc_danh_sach_tai_khoan();
let currentUser = doc_phien_dang_nhap();

/**
 * Lưu phiên đăng nhập hiện tại vào bộ nhớ và localStorage.
 * @param {object|null} nguoi_dung
 */
function cap_nhat_phien_hien_tai(nguoi_dung) {
  currentUser = nguoi_dung ? tao_ban_sao_an_toan(nguoi_dung) : null;
  if (currentUser) {
    localStorage.setItem(KHOA_LUU_PHIEN, JSON.stringify(currentUser));
  } else {
    localStorage.removeItem(KHOA_LUU_PHIEN);
  }
}

/**
 * Lấy thông tin người dùng đang đăng nhập (trả về null nếu chưa đăng nhập).
 * @returns {{soThe: string, tenHienThi: string, role: string, soLanSai: number, biKhoa: boolean}|null}
 */
function lay_nguoi_dung_hien_tai() {
  return currentUser ? tao_ban_sao_an_toan(currentUser) : null;
}

/**
 * Lấy danh sách toàn bộ tài khoản (ẩn mã PIN) phục vụ bảng quản trị của Admin.
 * @returns {Array<{soThe: string, tenHienThi: string, role: string, soLanSai: number, biKhoa: boolean}>}
 */
function lay_danh_sach_tai_khoan() {
  danh_sach_tai_khoan = doc_danh_sach_tai_khoan();
  return danh_sach_tai_khoan.map(tao_ban_sao_an_toan);
}

/**
 * Kiểm tra người dùng hiện tại có phải là Quản trị viên (admin) hay không.
 * @returns {boolean}
 */
function la_quan_tri_vien() {
  return Boolean(currentUser && currentUser.role === 'admin');
}

/**
 * Xác thực đăng nhập bằng Số thẻ/Mã tài khoản và Mã PIN 6 chữ số.
 * Tự động đếm số lần sai và khóa thẻ khi nhập sai đủ 3 lần.
 *
 * @param {string} so_the_nhap Số thẻ hoặc mã tài khoản người dùng nhập.
 * @param {string} ma_pin_nhap Mã PIN 6 chữ số.
 * @returns {{
 *   thanh_cong: boolean,
 *   ma_loi: string|null,
 *   bi_khoa: boolean,
 *   so_lan_sai?: number,
 *   so_lan_con_lai?: number,
 *   role?: string,
 *   currentUser?: object|null,
 *   thong_bao: string
 * }}
 */
function dang_nhap(so_the_nhap, ma_pin_nhap) {
  const so_the = String(so_the_nhap || '').trim();
  const ma_pin = String(ma_pin_nhap || '').trim();

  // Bước 1: Kiểm tra số thẻ đầu vào (không trừ lượt thử)
  if (so_the === '') {
    return {
      thanh_cong: false,
      ma_loi: 'THIEU_SO_THE',
      bi_khoa: false,
      thong_bao: THONG_BAO_XAC_THUC.THIEU_SO_THE
    };
  }

  // Đồng bộ lại từ localStorage để luôn đọc trạng thái khóa mới nhất
  danh_sach_tai_khoan = doc_danh_sach_tai_khoan();

  // Bước 2: Tìm tài khoản; nếu không tồn tại thì báo lỗi rõ ràng và không trừ lượt
  const tai_khoan = danh_sach_tai_khoan.find((muc) => muc.soThe === so_the);
  if (!tai_khoan) {
    return {
      thanh_cong: false,
      ma_loi: 'TAI_KHOAN_KHONG_TON_TAI',
      bi_khoa: false,
      thong_bao: THONG_BAO_XAC_THUC.TAI_KHOAN_KHONG_TON_TAI
    };
  }

  // Bước 3: Nếu tài khoản đang bị khóa thì chặn đăng nhập ngay
  if (tai_khoan.biKhoa === true) {
    return {
      thanh_cong: false,
      ma_loi: 'THE_BI_KHOA',
      bi_khoa: true,
      so_lan_sai: tai_khoan.soLanSai,
      so_lan_con_lai: 0,
      thong_bao: THONG_BAO_XAC_THUC.THE_BI_KHOA
    };
  }

  // Bước 4: Kiểm tra định dạng mã PIN gồm đúng 6 chữ số (không trừ lượt nếu nhập thiếu/sai định dạng)
  if (!/^\d{6}$/.test(ma_pin)) {
    return {
      thanh_cong: false,
      ma_loi: 'PIN_KHONG_HOP_LE',
      bi_khoa: false,
      so_lan_sai: tai_khoan.soLanSai,
      so_lan_con_lai: SO_LAN_SAI_TOI_DA - tai_khoan.soLanSai,
      thong_bao: THONG_BAO_XAC_THUC.PIN_KHONG_HOP_LE
    };
  }

  // Bước 5: Kiểm tra đúng/sai mã PIN và xử lý khóa thẻ khi sai đủ 3 lần
  if (tai_khoan.maPin !== ma_pin) {
    tai_khoan.soLanSai += 1;

    if (tai_khoan.soLanSai >= SO_LAN_SAI_TOI_DA) {
      tai_khoan.biKhoa = true;
      luu_danh_sach_tai_khoan(danh_sach_tai_khoan);

      return {
        thanh_cong: false,
        ma_loi: 'THE_BI_KHOA',
        bi_khoa: true,
        so_lan_sai: tai_khoan.soLanSai,
        so_lan_con_lai: 0,
        thong_bao: THONG_BAO_XAC_THUC.THE_BI_KHOA
      };
    }

    const so_lan_con_lai = SO_LAN_SAI_TOI_DA - tai_khoan.soLanSai;
    luu_danh_sach_tai_khoan(danh_sach_tai_khoan);

    return {
      thanh_cong: false,
      ma_loi: 'SAI_PIN',
      bi_khoa: false,
      so_lan_sai: tai_khoan.soLanSai,
      so_lan_con_lai: so_lan_con_lai,
      thong_bao: `Mã PIN không đúng. Bạn còn ${so_lan_con_lai} lần thử!`
    };
  }

  // Bước 6: Đăng nhập thành công -> đặt lại soLanSai = 0 và lưu phiên currentUser
  tai_khoan.soLanSai = 0;
  luu_danh_sach_tai_khoan(danh_sach_tai_khoan);
  cap_nhat_phien_hien_tai(tai_khoan);

  return {
    thanh_cong: true,
    ma_loi: null,
    bi_khoa: false,
    role: currentUser.role,
    currentUser: lay_nguoi_dung_hien_tai(),
    thong_bao: `Đăng nhập thành công! Xin chào ${currentUser.tenHienThi}.`
  };
}

/**
 * Đăng xuất: xóa phiên đăng nhập hiện tại (currentUser) nhưng giữ nguyên
 * trạng thái khóa thẻ của các tài khoản và số dư kho tiền ATM.
 * @returns {{thanh_cong: boolean, thong_bao: string}}
 */
function dang_xuat() {
  cap_nhat_phien_hien_tai(null);
  return {
    thanh_cong: true,
    thong_bao: 'Đã đăng xuất khỏi phiên làm việc.'
  };
}

/**
 * Mở khóa một tài khoản bị khóa do nhập sai mã PIN 3 lần.
 * Chỉ tài khoản có quyền Quản trị viên (role === 'admin') mới được phép gọi hàm này.
 *
 * @param {string} soThe Số thẻ/mã tài khoản cần mở khóa.
 * @returns {{thanh_cong: boolean, ma_loi: string|null, thong_bao: string}}
 */
function mo_khoa_tai_khoan(soThe) {
  // Kiểm tra phân quyền: bắt buộc phải đang đăng nhập với vai trò admin
  if (!la_quan_tri_vien()) {
    return {
      thanh_cong: false,
      ma_loi: 'KHONG_CO_QUYEN_ADMIN',
      thong_bao: THONG_BAO_XAC_THUC.KHONG_CO_QUYEN_ADMIN
    };
  }

  const ma_can_mo = String(soThe || '').trim();
  danh_sach_tai_khoan = doc_danh_sach_tai_khoan();
  const tai_khoan = danh_sach_tai_khoan.find((muc) => muc.soThe === ma_can_mo);

  if (!tai_khoan) {
    return {
      thanh_cong: false,
      ma_loi: 'TAI_KHOAN_KHONG_TON_TAI',
      thong_bao: THONG_BAO_XAC_THUC.TAI_KHOAN_KHONG_TON_TAI
    };
  }

  tai_khoan.biKhoa = false;
  tai_khoan.soLanSai = 0;
  luu_danh_sach_tai_khoan(danh_sach_tai_khoan);

  return {
    thanh_cong: true,
    ma_loi: null,
    thong_bao: `Đã mở khóa thành công cho tài khoản ${tai_khoan.soThe} (${tai_khoan.tenHienThi}).`
  };
}

/*
 * =========================================================================
 * GHI CHÚ DANH SÁCH TÀI KHOẢN MẪU (PHỤC VỤ KIỂM THỬ & BẢO VỆ ĐỒ ÁN)
 * -------------------------------------------------------------------------
 * 1. User 1 (Người dùng chính) : Số thẻ = 1001 | PIN = 123456 | Nguyễn Văn A      | role = user
 * 2. User 2 (Dự phòng test)    : Số thẻ = 1002 | PIN = 654321 | Trần Thị B        | role = user
 * 3. Admin (Quản trị viên ATM) : Số thẻ = 9999 | PIN = 999999 | Quản trị viên ATM | role = admin
 * -------------------------------------------------------------------------
 * Lưu ý khi vấn đáp:
 * - Nhập sai mã PIN 3 lần liên tiếp -> tài khoản bị đặt biKhoa = true và lưu vào localStorage.
 * - Tải lại trang (F5) vẫn giữ nguyên trạng thái bị khóa.
 * - Chỉ khi đăng nhập tài khoản Admin (9999 / 999999) và gọi mo_khoa_tai_khoan(soThe)
 *   thì tài khoản mới được đặt lại biKhoa = false và soLanSai = 0.
 * =========================================================================
 */
