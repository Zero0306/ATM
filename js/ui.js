'use strict';

(function () {
  const THOI_GIAN_CHO_XU_LY_MS = 950;
  let dang_xu_ly = false;
  let o_nhap_dang_nhap_hien_tai = null;

  const ICON_MAT_MO =
    '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>';
  const ICON_MAT_DONG =
    '<path d="M17.94 17.94A10.9 10.9 0 0 1 12 19c-6.5 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94"/>' +
    '<path d="M9.9 4.24A10.8 10.8 0 0 1 12 4c6.5 0 10 7 10 7a21.8 21.8 0 0 1-3.17 4.49"/>' +
    '<line x1="1" y1="1" x2="23" y2="23"/>';
  const ICON_O_KHOA =
    '<span class="status-lock-icon" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2">' +
    '<rect x="4" y="11" width="16" height="10" rx="2"/>' +
    '<path d="M8 11V7a4 4 0 0 1 8 0v4"/>' +
    '</svg></span>';

  const phan_tu_dom = {
    dong_ho: document.getElementById('live-clock'),
    thanh_nguoi_dung: document.getElementById('header-user-bar'),
    ten_nguoi_dung_header: document.getElementById('header-user-name'),
    nhan_quyen_header: document.getElementById('header-user-role'),
    nut_dang_xuat: document.getElementById('btn-logout'),

    // Màn hình đăng nhập
    man_hinh_dang_nhap: document.getElementById('man-hinh-dang-nhap'),
    o_so_the: document.getElementById('login-so-the'),
    o_ma_pin: document.getElementById('login-ma-pin'),
    nut_hien_an_pin: document.getElementById('btn-toggle-pin'),
    bieu_tuong_mat_pin: document.getElementById('icon-pin-eye'),
    hop_trang_thai_dang_nhap: document.getElementById('login-status-box'),
    cac_phim_dang_nhap: document.querySelectorAll('.login-key-btn[data-login-key]'),
    nut_xoa_dang_nhap: document.getElementById('btn-login-clear'),
    nut_xoa_mot_so: document.getElementById('btn-login-backspace'),
    nut_dang_nhap: document.getElementById('btn-login-submit'),
    nut_mo_rong_demo: document.getElementById('btn-toggle-demo-accounts'),
    nhan_mo_rong_demo: document.getElementById('demo-accounts-chevron'),
    danh_sach_demo: document.getElementById('demo-accounts-list'),
    cac_nut_dien_nhanh: document.querySelectorAll('.btn-quick-fill'),

    // Màn hình ứng dụng chính
    man_hinh_ung_dung: document.getElementById('man-hinh-ung-dung'),
    loi_chao_lcd: document.getElementById('lcd-greeting-user'),
    nhan_giai_doan_lcd: document.getElementById('lcd-stage-badge'),
    o_nhap_so_tien: document.getElementById('withdraw-amount-input'),
    xem_truoc_so_tien: document.getElementById('formatted-amount-preview'),
    khung_trang_thai: document.getElementById('atm-status-box'),
    cac_nut_rut_nhanh: document.querySelectorAll('.quick-btn'),
    cac_phim_so: document.querySelectorAll('.key-btn[data-key]'),
    nut_xoa: document.getElementById('btn-clear'),
    nut_enter: document.getElementById('btn-enter'),
    nut_rut_tien: document.getElementById('btn-withdraw'),
    den_khay_tien: document.getElementById('dispenser-led'),
    khay_xuat_tien: document.getElementById('cash-dispenser-tray'),

    // Khu vực quản trị Admin
    khu_vuc_quan_tri: document.getElementById('khu-vuc-quan-tri'),
    cac_nut_tab_admin: document.querySelectorAll('.admin-tab-btn'),
    cac_khung_tab_admin: document.querySelectorAll('.admin-tab-panel'),

    // Kho tiền
    than_bang_kho: document.getElementById('vault-table-body'),
    tong_tien_kho: document.getElementById('vault-total-money'),
    tong_so_to_kho: document.getElementById('vault-total-notes'),
    chan_bang_tien: document.getElementById('vault-foot-money'),
    chan_bang_so_to: document.getElementById('vault-foot-notes'),
    phan_hoi_kho: document.getElementById('vault-status-message'),
    nut_khoi_phuc: document.getElementById('btn-reset-vault'),
    nut_lam_rong_kho: document.getElementById('btn-empty-vault'),
    nut_kho_mau_800k: document.getElementById('btn-preset-800k'),
    nut_kho_mau_110k: document.getElementById('btn-preset-110k'),

    // Quản lý tài khoản
    than_bang_tai_khoan: document.getElementById('account-table-body'),
    phan_hoi_tai_khoan: document.getElementById('account-status-message'),

    // Kiểm thử
    nut_chay_kiem_thu: document.getElementById('btn-run-tests'),
    bieu_ngu_kiem_thu: document.getElementById('test-summary-banner'),
    than_bang_kiem_thu: document.getElementById('test-results-body')
  };

  /**
   * Cập nhật đồng hồ thời gian thực trên thanh tiêu đề ngân hàng.
   */
  function cap_nhat_dong_ho() {
    const hien_tai = new Date();
    const them_so_khong = (so) => String(so).padStart(2, '0');
    phan_tu_dom.dong_ho.textContent =
      `${them_so_khong(hien_tai.getHours())}:${them_so_khong(hien_tai.getMinutes())}:${them_so_khong(hien_tai.getSeconds())} | ` +
      `${them_so_khong(hien_tai.getDate())}/${them_so_khong(hien_tai.getMonth() + 1)}/${hien_tai.getFullYear()}`;
  }

  /* =====================================================================
   * PHẦN 1: QUẢN LÝ ĐĂNG NHẬP, PHÂN QUYỀN (USER / ADMIN) & KHÓA THẺ
   * ===================================================================== */

  /**
   * Hiển thị trạng thái trên màn hình đăng nhập (sẵn sàng, cảnh báo vàng, hoặc khóa đỏ kèm ổ khóa).
   * @param {'idle'|'warning'|'error'|'success'} loai
   * @param {string} tieu_de
   * @param {string} noi_dung
   * @param {boolean} [hien_o_khoa]
   */
  function hien_thi_trang_thai_dang_nhap(loai, tieu_de, noi_dung, hien_o_khoa) {
    phan_tu_dom.hop_trang_thai_dang_nhap.className = `lcd-status login-status-box status-${loai}`;
    const bieu_tuong = hien_o_khoa ? ICON_O_KHOA : '';
    phan_tu_dom.hop_trang_thai_dang_nhap.innerHTML =
      `<div class="status-title">${bieu_tuong}<span>${tieu_de}</span></div>` +
      `<div class="status-detail">${noi_dung}</div>`;
  }

  /**
   * Chuyển đổi tab chức năng trong khu vực quản trị của Admin.
   * @param {'kho-tien'|'tai-khoan'|'kiem-thu'} ten_tab
   */
  function chuyen_tab_admin(ten_tab) {
    phan_tu_dom.cac_nut_tab_admin.forEach((nut) => {
      const dang_chon = nut.getAttribute('data-admin-tab') === ten_tab;
      nut.classList.toggle('active', dang_chon);
      nut.setAttribute('aria-selected', dang_chon ? 'true' : 'false');
    });

    phan_tu_dom.cac_khung_tab_admin.forEach((khung) => {
      const dung_tab = khung.id === `tab-${ten_tab}`;
      khung.classList.toggle('hidden', !dung_tab);
    });

    if (ten_tab === 'tai-khoan') {
      hien_thi_bang_tai_khoan();
    } else if (ten_tab === 'kho-tien') {
      hien_thi_bang_kho_tien();
    }
  }

  /**
   * Cập nhật giao diện theo phiên đăng nhập hiện tại (chưa đăng nhập / user / admin).
   */
  function dieu_huong_theo_phien() {
    const nguoi_dung = lay_nguoi_dung_hien_tai();

    if (!nguoi_dung) {
      // Chưa đăng nhập: hiển thị màn hình đăng nhập, ẩn ứng dụng chính & thanh user
      phan_tu_dom.man_hinh_dang_nhap.classList.remove('hidden');
      phan_tu_dom.man_hinh_ung_dung.classList.add('hidden');
      phan_tu_dom.thanh_nguoi_dung.classList.add('hidden');
      o_nhap_dang_nhap_hien_tai = phan_tu_dom.o_so_the;
      return;
    }

    // Đã đăng nhập: cập nhật header chung
    phan_tu_dom.man_hinh_dang_nhap.classList.add('hidden');
    phan_tu_dom.man_hinh_ung_dung.classList.remove('hidden');
    phan_tu_dom.thanh_nguoi_dung.classList.remove('hidden');
    phan_tu_dom.ten_nguoi_dung_header.textContent = nguoi_dung.tenHienThi;
    phan_tu_dom.loi_chao_lcd.textContent = `Xin chào, ${nguoi_dung.tenHienThi}!`;

    if (nguoi_dung.role === 'admin') {
      phan_tu_dom.nhan_quyen_header.textContent = 'QUẢN TRỊ VIÊN';
      phan_tu_dom.nhan_quyen_header.className = 'header-role-badge role-admin';
      phan_tu_dom.man_hinh_ung_dung.classList.remove('che-do-user');
      phan_tu_dom.khu_vuc_quan_tri.classList.remove('hidden');
      hien_thi_bang_kho_tien();
      hien_thi_bang_tai_khoan();
      chuyen_tab_admin('kho-tien');
    } else {
      // Phân quyền User: chỉ hiển thị máy ATM rút tiền, ẩn toàn bộ khu vực quản trị
      phan_tu_dom.nhan_quyen_header.textContent = 'NGƯỜI DÙNG';
      phan_tu_dom.nhan_quyen_header.className = 'header-role-badge role-user';
      phan_tu_dom.man_hinh_ung_dung.classList.add('che-do-user');
      phan_tu_dom.khu_vuc_quan_tri.classList.add('hidden');
    }

    xu_ly_xoa_nhap_lieu();
  }

  /**
   * Thực thi kiểm tra đăng nhập bằng hàm dang_nhap trong auth.js.
   */
  function xu_ly_dang_nhap() {
    const ket_qua = dang_nhap(phan_tu_dom.o_so_the.value, phan_tu_dom.o_ma_pin.value);

    if (ket_qua.thanh_cong) {
      hien_thi_trang_thai_dang_nhap('success', 'Đăng nhập thành công', ket_qua.thong_bao, false);
      phan_tu_dom.o_ma_pin.value = '';
      dieu_huong_theo_phien();
      return;
    }

    if (ket_qua.bi_khoa) {
      hien_thi_trang_thai_dang_nhap('error', 'THẺ / TÀI KHOẢN BỊ KHÓA', ket_qua.thong_bao, true);
      phan_tu_dom.o_ma_pin.value = '';
      return;
    }

    if (ket_qua.ma_loi === 'SAI_PIN') {
      hien_thi_trang_thai_dang_nhap('warning', 'Cảnh báo mã PIN', ket_qua.thong_bao, false);
      phan_tu_dom.o_ma_pin.value = '';
      phan_tu_dom.o_ma_pin.focus();
      return;
    }

    hien_thi_trang_thai_dang_nhap('error', 'Không thể đăng nhập', ket_qua.thong_bao, false);
  }

  /**
   * Xử lý đăng xuất: xóa phiên hiện tại và quay về màn hình đăng nhập.
   */
  function xu_ly_dang_xuat() {
    if (dang_xu_ly) {
      return;
    }
    dang_xuat();
    phan_tu_dom.o_ma_pin.value = '';
    phan_tu_dom.o_ma_pin.type = 'password';
    phan_tu_dom.nut_hien_an_pin.setAttribute('aria-pressed', 'false');
    phan_tu_dom.bieu_tuong_mat_pin.innerHTML = ICON_MAT_MO;
    phan_tu_dom.phan_hoi_tai_khoan.className = 'vault-feedback hidden';
    hien_thi_trang_thai_dang_nhap(
      'idle',
      'Sẵn sàng xác thực',
      'Nhập sai mã PIN 3 lần liên tiếp sẽ tự động khóa thẻ để bảo mật.',
      false
    );
    dieu_huong_theo_phien();
  }

  /**
   * Kết xuất bảng QUẢN LÝ TÀI KHOẢN cho Admin.
   */
  function hien_thi_bang_tai_khoan() {
    const danh_sach = lay_danh_sach_tai_khoan();
    phan_tu_dom.than_bang_tai_khoan.innerHTML = danh_sach
      .map((tk) => {
        const la_admin = tk.role === 'admin';
        const nhan_quyen = la_admin
          ? '<span class="demo-role-tag tag-admin">Quản trị viên</span>'
          : '<span class="demo-role-tag tag-user">Người dùng</span>';
        const trang_thai_html = tk.biKhoa
          ? '<span class="account-status-badge locked">Bị khóa</span>'
          : '<span class="account-status-badge active">Hoạt động</span>';
        const thao_tac_html = tk.biKhoa
          ? `<button type="button" class="btn-unlock" data-unlock-card="${tk.soThe}">Mở khóa</button>`
          : '<span class="account-action-none">—</span>';

        return `
          <tr>
            <td><strong>${tk.soThe}</strong></td>
            <td>${tk.tenHienThi}</td>
            <td>${nhan_quyen}</td>
            <td>${tk.soLanSai} / 3</td>
            <td>${trang_thai_html}</td>
            <td>${thao_tac_html}</td>
          </tr>
        `;
      })
      .join('');
  }

  /**
   * Xử lý nút Mở khóa tài khoản do Admin nhấn.
   * @param {string} so_the
   */
  function xu_ly_mo_khoa_tai_khoan(so_the) {
    const ket_qua = mo_khoa_tai_khoan(so_the);
    phan_tu_dom.phan_hoi_tai_khoan.className = `vault-feedback ${ket_qua.thanh_cong ? 'success' : 'error'}`;
    phan_tu_dom.phan_hoi_tai_khoan.textContent = ket_qua.thong_bao;
    if (ket_qua.thanh_cong) {
      hien_thi_bang_tai_khoan();
    }
  }

  /**
   * Lấy ô đang chọn trên màn hình đăng nhập để nhập bằng bàn phím số ảo.
   * @returns {HTMLInputElement}
   */
  function lay_o_nhap_dang_nhap_muc_tieu() {
    if (
      o_nhap_dang_nhap_hien_tai === phan_tu_dom.o_so_the ||
      o_nhap_dang_nhap_hien_tai === phan_tu_dom.o_ma_pin
    ) {
      return o_nhap_dang_nhap_hien_tai;
    }
    return phan_tu_dom.o_so_the;
  }

  /**
   * Nối một chữ số vào ô đang focus trên màn hình đăng nhập.
   * @param {string} chu_so
   */
  function them_chu_so_dang_nhap(chu_so) {
    const o_muc_tieu = lay_o_nhap_dang_nhap_muc_tieu();
    if (o_muc_tieu === phan_tu_dom.o_ma_pin && o_muc_tieu.value.length >= 6) {
      return;
    }
    o_muc_tieu.value += chu_so;
    o_muc_tieu.focus();
  }

  /* =====================================================================
   * PHẦN 2: MÀN HÌNH ATM RÚT TIỀN, QUẢN LÝ KHO TIỀN & KIỂM THỬ
   * ===================================================================== */

  /**
   * Cập nhật nhãn giai đoạn trên màn hình LCD: Chào mừng / Nhập số tiền / Đang xử lý / Kết quả.
   * @param {string} ten_giai_doan
   */
  function dat_giai_doan_lcd(ten_giai_doan) {
    phan_tu_dom.nhan_giai_doan_lcd.textContent = ten_giai_doan;
  }

  /**
   * Chuyển chuỗi nhập liệu thành số nguyên để kiểm tra điều kiện rút tiền.
   * @param {string} chuoi_nhap
   * @returns {number}
   */
  function chuyen_chuoi_thanh_so(chuoi_nhap) {
    const chuoi_cat_khoang_trang = String(chuoi_nhap || '').trim();
    if (chuoi_cat_khoang_trang === '') {
      return 0;
    }
    const chuoi_khong_dau_cach = chuoi_cat_khoang_trang.replace(/\s+/g, '');

    if (/^-?\d{1,3}(\.\d{3})+$/.test(chuoi_khong_dau_cach)) {
      return Number(chuoi_khong_dau_cach.replace(/\./g, ''));
    }

    if (/^-?\d+$/.test(chuoi_khong_dau_cach)) {
      return Number(chuoi_khong_dau_cach);
    }

    return NaN;
  }

  /**
   * Cập nhật khung xem trước số tiền chuẩn (ví dụ: 1.880.000đ) và trạng thái LCD.
   */
  function cap_nhat_xem_truoc_tien() {
    const gia_tri_tho = phan_tu_dom.o_nhap_so_tien.value;
    const so_tien = chuyen_chuoi_thanh_so(gia_tri_tho);

    if (gia_tri_tho.trim() === '') {
      phan_tu_dom.xem_truoc_so_tien.textContent = '0đ';
      if (!dang_xu_ly) {
        dat_giai_doan_lcd('Chào mừng');
      }
    } else if (Number.isInteger(so_tien)) {
      phan_tu_dom.xem_truoc_so_tien.textContent = dinh_dang_tien_vnd(so_tien);
      if (!dang_xu_ly) {
        dat_giai_doan_lcd('Nhập số tiền');
      }
    } else {
      phan_tu_dom.xem_truoc_so_tien.textContent = 'Không hợp lệ';
      if (!dang_xu_ly) {
        dat_giai_doan_lcd('Nhập số tiền');
      }
    }
  }

  /**
   * Khóa hoặc mở khóa các nút điều khiển ATM trong lúc máy đang xử lý (~1 giây).
   * @param {boolean} bi_khoa
   */
  function khoa_nut_dieu_khien(bi_khoa) {
    phan_tu_dom.nut_rut_tien.disabled = bi_khoa;
    phan_tu_dom.nut_enter.disabled = bi_khoa;
    phan_tu_dom.nut_xoa.disabled = bi_khoa;
    phan_tu_dom.o_nhap_so_tien.disabled = bi_khoa;
    phan_tu_dom.cac_nut_rut_nhanh.forEach((nut) => {
      nut.disabled = bi_khoa;
    });
    phan_tu_dom.cac_phim_so.forEach((nut) => {
      nut.disabled = bi_khoa;
    });
  }

  function xoa_highlight_rut_nhanh() {
    phan_tu_dom.cac_nut_rut_nhanh.forEach((nut) => nut.classList.remove('active'));
  }

  /**
   * Hiển thị thông báo trạng thái lên màn hình LCD.
   * @param {'idle'|'processing'|'success'|'error'} loai_trang_thai
   * @param {string} tieu_de
   * @param {string} noi_dung_html
   * @param {string} [html_bo_sung]
   */
  function hien_thi_trang_thai_lcd(loai_trang_thai, tieu_de, noi_dung_html, html_bo_sung) {
    phan_tu_dom.khung_trang_thai.className = `lcd-status status-${loai_trang_thai}`;
    let html = `<div class="status-title">${tieu_de}</div>`;
    html += `<div class="status-detail">${noi_dung_html}</div>`;
    if (html_bo_sung) {
      html += html_bo_sung;
    }
    phan_tu_dom.khung_trang_thai.innerHTML = html;
  }

  /**
   * Hiển thị các tờ tiền trượt ra tại khay xuất tiền hoặc khóa khay khi giao dịch lỗi.
   * @param {Array<{menh_gia: number, so_to_xuat: number}>} ket_qua_xuat_tien
   * @param {boolean} co_loi
   */
  function hien_thi_khay_xuat_tien(ket_qua_xuat_tien, co_loi) {
    if (co_loi || !ket_qua_xuat_tien || ket_qua_xuat_tien.length === 0) {
      phan_tu_dom.khay_xuat_tien.className = 'cash-tray empty';
      phan_tu_dom.khay_xuat_tien.innerHTML = '<p class="tray-empty-msg">Chưa có tiền được xuất ra tại khay.</p>';
      if (co_loi) {
        phan_tu_dom.den_khay_tien.className = 'dispenser-led error';
        phan_tu_dom.den_khay_tien.textContent = 'KHÓA KHAY (LỖI)';
      } else {
        phan_tu_dom.den_khay_tien.className = 'dispenser-led';
        phan_tu_dom.den_khay_tien.textContent = 'CHỜ LỆNH';
      }
      return;
    }

    phan_tu_dom.den_khay_tien.className = 'dispenser-led active';
    phan_tu_dom.den_khay_tien.textContent = 'ĐANG NHẢ TIỀN';

    const danh_sach_the_tien = ket_qua_xuat_tien
      .map((muc, chi_so) => {
        const duong_dan_anh = lay_anh_menh_gia(muc.menh_gia);
        const thanh_tien = muc.menh_gia * muc.so_to_xuat;
        const do_tre_ms = chi_so * 100;
        return `
          <div class="dispensed-note-card" style="animation-delay: ${do_tre_ms}ms">
            <div class="note-visual-stack">
              <img src="${duong_dan_anh}" alt="Tờ tiền ${dinh_dang_tien_vnd(muc.menh_gia)}">
              <span class="note-count-badge">&times; ${muc.so_to_xuat} tờ</span>
            </div>
            <div class="note-meta-denom">${dinh_dang_tien_vnd(muc.menh_gia)}</div>
            <div class="note-meta-sub">Thành tiền: ${dinh_dang_tien_vnd(thanh_tien)}</div>
          </div>
        `;
      })
      .join('');

    phan_tu_dom.khay_xuat_tien.className = 'cash-tray';
    phan_tu_dom.khay_xuat_tien.innerHTML = `<div class="cash-tray-grid">${danh_sach_the_tien}</div>`;
  }

  /**
   * Kết xuất lại bảng QUẢN LÝ KHO TIỀN theo thời gian thực.
   */
  function hien_thi_bang_kho_tien() {
    const trang_thai = lay_trang_thai_kho();
    phan_tu_dom.tong_tien_kho.textContent = dinh_dang_tien_vnd(trang_thai.tong_tien);
    phan_tu_dom.tong_so_to_kho.textContent = `${trang_thai.tong_so_to} tờ`;
    phan_tu_dom.chan_bang_tien.textContent = dinh_dang_tien_vnd(trang_thai.tong_tien);
    phan_tu_dom.chan_bang_so_to.textContent = `${trang_thai.tong_so_to} tờ`;

    phan_tu_dom.than_bang_kho.innerHTML = trang_thai.danh_sach_khay
      .map((khay) => {
        let lop_huy_hieu = 'count-badge';
        if (khay.so_to === 0) {
          lop_huy_hieu += ' empty';
        } else if (khay.so_to <= 5) {
          lop_huy_hieu += ' low';
        }

        return `
          <tr>
            <td>
              <div class="denom-cell">
                <img class="denom-thumb" src="${khay.anh}" alt="Tờ tiền ${dinh_dang_tien_vnd(khay.menh_gia)}">
                <span>${dinh_dang_tien_vnd(khay.menh_gia)}</span>
              </div>
            </td>
            <td><span class="${lop_huy_hieu}">${khay.so_to} tờ</span></td>
            <td><strong>${dinh_dang_tien_vnd(khay.thanh_tien)}</strong></td>
            <td>
              <div class="restock-form">
                <input
                  type="text"
                  inputmode="numeric"
                  class="restock-input"
                  data-restock-input="${khay.menh_gia}"
                  placeholder="Số lượng nạp"
                  aria-label="Số lượng nạp mệnh giá ${dinh_dang_tien_vnd(khay.menh_gia)}"
                >
                <button
                  type="button"
                  class="btn-restock"
                  data-restock-btn="${khay.menh_gia}"
                >NẠP TIỀN</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function hien_thi_phan_hoi_kho(thanh_cong, thong_bao) {
    phan_tu_dom.phan_hoi_kho.className = `vault-feedback ${thanh_cong ? 'success' : 'error'}`;
    phan_tu_dom.phan_hoi_kho.textContent = thong_bao;
  }

  /**
   * Xử lý quy trình rút tiền: hiệu ứng Đang xử lý (~1 giây) -> gọi giải thuật -> cập nhật kết quả.
   */
  function xu_ly_rut_tien() {
    if (dang_xu_ly || !lay_nguoi_dung_hien_tai()) {
      return;
    }

    const so_tien_rut = chuyen_chuoi_thanh_so(phan_tu_dom.o_nhap_so_tien.value);
    dang_xu_ly = true;
    khoa_nut_dieu_khien(true);
    dat_giai_doan_lcd('Đang xử lý');
    hien_thi_khay_xuat_tien([], false);
    phan_tu_dom.den_khay_tien.className = 'dispenser-led';
    phan_tu_dom.den_khay_tien.textContent = 'ĐANG XỬ LÝ';

    hien_thi_trang_thai_lcd(
      'processing',
      '<span class="lcd-spinner" aria-hidden="true"></span><span>Đang xử lý giao dịch...</span>',
      `Đang kiểm tra tồn quỹ và phân bổ mệnh giá cho số tiền <strong>${Number.isInteger(so_tien_rut) ? dinh_dang_tien_vnd(so_tien_rut) : 'đang nhập'}</strong>.`,
      '<div class="lcd-progress-track"><div class="lcd-progress-fill"></div></div>'
    );

    setTimeout(() => {
      const ket_qua = thuc_hien_rut_tien(so_tien_rut);
      dang_xu_ly = false;
      khoa_nut_dieu_khien(false);
      dat_giai_doan_lcd('Kết quả');

      if (ket_qua.thanh_cong) {
        const chi_tiet_menh_gia = ket_qua.ket_qua_xuat_tien
          .map((muc) => `${muc.so_to_xuat} &times; ${dinh_dang_tien_vnd(muc.menh_gia)}`)
          .join(' &nbsp;|&nbsp; ');

        hien_thi_trang_thai_lcd(
          'success',
          ket_qua.thong_bao,
          `Số tiền rút: <strong>${dinh_dang_tien_vnd(so_tien_rut)}</strong>. Vui lòng nhận tiền tại khay bên dưới.`,
          `<div class="status-breakdown">Chi tiết xuất tiền: ${chi_tiet_menh_gia}</div>`
        );
        hien_thi_khay_xuat_tien(ket_qua.ket_qua_xuat_tien, false);
        hien_thi_bang_kho_tien();
      } else {
        hien_thi_trang_thai_lcd('error', 'GIAO DỊCH KHÔNG THÀNH CÔNG', ket_qua.thong_bao);
        hien_thi_khay_xuat_tien([], true);
      }
    }, THOI_GIAN_CHO_XU_LY_MS);
  }

  /**
   * Xóa số tiền đang nhập và đưa màn hình LCD cùng khay tiền về trạng thái chờ ban đầu.
   */
  function xu_ly_xoa_nhap_lieu() {
    if (dang_xu_ly) {
      return;
    }
    phan_tu_dom.o_nhap_so_tien.value = '';
    xoa_highlight_rut_nhanh();
    cap_nhat_xem_truoc_tien();
    dat_giai_doan_lcd('Chào mừng');
    hien_thi_trang_thai_lcd(
      'idle',
      'Trạng thái: Sẵn sàng giao dịch',
      'Nhấn nút RÚT TIỀN hoặc phím ENTER sau khi nhập số tiền.'
    );
    hien_thi_khay_xuat_tien([], false);
  }

  function them_chu_so(chu_so) {
    if (dang_xu_ly) {
      return;
    }
    xoa_highlight_rut_nhanh();
    const chuoi_so_hien_tai = phan_tu_dom.o_nhap_so_tien.value.replace(/\./g, '').trim();
    if (chuoi_so_hien_tai === '0') {
      phan_tu_dom.o_nhap_so_tien.value = chu_so;
    } else {
      phan_tu_dom.o_nhap_so_tien.value = chuoi_so_hien_tai + chu_so;
    }
    cap_nhat_xem_truoc_tien();
    hien_thi_trang_thai_lcd(
      'idle',
      'Trạng thái: Đang nhập số tiền',
      'Kiểm tra số tiền và nhấn RÚT TIỀN hoặc ENTER để xác nhận.'
    );
  }

  /**
   * Xử lý nạp thêm tiền vào một khay mệnh giá cụ thể từ bảng Quản lý kho tiền.
   * @param {number} menh_gia
   */
  function xu_ly_nap_tien(menh_gia) {
    if (dang_xu_ly) {
      return;
    }
    const o_nhap_nap = phan_tu_dom.than_bang_kho.querySelector(`[data-restock-input="${menh_gia}"]`);
    if (!o_nhap_nap) {
      return;
    }
    const ket_qua = nap_tien_vao_khay(menh_gia, o_nhap_nap.value);
    if (ket_qua.thanh_cong) {
      hien_thi_bang_kho_tien();
      hien_thi_phan_hoi_kho(true, ket_qua.thong_bao);
    } else {
      hien_thi_phan_hoi_kho(false, ket_qua.thong_bao);
      o_nhap_nap.focus();
    }
  }

  function hien_thi_ket_qua_kiem_thu(bao_cao) {
    const dat_tat_ca = bao_cao.so_kich_ban_dat === bao_cao.tong_so_kich_ban;
    phan_tu_dom.bieu_ngu_kiem_thu.className = `test-summary ${dat_tat_ca ? 'all-pass' : 'has-fail'}`;
    phan_tu_dom.bieu_ngu_kiem_thu.textContent =
      `Kết quả kiểm thử: ĐẠT ${bao_cao.so_kich_ban_dat}/${bao_cao.tong_so_kich_ban} kịch bản (Xem chi tiết thêm tại Console F12).`;

    phan_tu_dom.than_bang_kiem_thu.innerHTML = bao_cao.danh_sach_ket_qua
      .map((muc) => {
        const lop_nhan = muc.dat ? 'pass' : 'fail';
        const chu_nhan = muc.dat ? 'ĐẠT' : 'KHÔNG ĐẠT';
        return `
          <tr>
            <td><strong>${muc.ma}</strong></td>
            <td>${muc.ten_kich_ban}</td>
            <td>${muc.tom_tat_thuc_te}</td>
            <td><span class="test-badge ${lop_nhan}">${chu_nhan}</span></td>
          </tr>
        `;
      })
      .join('');
  }

  /**
   * Gắn toàn bộ sự kiện cho màn hình đăng nhập, phân quyền, rút tiền, kho tiền và kiểm thử.
   */
  function gan_su_kien() {
    // Theo dõi ô đang focus ở màn hình đăng nhập
    phan_tu_dom.o_so_the.addEventListener('focus', () => {
      o_nhap_dang_nhap_hien_tai = phan_tu_dom.o_so_the;
    });
    phan_tu_dom.o_ma_pin.addEventListener('focus', () => {
      o_nhap_dang_nhap_hien_tai = phan_tu_dom.o_ma_pin;
    });

    // Nút hiện / ẩn mã PIN
    phan_tu_dom.nut_hien_an_pin.addEventListener('click', () => {
      const dang_an = phan_tu_dom.o_ma_pin.type === 'password';
      phan_tu_dom.o_ma_pin.type = dang_an ? 'text' : 'password';
      phan_tu_dom.nut_hien_an_pin.setAttribute('aria-pressed', dang_an ? 'true' : 'false');
      phan_tu_dom.bieu_tuong_mat_pin.innerHTML = dang_an ? ICON_MAT_DONG : ICON_MAT_MO;
      phan_tu_dom.o_ma_pin.focus();
    });

    // Bàn phím số ảo đăng nhập
    phan_tu_dom.cac_phim_dang_nhap.forEach((nut) => {
      nut.addEventListener('click', () => {
        them_chu_so_dang_nhap(nut.getAttribute('data-login-key'));
      });
    });

    phan_tu_dom.nut_xoa_dang_nhap.addEventListener('click', () => {
      const o_muc_tieu = lay_o_nhap_dang_nhap_muc_tieu();
      o_muc_tieu.value = '';
      o_muc_tieu.focus();
    });

    phan_tu_dom.nut_xoa_mot_so.addEventListener('click', () => {
      const o_muc_tieu = lay_o_nhap_dang_nhap_muc_tieu();
      o_muc_tieu.value = o_muc_tieu.value.slice(0, -1);
      o_muc_tieu.focus();
    });

    phan_tu_dom.nut_dang_nhap.addEventListener('click', xu_ly_dang_nhap);
    phan_tu_dom.nut_dang_xuat.addEventListener('click', xu_ly_dang_xuat);

    // Thu gọn / mở rộng hộp Tài khoản demo nhanh
    phan_tu_dom.nut_mo_rong_demo.addEventListener('click', () => {
      const dang_mo = !phan_tu_dom.danh_sach_demo.classList.contains('hidden');
      phan_tu_dom.danh_sach_demo.classList.toggle('hidden', dang_mo);
      phan_tu_dom.nut_mo_rong_demo.setAttribute('aria-expanded', dang_mo ? 'false' : 'true');
      phan_tu_dom.nhan_mo_rong_demo.textContent = dang_mo ? 'Mở rộng' : 'Thu gọn';
    });

    phan_tu_dom.cac_nut_dien_nhanh.forEach((nut) => {
      nut.addEventListener('click', () => {
        phan_tu_dom.o_so_the.value = nut.getAttribute('data-fill-card');
        phan_tu_dom.o_ma_pin.value = nut.getAttribute('data-fill-pin');
        o_nhap_dang_nhap_hien_tai = phan_tu_dom.o_ma_pin;
        phan_tu_dom.o_ma_pin.focus();
        hien_thi_trang_thai_dang_nhap(
          'idle',
          'Đã điền sẵn tài khoản demo',
          'Nhấn ĐĂNG NHẬP hoặc phím Enter để tiếp tục.',
          false
        );
      });
    });

    // Chuyển tab Admin
    phan_tu_dom.cac_nut_tab_admin.forEach((nut) => {
      nut.addEventListener('click', () => {
        chuyen_tab_admin(nut.getAttribute('data-admin-tab'));
      });
    });

    // Nút mở khóa tài khoản trong bảng Quản lý tài khoản
    phan_tu_dom.than_bang_tai_khoan.addEventListener('click', (su_kien) => {
      const nut_mo_khoa = su_kien.target.closest('[data-unlock-card]');
      if (!nut_mo_khoa) {
        return;
      }
      xu_ly_mo_khoa_tai_khoan(nut_mo_khoa.getAttribute('data-unlock-card'));
    });

    // Sự kiện màn hình rút tiền ATM
    phan_tu_dom.o_nhap_so_tien.addEventListener('input', () => {
      xoa_highlight_rut_nhanh();
      cap_nhat_xem_truoc_tien();
      if (!dang_xu_ly) {
        if (phan_tu_dom.o_nhap_so_tien.value.trim() === '') {
          hien_thi_trang_thai_lcd(
            'idle',
            'Trạng thái: Sẵn sàng giao dịch',
            'Nhấn nút RÚT TIỀN hoặc phím ENTER sau khi nhập số tiền.'
          );
        } else {
          hien_thi_trang_thai_lcd(
            'idle',
            'Trạng thái: Đang nhập số tiền',
            'Kiểm tra số tiền và nhấn RÚT TIỀN hoặc ENTER để xác nhận.'
          );
        }
      }
    });

    phan_tu_dom.cac_nut_rut_nhanh.forEach((nut) => {
      nut.addEventListener('click', () => {
        if (dang_xu_ly) {
          return;
        }
        const so_tien = Number(nut.getAttribute('data-amount'));
        xoa_highlight_rut_nhanh();
        nut.classList.add('active');
        phan_tu_dom.o_nhap_so_tien.value = dinh_dang_tien_vnd(so_tien).replace('đ', '');
        cap_nhat_xem_truoc_tien();
        hien_thi_trang_thai_lcd(
          'idle',
          'Trạng thái: Đã chọn số tiền rút nhanh',
          'Nhấn RÚT TIỀN hoặc ENTER để thực hiện giao dịch.'
        );
      });
    });

    phan_tu_dom.cac_phim_so.forEach((nut) => {
      nut.addEventListener('click', () => {
        them_chu_so(nut.getAttribute('data-key'));
      });
    });

    phan_tu_dom.nut_xoa.addEventListener('click', xu_ly_xoa_nhap_lieu);
    phan_tu_dom.nut_enter.addEventListener('click', xu_ly_rut_tien);
    phan_tu_dom.nut_rut_tien.addEventListener('click', xu_ly_rut_tien);

    // Bàn phím máy tính dùng chung cho cả màn hình đăng nhập và màn hình rút tiền
    document.addEventListener('keydown', (su_kien) => {
      const dang_o_man_dang_nhap = !phan_tu_dom.man_hinh_dang_nhap.classList.contains('hidden');
      const muc_tieu = su_kien.target;

      if (dang_o_man_dang_nhap) {
        if (su_kien.key === 'Enter') {
          su_kien.preventDefault();
          xu_ly_dang_nhap();
          return;
        }
        if (su_kien.key === 'Escape') {
          su_kien.preventDefault();
          const o_muc_tieu = lay_o_nhap_dang_nhap_muc_tieu();
          o_muc_tieu.value = '';
          return;
        }
        if (muc_tieu !== phan_tu_dom.o_so_the && muc_tieu !== phan_tu_dom.o_ma_pin) {
          if (/^[0-9]$/.test(su_kien.key)) {
            su_kien.preventDefault();
            them_chu_so_dang_nhap(su_kien.key);
          } else if (su_kien.key === 'Backspace') {
            su_kien.preventDefault();
            const o_muc_tieu = lay_o_nhap_dang_nhap_muc_tieu();
            o_muc_tieu.value = o_muc_tieu.value.slice(0, -1);
          }
        }
        return;
      }

      const la_o_nap_tien = muc_tieu && muc_tieu.hasAttribute && muc_tieu.hasAttribute('data-restock-input');
      if (la_o_nap_tien) {
        if (su_kien.key === 'Enter') {
          su_kien.preventDefault();
          const menh_gia = Number(muc_tieu.getAttribute('data-restock-input'));
          xu_ly_nap_tien(menh_gia);
        }
        return;
      }

      if (su_kien.key === 'Enter') {
        su_kien.preventDefault();
        xu_ly_rut_tien();
        return;
      }

      if (su_kien.key === 'Escape' || su_kien.key === 'Delete') {
        su_kien.preventDefault();
        xu_ly_xoa_nhap_lieu();
        return;
      }

      if (muc_tieu !== phan_tu_dom.o_nhap_so_tien && !dang_xu_ly) {
        if (/^[0-9]$/.test(su_kien.key)) {
          su_kien.preventDefault();
          them_chu_so(su_kien.key);
        } else if (su_kien.key === 'Backspace') {
          su_kien.preventDefault();
          xoa_highlight_rut_nhanh();
          phan_tu_dom.o_nhap_so_tien.value = phan_tu_dom.o_nhap_so_tien.value.slice(0, -1);
          cap_nhat_xem_truoc_tien();
        }
      }
    });

    phan_tu_dom.than_bang_kho.addEventListener('click', (su_kien) => {
      const nut_nap = su_kien.target.closest('[data-restock-btn]');
      if (!nut_nap) {
        return;
      }
      const menh_gia = Number(nut_nap.getAttribute('data-restock-btn'));
      xu_ly_nap_tien(menh_gia);
    });

    phan_tu_dom.nut_khoi_phuc.addEventListener('click', () => {
      if (dang_xu_ly) {
        return;
      }
      const ket_qua = khoi_phuc_kho_mac_dinh();
      hien_thi_bang_kho_tien();
      hien_thi_phan_hoi_kho(ket_qua.thanh_cong, ket_qua.thong_bao);
    });

    phan_tu_dom.nut_lam_rong_kho.addEventListener('click', () => {
      if (dang_xu_ly) {
        return;
      }
      const xac_nhan = window.confirm('Bạn có chắc chắn muốn làm rỗng toàn bộ kho tiền ATM về 0đ?');
      if (!xac_nhan) {
        return;
      }
      const ket_qua = lam_rong_kho();
      hien_thi_bang_kho_tien();
      hien_thi_phan_hoi_kho(ket_qua.thanh_cong, ket_qua.thong_bao);
    });

    phan_tu_dom.nut_kho_mau_800k.addEventListener('click', () => {
      if (dang_xu_ly) {
        return;
      }
      const ket_qua = ap_dung_kho_mau_kiem_thu('800k');
      hien_thi_bang_kho_tien();
      hien_thi_phan_hoi_kho(ket_qua.thanh_cong, ket_qua.thong_bao);
    });

    phan_tu_dom.nut_kho_mau_110k.addEventListener('click', () => {
      if (dang_xu_ly) {
        return;
      }
      const ket_qua = ap_dung_kho_mau_kiem_thu('110k');
      hien_thi_bang_kho_tien();
      hien_thi_phan_hoi_kho(ket_qua.thanh_cong, ket_qua.thong_bao);
    });

    phan_tu_dom.nut_chay_kiem_thu.addEventListener('click', () => {
      if (typeof window.chay_kiem_thu_atm === 'function') {
        const bao_cao = window.chay_kiem_thu_atm();
        hien_thi_ket_qua_kiem_thu(bao_cao);
      }
    });
  }

  // Khởi tạo giao diện và điều hướng theo phiên đăng nhập
  cap_nhat_dong_ho();
  setInterval(cap_nhat_dong_ho, 1000);
  hien_thi_bang_kho_tien();
  hien_thi_bang_tai_khoan();
  cap_nhat_xem_truoc_tien();
  gan_su_kien();
  dieu_huong_theo_phien();
})();
