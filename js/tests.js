'use strict';

/**
 * Bộ kiểm thử 5 kịch bản chuẩn theo báo cáo Đồ án 1.
 * Sử dụng trực tiếp hàm giải thuật dùng chung rut_tien_tham_lam từ js/algorithm.js.
 */
(function () {
  /**
   * Tạo kho tiền thử nghiệm theo số lượng tờ chỉ định cho từng mệnh giá.
   * @param {Record<number, number>} so_to_theo_menh_gia
   * @returns {Array<{menh_gia: number, so_to: number, anh: string}>}
   */
  function tao_kho_thu_nghiem(so_to_theo_menh_gia) {
    const thu_tu_menh_gia = [500000, 200000, 100000, 50000, 20000, 10000];
    return thu_tu_menh_gia.map((menh_gia) => ({
      menh_gia: menh_gia,
      so_to: Object.prototype.hasOwnProperty.call(so_to_theo_menh_gia, menh_gia)
        ? so_to_theo_menh_gia[menh_gia]
        : 50,
      anh: lay_anh_menh_gia(menh_gia)
    }));
  }

  /**
   * Định dạng danh sách tờ tiền xuất ra thành chuỗi dễ đọc.
   * @param {Array<{menh_gia: number, so_to_xuat: number}>} ket_qua_xuat_tien
   * @returns {string}
   */
  function dinh_dang_chi_tiet_xuat(ket_qua_xuat_tien) {
    if (!ket_qua_xuat_tien || ket_qua_xuat_tien.length === 0) {
      return 'Không xuất tiền';
    }
    return ket_qua_xuat_tien
      .map((muc) => `${muc.so_to_xuat}×${dinh_dang_tien_vnd(muc.menh_gia)}`)
      .join(', ');
  }

  /**
   * Đối chiếu số lượng tờ tiền xuất ra theo từng mệnh giá với kết quả kỳ vọng.
   * @param {Array<{menh_gia: number, so_to_xuat: number}>} ket_qua_xuat_tien
   * @param {Record<number, number>} ky_vong_theo_menh_gia
   * @returns {boolean}
   */
  function khop_so_to_ky_vong(ket_qua_xuat_tien, ky_vong_theo_menh_gia) {
    const thuc_te = {};
    ket_qua_xuat_tien.forEach((muc) => {
      thuc_te[muc.menh_gia] = muc.so_to_xuat;
    });
    const danh_sach_khoa = Object.keys(ky_vong_theo_menh_gia);
    if (Object.keys(thuc_te).length !== danh_sach_khoa.length) {
      return false;
    }
    return danh_sach_khoa.every((khoa) => thuc_te[khoa] === ky_vong_theo_menh_gia[khoa]);
  }

  /**
   * Kiểm tra hai trạng thái kho tiền có giống nhau hoàn toàn hay không (xác minh hoàn tác kho).
   * @param {Array<{menh_gia: number, so_to: number}>} kho_1
   * @param {Array<{menh_gia: number, so_to: number}>} kho_2
   * @returns {boolean}
   */
  function hai_kho_bang_nhau(kho_1, kho_2) {
    if (kho_1.length !== kho_2.length) {
      return false;
    }
    for (let i = 0; i < kho_1.length; i++) {
      if (kho_1[i].menh_gia !== kho_2[i].menh_gia || kho_1[i].so_to !== kho_2[i].so_to) {
        return false;
      }
    }
    return true;
  }

  /**
   * Thực thi toàn bộ 5 kịch bản kiểm thử và xuất kết quả ra Console lẫn giao diện.
   * @returns {{so_kich_ban_dat: number, tong_so_kich_ban: number, danh_sach_ket_qua: Array}}
   */
  function chay_kiem_thu_atm() {
    const danh_sach_ket_qua = [];

    // Kịch bản 1: Kho mặc định (44.000.000đ), rút 1.880.000đ -> xuất 8 tờ
    {
      const kho_1 = tao_kho_tien_mac_dinh();
      const tong_truoc = tinh_tong_tien_kho(kho_1);
      const ket_qua_1 = rut_tien_tham_lam(1880000, kho_1);
      const tong_sau = tinh_tong_tien_kho(ket_qua_1.kho_tien_cap_nhat);
      const ky_vong_1 = {
        500000: 3,
        200000: 1,
        100000: 1,
        50000: 1,
        20000: 1,
        10000: 1
      };
      const dat =
        ket_qua_1.thanh_cong === true &&
        ket_qua_1.tong_so_to === 8 &&
        khop_so_to_ky_vong(ket_qua_1.ket_qua_xuat_tien, ky_vong_1) &&
        tong_truoc - tong_sau === 1880000;

      danh_sach_ket_qua.push({
        ma: 1,
        ten_kich_ban: 'Kho mặc định, rút 1.880.000đ',
        dat: dat,
        tom_tat_thuc_te: `${ket_qua_1.tong_so_to} tờ (${dinh_dang_chi_tiet_xuat(ket_qua_1.ket_qua_xuat_tien)}); Tồn quỹ còn ${dinh_dang_tien_vnd(tong_sau)}`
      });
    }

    // Kịch bản 2: Cạn mệnh giá 500k (200k=1, 100k=10), rút 700.000đ -> 1×200k + 5×100k = 6 tờ
    {
      const kho_2 = tao_kho_thu_nghiem({ 500000: 0, 200000: 1, 100000: 10 });
      const ket_qua_2 = rut_tien_tham_lam(700000, kho_2);
      const ky_vong_2 = { 200000: 1, 100000: 5 };
      const dat =
        ket_qua_2.thanh_cong === true &&
        ket_qua_2.tong_so_to === 6 &&
        khop_so_to_ky_vong(ket_qua_2.ket_qua_xuat_tien, ky_vong_2);

      danh_sach_ket_qua.push({
        ma: 2,
        ten_kich_ban: 'Cạn 500k (200k=1, 100k=10), rút 700.000đ',
        dat: dat,
        tom_tat_thuc_te: `${ket_qua_2.tong_so_to} tờ (${dinh_dang_chi_tiet_xuat(ket_qua_2.ket_qua_xuat_tien)})`
      });
    }

    // Kịch bản 3: Số tiền rút không hợp lệ (125.000đ hoặc -50.000đ) -> Lỗi 1, giữ nguyên kho
    {
      const kho_3 = tao_kho_tien_mac_dinh();
      const ket_qua_3a = rut_tien_tham_lam(125000, kho_3);
      const ket_qua_3b = rut_tien_tham_lam(-50000, kho_3);
      const dat =
        ket_qua_3a.thanh_cong === false &&
        ket_qua_3a.thong_bao === THONG_BAO_ATM.LOI_SO_TIEN_KHONG_HOP_LE &&
        hai_kho_bang_nhau(kho_3, ket_qua_3a.kho_tien_cap_nhat) &&
        ket_qua_3b.thanh_cong === false &&
        ket_qua_3b.thong_bao === THONG_BAO_ATM.LOI_SO_TIEN_KHONG_HOP_LE &&
        hai_kho_bang_nhau(kho_3, ket_qua_3b.kho_tien_cap_nhat);

      danh_sach_ket_qua.push({
        ma: 3,
        ten_kich_ban: 'Số tiền không hợp lệ (125.000đ & -50.000đ)',
        dat: dat,
        tom_tat_thuc_te: `${ket_qua_3a.thong_bao} (Kho giữ nguyên ${dinh_dang_tien_vnd(tinh_tong_tien_kho(ket_qua_3a.kho_tien_cap_nhat))})`
      });
    }

    // Kịch bản 4: Tổng kho còn 800.000đ, rút 1.000.000đ -> Lỗi 2, giữ nguyên kho
    {
      const kho_4 = tao_kho_thu_nghiem({
        500000: 1,
        200000: 1,
        100000: 1,
        50000: 0,
        20000: 0,
        10000: 0
      });
      const ket_qua_4 = rut_tien_tham_lam(1000000, kho_4);
      const tong_sau_4 = tinh_tong_tien_kho(ket_qua_4.kho_tien_cap_nhat);
      const dat =
        ket_qua_4.thanh_cong === false &&
        ket_qua_4.thong_bao === THONG_BAO_ATM.LOI_KHONG_DU_TIEN &&
        tong_sau_4 === 800000 &&
        hai_kho_bang_nhau(kho_4, ket_qua_4.kho_tien_cap_nhat);

      danh_sach_ket_qua.push({
        ma: 4,
        ten_kich_ban: 'Tổng kho 800.000đ, rút 1.000.000đ',
        dat: dat,
        tom_tat_thuc_te: `${ket_qua_4.thong_bao} (Kho giữ nguyên ${dinh_dang_tien_vnd(tong_sau_4)})`
      });
    }

    // Kịch bản 5: Bẫy tối ưu cục bộ (50k=1, 20k=3, tổng 110.000đ), rút 60.000đ -> Lỗi 3, giữ nguyên 110.000đ
    {
      const kho_5 = tao_kho_thu_nghiem({
        500000: 0,
        200000: 0,
        100000: 0,
        50000: 1,
        20000: 3,
        10000: 0
      });
      const ket_qua_5 = rut_tien_tham_lam(60000, kho_5);
      const tong_sau_5 = tinh_tong_tien_kho(ket_qua_5.kho_tien_cap_nhat);
      const dat =
        ket_qua_5.thanh_cong === false &&
        ket_qua_5.thong_bao === THONG_BAO_ATM.LOI_BAY_TOI_UU_CUC_BO &&
        tong_sau_5 === 110000 &&
        hai_kho_bang_nhau(kho_5, ket_qua_5.kho_tien_cap_nhat);

      danh_sach_ket_qua.push({
        ma: 5,
        ten_kich_ban: 'Bẫy tối ưu cục bộ (50k=1, 20k=3), rút 60.000đ',
        dat: dat,
        tom_tat_thuc_te: `${ket_qua_5.thong_bao} (Kho vẫn còn ${dinh_dang_tien_vnd(tong_sau_5)})`
      });
    }

    const so_kich_ban_dat = danh_sach_ket_qua.filter((muc) => muc.dat).length;

    console.group('=== KIỂM THỬ ATM NGÂN HÀNG XYZ DEMO (5 KỊCH BẢN) ===');
    danh_sach_ket_qua.forEach((muc) => {
      console.log(`[${muc.dat ? 'ĐẠT' : 'LỖI'}] Kịch bản ${muc.ma}: ${muc.ten_kich_ban} -> ${muc.tom_tat_thuc_te}`);
    });
    console.log(`Tổng kết: ${so_kich_ban_dat}/${danh_sach_ket_qua.length} kịch bản ĐẠT`);
    console.groupEnd();

    return {
      so_kich_ban_dat: so_kich_ban_dat,
      tong_so_kich_ban: danh_sach_ket_qua.length,
      danh_sach_ket_qua: danh_sach_ket_qua
    };
  }

  window.chay_kiem_thu_atm = chay_kiem_thu_atm;
})();
