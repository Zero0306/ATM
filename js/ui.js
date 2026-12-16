'use strict';

(function () {
  const THOI_GIAN_CHO_XU_LY_MS = 950;
  let dang_xu_ly = false;

  const phan_tu_dom = {
    dong_ho: document.getElementById('live-clock'),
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
    than_bang_kho: document.getElementById('vault-table-body'),
    tong_tien_kho: document.getElementById('vault-total-money'),
    tong_so_to_kho: document.getElementById('vault-total-notes'),
    chan_bang_tien: document.getElementById('vault-foot-money'),
    chan_bang_so_to: document.getElementById('vault-foot-notes'),
    phan_hoi_kho: document.getElementById('vault-status-message'),
    nut_khoi_phuc: document.getElementById('btn-reset-vault'),
    nut_kho_mau_800k: document.getElementById('btn-preset-800k'),
    nut_kho_mau_110k: document.getElementById('btn-preset-110k'),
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

    // Hỗ trợ chuỗi có dấu chấm phân cách hàng nghìn (ví dụ: 1.880.000 hoặc -50.000)
    if (/^-?\d{1,3}(\.\d{3})+$/.test(chuoi_khong_dau_cach)) {
      return Number(chuoi_khong_dau_cach.replace(/\./g, ''));
    }

    // Hỗ trợ chuỗi số nguyên thuần túy (ví dụ: 1880000, 125000, -50000)
    if (/^-?\d+$/.test(chuoi_khong_dau_cach)) {
      return Number(chuoi_khong_dau_cach);
    }

    // Trả về NaN khi có chữ cái hoặc ký tự không hợp lệ để hàm giải thuật báo Lỗi 1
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

  /**
   * Bỏ trạng thái đang chọn trên toàn bộ các nút rút nhanh.
   */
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
    // Khi giao dịch lỗi hoặc chưa xuất tiền thì giữ khay trống hoàn toàn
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
   * Kết xuất lại toàn bộ bảng QUẢN LÝ KHO TIỀN và tổng số dư theo thời gian thực.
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

  /**
   * Hiển thị thông báo kết quả nạp tiền hoặc khôi phục kho quỹ.
   * @param {boolean} thanh_cong
   * @param {string} thong_bao
   */
  function hien_thi_phan_hoi_kho(thanh_cong, thong_bao) {
    phan_tu_dom.phan_hoi_kho.className = `vault-feedback ${thanh_cong ? 'success' : 'error'}`;
    phan_tu_dom.phan_hoi_kho.textContent = thong_bao;
  }

  /**
   * Xử lý quy trình rút tiền: hiệu ứng Đang xử lý (~1 giây) -> gọi giải thuật -> cập nhật kết quả.
   */
  function xu_ly_rut_tien() {
    if (dang_xu_ly) {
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

  /**
   * Nối thêm một chữ số từ bàn phím ảo hoặc bàn phím vật lý vào ô nhập tiền.
   * @param {string} chu_so
   */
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

  /**
   * Hiển thị bảng kết quả chạy 5 kịch bản kiểm thử lên giao diện.
   * @param {{so_kich_ban_dat: number, tong_so_kich_ban: number, danh_sach_ket_qua: Array}} bao_cao
   */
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
   * Gắn toàn bộ sự kiện tương tác cho bàn phím ATM, nút rút nhanh, kho tiền và kiểm thử.
   */
  function gan_su_kien() {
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
        // Bấm nút chọn nhanh chỉ điền số tiền vào ô nhập, không tự động rút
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

    // Hỗ trợ thao tác trực tiếp bằng bàn phím máy tính
    document.addEventListener('keydown', (su_kien) => {
      const muc_tieu = su_kien.target;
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

  // Khởi tạo giao diện ngay khi tải trang
  cap_nhat_dong_ho();
  setInterval(cap_nhat_dong_ho, 1000);
  hien_thi_bang_kho_tien();
  cap_nhat_xem_truoc_tien();
  gan_su_kien();
})();
