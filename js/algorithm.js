'use strict';

/**
 * Các thông báo chuẩn của hệ thống ATM Ngân hàng XYZ Demo.
 */
const THONG_BAO_ATM = Object.freeze({
  LOI_SO_TIEN_KHONG_HOP_LE: 'Lỗi: Số tiền rút phải là bội số của 10.000 VNĐ và lớn hơn 0!',
  LOI_KHONG_DU_TIEN: 'Lỗi: Số tiền trong máy ATM không đủ để thực hiện giao dịch!',
  LOI_BAY_TOI_UU_CUC_BO:
    'Giao dịch không thành công: Máy ATM không có đủ cơ cấu mệnh giá tiền lẻ để chi trả chính xác số tiền yêu cầu!',
  TIEU_DE_THANH_CONG: 'GIAO DỊCH THÀNH CÔNG'
});

/**
 * Định dạng số tiền VNĐ có dấu chấm phân cách hàng nghìn và đuôi "đ".
 * Ví dụ: 1880000 -> "1.880.000đ".
 * @param {number} so_tien
 * @returns {string}
 */
function dinh_dang_tien_vnd(so_tien) {
  if (!Number.isFinite(so_tien)) {
    return '0đ';
  }
  const phan_nguyen = Math.trunc(so_tien);
  const dau_am = phan_nguyen < 0 ? '-' : '';
  const chuoi_so = Math.abs(phan_nguyen).toString();
  const chuoi_da_dinh_dang = chuoi_so.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dau_am + chuoi_da_dinh_dang + 'đ';
}

/**
 * Tính tổng giá trị tiền hiện có trong kho ATM.
 * @param {Array<{menh_gia: number, so_to: number}>} danh_sach_kho
 * @returns {number}
 */
function tinh_tong_tien_kho(danh_sach_kho) {
  let tong_tien = 0;
  for (let i = 0; i < danh_sach_kho.length; i++) {
    tong_tien += danh_sach_kho[i].menh_gia * danh_sach_kho[i].so_to;
  }
  return tong_tien;
}

/**
 * Tạo bản sao sâu cho kho tiền và sắp xếp giảm dần theo mệnh giá.
 * Giúp thao tác thử nghiệm không làm ảnh hưởng trực tiếp đến kho chính thức.
 * @param {Array<{menh_gia: number, so_to: number, anh?: string}>} danh_sach_kho
 * @returns {Array<{menh_gia: number, so_to: number, anh?: string}>}
 */
function sao_chep_kho_tien(danh_sach_kho) {
  return danh_sach_kho
    .map((ngan_tien) => ({
      menh_gia: ngan_tien.menh_gia,
      so_to: ngan_tien.so_to,
      anh: ngan_tien.anh || ''
    }))
    .sort((a, b) => b.menh_gia - a.menh_gia);
}

/**
 * Giải thuật Tham lam phân phối mệnh giá tiền ATM có giới hạn tồn quỹ.
 * Hàm dùng chung cho cả giao diện người dùng và bộ kiểm thử tự động.
 *
 * @param {number} so_tien_rut Số tiền khách hàng yêu cầu rút.
 * @param {Array<{menh_gia: number, so_to: number, anh?: string}>} kho_tien_hien_tai Kho tiền hiện tại.
 * @returns {{
 *   thanh_cong: boolean,
 *   ma_loi: string|null,
 *   thong_bao: string,
 *   ket_qua_xuat_tien: Array<{menh_gia: number, so_to_xuat: number}>,
 *   tong_so_to: number,
 *   tien_con_lai: number,
 *   kho_tien_cap_nhat: Array<{menh_gia: number, so_to: number, anh?: string}>
 * }}
 */
function rut_tien_tham_lam(so_tien_rut, kho_tien_hien_tai) {
  // Bước 1: Kiểm tra điều kiện đầu vào (phải là số nguyên dương và chia hết cho 10.000đ)
  if (
    typeof so_tien_rut !== 'number' ||
    !Number.isInteger(so_tien_rut) ||
    so_tien_rut <= 0 ||
    so_tien_rut % 10000 !== 0
  ) {
    return {
      thanh_cong: false,
      ma_loi: 'LOI_SO_TIEN_KHONG_HOP_LE',
      thong_bao: THONG_BAO_ATM.LOI_SO_TIEN_KHONG_HOP_LE,
      ket_qua_xuat_tien: [],
      tong_so_to: 0,
      tien_con_lai: so_tien_rut,
      kho_tien_cap_nhat: sao_chep_kho_tien(kho_tien_hien_tai)
    };
  }

  // Bước 2: Kiểm tra tổng tồn quỹ hiện có trong máy ATM
  const tong_tien_trong_kho = tinh_tong_tien_kho(kho_tien_hien_tai);
  if (so_tien_rut > tong_tien_trong_kho) {
    return {
      thanh_cong: false,
      ma_loi: 'LOI_KHONG_DU_TIEN',
      thong_bao: THONG_BAO_ATM.LOI_KHONG_DU_TIEN,
      ket_qua_xuat_tien: [],
      tong_so_to: 0,
      tien_con_lai: so_tien_rut,
      kho_tien_cap_nhat: sao_chep_kho_tien(kho_tien_hien_tai)
    };
  }

  // Bước 3: Khởi tạo số tiền còn lại và bản sao kho tiền tạm để thử nghiệm
  let tien_con_lai = so_tien_rut;
  const kho_tien_tam = sao_chep_kho_tien(kho_tien_hien_tai);
  const ket_qua_xuat_tien = [];

  // Bước 4: Vòng lặp Tham lam duyệt từ mệnh giá cao nhất (500.000đ) xuống thấp nhất (10.000đ)
  for (let i = 0; i < kho_tien_tam.length; i++) {
    const ngan_tien = kho_tien_tam[i];
    const menh_gia = ngan_tien.menh_gia;
    const so_to_hien_co = ngan_tien.so_to;

    if (tien_con_lai >= menh_gia && so_to_hien_co > 0) {
      const so_to_toi_da_can = Math.floor(tien_con_lai / menh_gia);
      const so_to_xuat = Math.min(so_to_hien_co, so_to_toi_da_can);

      tien_con_lai = tien_con_lai - so_to_xuat * menh_gia;
      ngan_tien.so_to = so_to_hien_co - so_to_xuat;

      ket_qua_xuat_tien.push({
        menh_gia: menh_gia,
        so_to_xuat: so_to_xuat
      });
    }
  }

  // Bước 5: Đánh giá nghiệm toàn cục; chỉ áp dụng kho tạm khi trả đủ từng đồng (tien_con_lai === 0)
  if (tien_con_lai === 0) {
    const tong_so_to = ket_qua_xuat_tien.reduce((tong, muc) => tong + muc.so_to_xuat, 0);
    return {
      thanh_cong: true,
      ma_loi: null,
      thong_bao: `${THONG_BAO_ATM.TIEU_DE_THANH_CONG} — Đã xuất ${tong_so_to} tờ tiền (${dinh_dang_tien_vnd(so_tien_rut)})`,
      ket_qua_xuat_tien: ket_qua_xuat_tien,
      tong_so_to: tong_so_to,
      tien_con_lai: 0,
      kho_tien_cap_nhat: kho_tien_tam
    };
  }

  // Xử lý bẫy tối ưu cục bộ: hủy kho tạm và hoàn tác giữ nguyên kho tiền ban đầu
  return {
    thanh_cong: false,
    ma_loi: 'LOI_BAY_TOI_UU_CUC_BO',
    thong_bao: THONG_BAO_ATM.LOI_BAY_TOI_UU_CUC_BO,
    ket_qua_xuat_tien: [],
    tong_so_to: 0,
    tien_con_lai: tien_con_lai,
    kho_tien_cap_nhat: sao_chep_kho_tien(kho_tien_hien_tai)
  };
}
