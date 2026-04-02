/**
 * Định nghĩa giao diện từng màn hình: HTML string + sự kiện jQuery, gọi HRMS.Api và HRMS.ui.
 * `HRMS.Pages[routeName]($main, ctx)` — ctx gồm `me` (user đã đăng nhập) và `route` (params).
 */
(function (w) {
  w.HRMS = w.HRMS || {};
  var U = HRMS.ui;
  var E = HRMS.enums;

  /** Render icon Material Symbols trong nav (chuỗi HTML). */
  function navIcon(sym) {
    return (
      '<span class="material-symbols-outlined nav-link__icon" aria-hidden="true">' +
      sym +
      "</span>"
    );
  }

  /** Thanh điều hướng nhân viên (Hồ sơ, HĐ, Chấm công, Lương); `active` khớp key item. */
  function navStaff(active) {
    var items = [
      { href: "#/me", key: "me", label: "Tôi / Hồ sơ", sym: "person" },
      { href: "#/me/contracts", key: "contracts", label: "Hợp đồng", sym: "description" },
      { href: "#/attendance", key: "att", label: "Chấm công", sym: "schedule" },
      { href: "#/me/payroll", key: "pay", label: "Lương", sym: "payments" },
    ];
    var h = '<nav class="nav-staff">';
    items.forEach(function (it) {
      h +=
        '<a class="nav-link' +
        (active === it.key ? " is-active" : "") +
        '" href="' +
        it.href +
        '">' +
        navIcon(it.sym) +
        U.escapeHtml(it.label) +
        "</a>";
    });
    h += "</nav>";
    return h;
  }

  /** Sidebar quản lý: nhóm Cá nhân / Nhân sự / Tổ chức / Vận hành. */
  function navManager(active) {
    var groups = [
      {
        label: "Cá nhân",
        items: [{ href: "#/me", key: "meprof", label: "Hồ sơ của tôi", sym: "account_circle" }],
      },
      {
        label: "Nhân sự",
        items: [
          { href: "#/employees", key: "emp", label: "Nhân viên", sym: "groups" },
          { href: "#/contracts", key: "ctr", label: "Hợp đồng", sym: "assignment" },
          { href: "#/documents/employees", key: "docs", label: "Tệp & giấy tờ", sym: "folder_open" },
        ],
      },
      {
        label: "Tổ chức",
        items: [
          { href: "#/org/departments", key: "dept", label: "Phòng ban", sym: "domain" },
          { href: "#/org/positions", key: "pos", label: "Chức vụ", sym: "badge" },
        ],
      },
      {
        label: "Vận hành",
        items: [
          { href: "#/attendance/overview", key: "atov", label: "Chấm công", sym: "monitoring" },
          { href: "#/payroll", key: "pay", label: "Lương", sym: "account_balance_wallet" },
          { href: "#/reports", key: "rep", label: "Báo cáo", sym: "analytics" },
        ],
      },
    ];
    var h = '<nav class="nav-manager">';
    groups.forEach(function (g) {
      h += '<div class="nav-group"><span class="nav-group__label">' + U.escapeHtml(g.label) + "</span>";
      g.items.forEach(function (it) {
        h +=
          '<a class="nav-link' +
          (active === it.key ? " is-active" : "") +
          '" href="' +
          it.href +
          '">' +
          navIcon(it.sym) +
          U.escapeHtml(it.label) +
          "</a>";
      });
      h += "</div>";
    });
    h += "</nav>";
    return h;
  }

  /** Layout một cột: topbar + nav staff + main (dùng cho role staff). */
  function shellStaff(title, activeKey, bodyHtml, subtitle) {
    if (subtitle === undefined) subtitle = "";
    var sub =
      subtitle !== ""
        ? '<p class="page-subtitle">' + U.escapeHtml(subtitle) + "</p>"
        : "";
    return (
      '<div class="layout layout--staff">' +
      '<header class="topbar"><a href="#/me" class="brand" style="text-decoration:none;color:inherit">' +
      '<span class="brand__mark">HR</span><span>HRMS</span></a>' +
      navStaff(activeKey) +
      '<div class="topbar__actions"><span class="user-pill"></span><button type="button" class="btn btn--ghost js-logout">Đăng xuất</button></div></header>' +
      '<main class="main"><header class="page-header"><h1 class="page-title">' +
      U.escapeHtml(title) +
      "</h1>" +
      sub +
      "</header>" +
      bodyHtml +
      "</main></div>"
    );
  }

  /** Layout quản lý: sidebar + main có padding (role manager). */
  function shellManager(title, activeKey, bodyHtml, subtitle) {
    if (subtitle === undefined) subtitle = "";
    var sub =
      subtitle !== ""
        ? '<p class="page-subtitle">' + U.escapeHtml(subtitle) + "</p>"
        : "";
    return (
      '<div class="layout layout--manager">' +
      '<aside class="sidebar">' +
      '<div class="brand brand--side">' +
      '<span class="brand__mark">HR</span>' +
      '<div><div style="font-weight:700;font-size:1.05rem;letter-spacing:-0.02em">HRMS</div>' +
      '<span class="brand__subtitle">Quản lý nhân sự</span></div></div>' +
      navManager(activeKey) +
      '</aside><div class="layout__main"><header style="display: flex; align-items: center;" class="topbar topbar--mgr"><div style="display:flex;align-items:center;justify-content:flex-end;"><span class="user-pill"></span><button type="button" class="btn btn--ghost js-logout">Đăng xuất</button></div></header>' +
      '<main class="main main--pad"><header class="page-header"><h1 class="page-title">' +
      U.escapeHtml(title) +
      "</h1>" +
      sub +
      "</header>" +
      bodyHtml +
      "</main></div></div>"
    );
  }

  /** Chọn shellStaff hoặc shellManager theo `me.role`; opts: body, subtitle, mgrKey/staffKey. */
  function layoutShell(me, title, opts) {
    var body = opts.body;
    var st = opts.subtitle !== undefined ? opts.subtitle : "";
    if (me && me.role === "manager")
      return shellManager(title, opts.mgrKey || "", body, st);
    return shellStaff(title, opts.staffKey || "me", body, st);
  }

  /** Điền text vào ô user góc (tên + vai trò). */
  function setUserPill($root, me) {
    var t =
      (me.employee && me.employee.fullName) ||
      me.email ||
      "User";
    $root.find(".user-pill").text(t + " · " + (me.role === "manager" ? "Quản lý" : "Nhân viên"));
  }

  /** Một dòng bảng 2 cột (label / value) cho HTML xuất PDF. */
  function pdfKvRow(label, value) {
    return (
      "<tr><td style=\"padding:8px 10px;border:1px solid #e2e8f0;background:#f8fafc;width:36%;font-weight:600\">" +
      U.escapeHtml(label) +
      "</td><td style=\"padding:8px 10px;border:1px solid #e2e8f0\">" +
      U.escapeHtml(value) +
      "</td></tr>"
    );
  }

  /** Nội dung HTML in PDF “bản scan hợp đồng” từ metadata file `f`. */
  function contractScanHtml(f) {
    var ct = String(E.contractType[f.contractType] || f.contractType || "—");
    return (
      "<div>" +
      '<h2 style="font-size:18px;margin:0 0 14px;color:#3730a3;border-bottom:3px solid #6366f1;padding-bottom:10px">Bản scan hợp đồng (demo)</h2>' +
      '<p style="margin:0 0 16px;color:#64748b;font-size:12px">Không có giá trị pháp lý — tạo tự động từ dữ liệu.</p>' +
      '<table style="width:100%;border-collapse:collapse;font-size:13px">' +
      pdfKvRow("Tiêu đề", f.title || "—") +
      pdfKvRow("Loại hợp đồng", ct) +
      pdfKvRow("Ngày bắt đầu", f.startDate || "—") +
      pdfKvRow("Ngày kết thúc", f.endDate || "—") +
      pdfKvRow(
        "Lương theo HĐ",
        f.baseSalary != null ? String(U.formatMoney(f.baseSalary)) + " đ" : "—"
      ) +
      pdfKvRow("Ghi chú", f.note || "—") +
      "</table></div>"
    );
  }

  /** HTML phiếu lương (bảng các khoản + trạng thái khóa). */
  function payslipHtml(empName, p) {
    var lock = p.isLocked ? "Đã khóa" : "Chưa khóa";
    return (
      "<div>" +
      '<h2 style="font-size:20px;margin:0 0 16px;color:#312e81;border-bottom:3px solid #6366f1;padding-bottom:10px">Phiếu lương (bản demo)</h2>' +
      '<p style="margin:6px 0;font-size:13px"><strong>Nhân viên:</strong> ' +
      U.escapeHtml(empName) +
      "</p>" +
      '<p style="margin:6px 0;font-size:13px"><strong>Kỳ lương:</strong> ' +
      U.escapeHtml(p.periodCode || "—") +
      "</p>" +
      '<p style="margin:6px 0;font-size:13px"><strong>Ngày chi:</strong> ' +
      U.escapeHtml(p.payDate || "—") +
      "</p>" +
      '<table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:13px">' +
      pdfKvRow("Lương cơ bản", String(U.formatMoney(p.baseSalary)) + " đ") +
      pdfKvRow("Phụ cấp", String(U.formatMoney(p.allowance)) + " đ") +
      pdfKvRow("Thưởng", String(U.formatMoney(p.bonus)) + " đ") +
      pdfKvRow("Phạt", String(U.formatMoney(p.penalty)) + " đ") +
      pdfKvRow("Khấu trừ", String(U.formatMoney(p.deduction)) + " đ") +
      "<tr><td style=\"padding:10px;border:1px solid #c7d2fe;background:#eef2ff;font-weight:700\" colspan=\"2\">Thực lĩnh: " +
      U.escapeHtml(String(U.formatMoney(p.netSalary))) +
      " đ</td></tr>" +
      pdfKvRow("Ghi chú", p.note || "—") +
      pdfKvRow("Trạng thái khóa", lock) +
      "</table>" +
      '<p style="margin:16px 0 0;color:#64748b;font-size:11px">Không có giá trị pháp lý — xuất PDF cục bộ (demo).</p>' +
      "</div>"
    );
  }

  /** HTML bảng lương nhiều dòng để xuất PDF (kỳ + danh sách bản ghi). */
  function payrollExportHtml(periodLabel, entries) {
    var th = "padding:8px 10px;border:1px solid #cbd5e1;background:#e0e7ff;font-size:11px;text-align:left;font-weight:600";
    var td = "padding:7px 9px;border:1px solid #e2e8f0;font-size:11px";
    var cols = ["Nhân viên", "Kỳ", "Lương CB", "Phụ cấp", "Thưởng", "Phạt", "Khấu trừ", "Thực lĩnh", "Khóa"];
    var head =
      "<thead><tr>" +
      cols
        .map(function (h) {
          return "<th style=\"" + th + "\">" + U.escapeHtml(h) + "</th>";
        })
        .join("") +
      "</tr></thead>";
    var rows = entries
      .map(function (p) {
        return (
          "<tr>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(p.employeeName) +
          "</td>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(p.periodCode) +
          "</td>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(String(U.formatMoney(p.baseSalary))) +
          "</td>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(String(U.formatMoney(p.allowance))) +
          "</td>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(String(U.formatMoney(p.bonus))) +
          "</td>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(String(U.formatMoney(p.penalty))) +
          "</td>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(String(U.formatMoney(p.deduction))) +
          "</td>" +
          "<td style=\"" +
          td +
          "\"><strong>" +
          U.escapeHtml(String(U.formatMoney(p.netSalary))) +
          "</strong></td>" +
          "<td style=\"" +
          td +
          "\">" +
          U.escapeHtml(p.isLocked ? "Có" : "Không") +
          "</td>" +
          "</tr>"
        );
      })
      .join("");
    return (
      "<div>" +
      '<h2 style="font-size:18px;margin:0 0 10px;color:#1e1b4b">Bảng lương</h2>' +
      '<p style="margin:0 0 14px;color:#64748b;font-size:12px">Kỳ: <strong>' +
      U.escapeHtml(periodLabel) +
      "</strong> · " +
      entries.length +
      " dòng</p>" +
      '<table style="width:100%;border-collapse:collapse">' +
      head +
      "<tbody>" +
      rows +
      "</tbody></table></div>"
    );
  }

  HRMS.Pages = {
    /** Màn đăng nhập: banner mạng , form email/mật khẩu → Api.login → redirect theo role. */
    login: function ($main) {
      HRMS.Api.networkStatus().then(function (ns) {
        var warn = ns.allowed
          ? '<p class="banner banner--ok">' + U.escapeHtml(ns.message) + "</p>"
          : '<p class="banner banner--warn">Ngoài mạng nội bộ </p>';
        $main.html(
          '<div class="login-page">' +
          '<div style="position: relative;" class="login-page__hero"><div class="login-page__hero-inner">' +
          "<img src='img/quy-trinh-quan-tri-nhan-su.jpg' alt='HRMS' style='width: 100%; width: 100%; position: absolute; top: -580px; border-radius: 12px;' class='login-page__hero-img'/>" +
            "<h2>Một góc nhìn rõ ràng cho đội ngũ</h2>" +
            "<p>Hồ sơ, chấm công, hợp đồng và lương — gom trong một giao diện gọn, dễ thao tác.</p>" +
            "</div></div>" +
            '<div class="login-page__aside">' +
            '<div class="login-card card">' +
            "<h1>Đăng nhập</h1>" +
            '<p class="login-card__lead">HRMS — Quản lý nhân sự (demo)</p>' +
            '<form id="form-login" class="form">' +
            '<label>Email<input type="email" name="email" required autocomplete="username" placeholder="email@congty.vn"/></label>' +
            '<label>Mật khẩu<input type="password" name="password" required autocomplete="current-password" placeholder="••••••"/></label>' +
            '<button style="margin-top: 20px;" type="submit" class="btn btn--primary btn--block">Đăng nhập</button>' +
            "</form></div></div></div>"
        );
        $("#form-login").on("submit", function (e) {
          e.preventDefault();
          var email = $(this).find('[name="email"]').val();
          var password = $(this).find('[name="password"]').val();
          HRMS.Api.login(email, password).then(function (res) {
            if (res.error) {
              U.toast(res.error.message, "error");
              return;
            }
            HRMS.Api.me().then(function (me) {
              HRMS.Router.go(HRMS.Router.defaultForRole(me.role));
            });
          });
        });
      });
    },

    /** Trang 403 — truy cập route chỉ dành cho quản lý khi user không đủ quyền. */
    forbidden: function ($main, ctx) {
      $main.html(
        '<div class="empty-state card">' +
          "<h2>Không có quyền truy cập</h2>" +
          '<p>Bạn không thể mở trang dành cho quản lý.</p>' +
          '<a class="btn btn--primary" href="#/me">Về trang cá nhân</a> ' +
          '<button type="button" class="btn btn--ghost js-logout">Đăng xuất</button>' +
          "</div>"
      );
    },

    /** Hash không khớp route nào. */
    notfound: function ($main) {
      $main.html(
        '<div class="empty-state card"><h2>Không tìm thấy trang</h2><a class="btn" href="#/me">Về trang chủ</a> <button type="button" class="btn btn--ghost js-logout">Đăng xuất</button></div>'
      );
    },

    /** Hồ sơ cá nhân: xem/sửa thông tin, đổi avatar (data URL). */
    me: function ($main, ctx) {
      var me = ctx.me;
      if (!me.employeeId) {
        $main.html(
          layoutShell(me, "Hồ sơ cá nhân", {
            staffKey: "me",
            mgrKey: "meprof",
            body: '<p class="muted">Tài khoản chưa gắn nhân viên .</p>',
          })
        );
        setUserPill($main, me);
        return;
      }
      HRMS.Api.employeeMe(me.employeeId).then(function (emp) {
        if (!emp) {
          $main.html("<p>Lỗi tải hồ sơ.</p>");
          return;
        }
        var gOpts = Object.keys(E.gender)
          .map(function (k) {
            return (
              '<option value="' +
              k +
              '"' +
              (emp.gender === k ? " selected" : "") +
              ">" +
              U.escapeHtml(E.gender[k]) +
              "</option>"
            );
          })
          .join("");
        var body =
          '<div class="grid-2">' +
          '<div class="card"><h3>Thông tin chỉnh sửa được</h3>' +
          '<div class="emp-avatar-block" style="margin-bottom:1rem">' +
          '<div>' +
          '<img id="me-avatar-preview" class="emp-avatar-preview" alt="Ảnh đại diện"' +
          (emp.avatarUrl ? ' src="' + emp.avatarUrl + '"' : "") +
          ' style="' +
          (emp.avatarUrl ? "" : "display:none") +
          '"/>' +
          '<div id="me-avatar-ph" class="emp-avatar-ph" style="' +
          (emp.avatarUrl ? "display:none" : "") +
          '">Chưa có ảnh</div></div>' +
          '<div class="emp-avatar-actions">' +
          '<label class="btn btn--ghost btn--small">Tải ảnh<input type="file" id="me-avatar-input" accept="image/*"/></label> ' +
          '<button type="button" class="btn btn--ghost btn--small js-me-avatar-clear">Xóa ảnh</button></div></div>' +
          '<form id="form-me" class="form">' +
          '<label>Họ tên<input name="fullName" value="' +
          U.escapeHtml(emp.fullName) +
          '" readonly class="input--readonly" title="Chỉ quản lý sửa mã/họ tên"/></label>' +
          '<label>Số điện thoại<input name="phone" value="' +
          U.escapeHtml(emp.phone || "") +
          '"/></label>' +
          '<label>Email cá nhân<input name="emailPersonal" type="email" value="' +
          U.escapeHtml(emp.emailPersonal || "") +
          '"/></label>' +
          '<label>Địa chỉ<textarea name="address" rows="2">' +
          U.escapeHtml(emp.address || "") +
          "</textarea></label>" +
          '<label>Ngày sinh<input name="dateOfBirth" type="date" value="' +
          U.escapeHtml(emp.dateOfBirth || "") +
          '"/></label>' +
          '<label>Giới tính<select name="gender">' +
          gOpts +
          "</select></label>" +
          '<label>CCCD/CMND<input name="nationalId" value="' +
          U.escapeHtml(emp.nationalId || "") +
          '"/></label>' +
          '<button type="submit" class="btn btn--primary">Lưu thay đổi</button></form></div>' +
          '<div class="card"><h3>Phòng ban & chức vụ (chỉ đọc)</h3>' +
          "<p><strong>Phòng ban:</strong> " +
          U.escapeHtml(emp.departmentName) +
          "</p>" +
          "<p><strong>Chức vụ:</strong> " +
          U.escapeHtml(emp.jobPositionName) +
          "</p>" +
          "<p><strong>Mã NV:</strong> " +
          U.escapeHtml(emp.employeeCode) +
          "</p>" +
          "<p><strong>Trạng thái:</strong> " +
          U.escapeHtml(E.employeeStatus[emp.status] || emp.status) +
          "</p>" +
          "<p><strong>Ngày vào làm:</strong> " +
          U.escapeHtml(emp.hireDate || "—") +
          "</p></div></div>";
        $main.html(
          layoutShell(me, "Hồ sơ của tôi", { staffKey: "me", mgrKey: "meprof", body: body })
        );
        setUserPill($main, me);
        $("#me-avatar-input").on("change", function () {
          var file = this.files && this.files[0];
          if (!file) return;
          var input = this;
          U.fileToAvatarDataUrl(file, function (url) {
            HRMS.Api.employeePatch(me.employeeId, { avatarUrl: url }).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã cập nhật ảnh đại diện", "success");
                $("#me-avatar-preview").attr("src", url).show();
                $("#me-avatar-ph").hide();
              }
            });
            $(input).val("");
          });
        });
        $(".js-me-avatar-clear").on("click", function () {
          if (!U.confirm("Xóa ảnh đại diện?")) return;
          HRMS.Api.employeePatch(me.employeeId, { avatarUrl: null }).then(function (r) {
            if (r.error) U.toast(r.error.message, "error");
            else {
              U.toast("Đã xóa ảnh", "success");
              $("#me-avatar-preview").removeAttr("src").hide();
              $("#me-avatar-ph").show();
            }
          });
        });
        $("#form-me").on("submit", function (e) {
          e.preventDefault();
          var $f = $(this);
          HRMS.Api.employeePatch(me.employeeId, {
            phone: $f.find('[name="phone"]').val() || null,
            emailPersonal: $f.find('[name="emailPersonal"]').val() || null,
            address: $f.find('[name="address"]').val() || null,
            dateOfBirth: $f.find('[name="dateOfBirth"]').val() || null,
            gender: $f.find('[name="gender"]').val(),
            nationalId: $f.find('[name="nationalId"]').val() || null,
          }).then(function (r) {
            if (r.error) U.toast(r.error.message, "error");
            else {
              U.toast("Đã cập nhật hồ sơ", "success");
              HRMS.Pages.me($main, ctx);
            }
          });
        });
      });
    },

    /** Danh sách hợp đồng của chính user; tải PDF scan từ metadata file. */
    "me-contracts": function ($main, ctx) {
      var me = ctx.me;
      if (!me.employeeId) {
        $main.html(
          layoutShell(me, "Hợp đồng của tôi", {
            staffKey: "contracts",
            mgrKey: "meprof",
            body: "<p>Không có dữ liệu.</p>",
          })
        );
        setUserPill($main, me);
        return;
      }
      HRMS.Api.contractsMe(me.employeeId).then(function (list) {
        var rows = list
          .map(function (c) {
            return (
              "<tr><td>" +
              U.escapeHtml(c.title || "—") +
              "</td><td>" +
              U.escapeHtml(E.contractType[c.contractType] || c.contractType || "—") +
              "</td><td>" +
              U.escapeHtml(c.startDate || "—") +
              "</td><td>" +
              U.escapeHtml(c.endDate || "—") +
              "</td><td>" +
              U.formatMoney(c.baseSalary) +
              '</td><td><button type="button" class="btn btn--small js-contract-scan" data-eid="' +
              U.escapeHtml(c.employeeId) +
              '" data-fid="' +
              U.escapeHtml(c.id) +
              '">Tải scan</button></td></tr>'
            );
          })
          .join("");
        var body =
          '<div class="card table-wrap"><table class="table"><thead><tr><th>Tiêu đề</th><th>Loại HĐ</th><th>Bắt đầu</th><th>Kết thúc</th><th>Lương HĐ</th><th></th></tr></thead><tbody>' +
          (rows || '<tr><td colspan="6" class="muted">Chưa có hợp đồng</td></tr>') +
          "</tbody></table></div>";
        $main.html(
          layoutShell(me, "Hợp đồng của tôi", {
            staffKey: "contracts",
            mgrKey: "meprof",
            body: body,
          })
        );
        setUserPill($main, me);
        $main.find(".js-contract-scan").on("click", function () {
          var eid = $(this).data("eid");
          var fid = $(this).data("fid");
          HRMS.Api.fileGet(eid, fid).then(function (f) {
            if (!f) {
              U.toast("Không tìm thấy hồ sơ hợp đồng.", "error");
              return;
            }
            var safe = String(f.title || "hop-dong")
              .replace(/[<>:"/\\|?*]+/g, "_")
              .slice(0, 80);
            U.downloadPdfFromHtml("scan-" + safe + ".pdf", contractScanHtml(f)).then(function () {
              U.toast("Đã tải PDF scan hợp đồng.", "success");
            });
          });
        });
      });
    },

    /** Chấm công nhân viên: hôm nay + lịch sử; nút vào/ra ca. */
    attendance: function ($main, ctx) {
      var me = ctx.me;
      if (!me.employeeId) {
        $main.html(
          layoutShell(me, "Chấm công", {
            staffKey: "att",
            mgrKey: "meprof",
            body: "<p>Tài khoản chưa gắn nhân viên.</p>",
          })
        );
        setUserPill($main, me);
        return;
      }
      /** Cập nhật khối UI trạng thái chấm công trong ngày theo bản ghi `rec`. */
      function renderToday(rec) {
        var noteVal = rec && rec.note ? U.escapeHtml(rec.note) : "";
        var actions = "";
        if (!rec || !rec.checkInAt) {
          actions =
            '<div class="stack"><label>Ghi chú (tuỳ chọn)<input id="att-note" type="text" placeholder=""/></label><button type="button" class="btn btn--primary js-checkin">Vào ca</button></div>';
        } else if (!rec.checkOutAt) {
          actions =
            '<p class="ok">Đã vào ca: <strong>' +
            U.formatDateTime(rec.checkInAt) +
            '</strong></p><button type="button" class="btn btn--primary js-checkout">Ra ca</button>';
        } else {
          actions =
            '<p>Đã vào: ' +
            U.formatDateTime(rec.checkInAt) +
            "</p><p>Đã ra: " +
            U.formatDateTime(rec.checkOutAt) +
            "</p>";
        }
        return (
          '<div class="card att-today"><h3>Hôm nay</h3>' +
          actions +
          "</div>"
        );
      }
      var from = new Date();
      from.setMonth(from.getMonth() - 1);
      var fromStr = from.toISOString().slice(0, 10);
      var toStr = new Date().toISOString().slice(0, 10);
      HRMS.Api.attendanceToday(me.employeeId).then(function (todayRec) {
        HRMS.Api.attendanceMeRange(me.employeeId, fromStr, toStr).then(function (hist) {
          hist.sort(function (a, b) {
            return b.workDate.localeCompare(a.workDate);
          });
          var hrows = hist
            .map(function (a) {
              return (
                "<tr><td>" +
                U.escapeHtml(a.workDate) +
                "</td><td>" +
                U.formatDateTime(a.checkInAt) +
                "</td><td>" +
                U.formatDateTime(a.checkOutAt) +
                "</td><td>" +
                U.escapeHtml(a.note || "—") +
                "</td></tr>"
              );
            })
            .join("");
          var body =
            renderToday(todayRec) +
            '<div class="card table-wrap"><h3>Lịch sử</h3><table class="table"><thead><tr><th>Ngày</th><th>Vào ca</th><th>Ra ca</th><th>Ghi chú</th></tr></thead><tbody>' +
            (hrows || '<tr><td colspan="4" class="muted">Chưa có dữ liệu</td></tr>') +
            "</tbody></table></div>";
          $main.html(
            layoutShell(me, "Chấm công", { staffKey: "att", mgrKey: "meprof", body: body })
          );
          setUserPill($main, me);
          $main.find(".js-checkin").on("click", function () {
            var note = $("#att-note").val();
            HRMS.Api.checkIn(me.employeeId, note).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã chấm vào ca", "success");
                HRMS.Pages.attendance($main, ctx);
              }
            });
          });
          $main.find(".js-checkout").on("click", function () {
            HRMS.Api.checkOut(me.employeeId).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã chấm ra ca", "success");
                HRMS.Pages.attendance($main, ctx);
              }
            });
          });
        });
      });
    },

    /** Xem phiếu lương theo kỳ, tải PDF phiếu lương. */
    "me-payroll": function ($main, ctx) {
      var me = ctx.me;
      if (!me.employeeId) {
        $main.html(
          layoutShell(me, "Lương", {
            staffKey: "pay",
            mgrKey: "meprof",
            body: "<p>Không có dữ liệu.</p>",
          })
        );
        setUserPill($main, me);
        return;
      }
      HRMS.Api.payrollPeriodCodes().then(function (codes) {
        var opts = codes
          .map(function (c) {
            return "<option value=\"" + U.escapeHtml(c) + '">' + U.escapeHtml(c) + "</option>";
          })
          .join("");
        var body =
          '<div class="card"><div class="pay-toolbar">' +
          '<label>Kỳ lương<select id="payroll-period">' +
          opts +
          '</select></label><button type="button" class="btn btn--ghost js-slip">Tải phiếu lương</button></div><div id="payroll-detail" class="pay-detail"></div></div>';
        $main.html(
          layoutShell(me, "Lương của tôi", {
            staffKey: "pay",
            mgrKey: "meprof",
            body: body,
          })
        );
        setUserPill($main, me);
        /** Nạp chi tiết lương khi đổi select kỳ hoặc bấm tải. */
        function loadDetail(period) {
          HRMS.Api.payrollMe(me.employeeId, period).then(function (p) {
            if (!p) {
              $("#payroll-detail").html("<p class=\"muted\">Không có dữ liệu kỳ này.</p>");
              return;
            }
            $("#payroll-detail").html(
              '<table class="table table--kv">' +
                "<tr><th>Lương cơ bản</th><td>" +
                U.formatMoney(p.baseSalary) +
                "</td></tr>" +
                "<tr><th>Phụ cấp</th><td>" +
                U.formatMoney(p.allowance) +
                "</td></tr>" +
                "<tr><th>Thưởng</th><td>" +
                U.formatMoney(p.bonus) +
                "</td></tr>" +
                "<tr><th>Phạt</th><td>" +
                U.formatMoney(p.penalty) +
                "</td></tr>" +
                "<tr><th>Khấu trừ</th><td>" +
                U.formatMoney(p.deduction) +
                "</td></tr>" +
                "<tr><th>Thực lĩnh</th><td><strong>" +
                U.formatMoney(p.netSalary) +
                "</strong></td></tr>" +
                "<tr><th>Ghi chú</th><td>" +
                U.escapeHtml(p.note || "—") +
                "</td></tr>" +
                "<tr><th>Khóa</th><td>" +
                (p.isLocked ? "Đã khóa" : "Chưa khóa") +
                "</td></tr></table>"
            );
          });
        }
        var first = codes[0];
        if (first) {
          $("#payroll-period").val(first);
          loadDetail(first);
        }
        $("#payroll-period").on("change", function () {
          loadDetail($(this).val());
        });
        $(".js-load-pay").on("click", function () {
          loadDetail($("#payroll-period").val());
        });
        $(".js-slip").on("click", function () {
          var period = $("#payroll-period").val();
          HRMS.Api.payrollMe(me.employeeId, period).then(function (p) {
            if (!p) {
              U.toast("Không có dữ liệu kỳ này để xuất phiếu.", "error");
              return;
            }
            var empName =
              (me.employee && me.employee.fullName) || me.email || "Nhân viên";
            var fname = "phieu-luong-" + String(period || "ky").replace(/[^\w.-]+/g, "_") + ".pdf";
            U.downloadPdfFromHtml(fname, payslipHtml(empName, p)).then(function () {
              U.toast("Đã tải phiếu lương (PDF).", "success");
            });
          });
        });
      });
    },

    /** Quản lý danh sách NV (quản lý): lọc, modal sửa/xóa. */
    employees: function ($main, ctx) {
      var q = "";
      var dept = "";
      var st = "";
      
      /** Tải lại bảng NV + gắn handler lọc/modal. */
      function load() {
        HRMS.Api.employeesList(q || null, dept || null, st || null, 1, 50).then(function (res) {
          var rows = res.data
            .map(function (e) {
              var thumb = e.avatarUrl
                ? '<img class="emp-thumb" src="' + e.avatarUrl + '" alt="" width="40" height="40"/>'
                : '<span class="emp-thumb--ph" aria-hidden="true"></span>';
              return (
                "<tr><td class=\"emp-thumb-cell\">" +
                thumb +
                "</td><td>" +
                U.escapeHtml(e.employeeCode) +
                "</td><td><a href=\"#/employees/" +
                e.id +
                '">' +
                U.escapeHtml(e.fullName) +
                "</a></td><td>" +
                U.escapeHtml(e.departmentName) +
                "</td><td>" +
                U.escapeHtml(e.jobPositionName) +
                "</td><td>" +
                U.escapeHtml(E.employeeStatus[e.status] || e.status) +
                '</td><td><button type="button" class="btn btn--small btn--primary js-edit-emp" data-id="' +
                e.id +
                '">Sửa</button> <button type="button" class="btn btn--small btn--danger js-del-emp" data-id="' +
                e.id +
                '">Xóa</button></td></tr>'
              );
            })
            .join("");
          var body =
            '<div class="toolbar"><a class="btn btn--primary" href="#/employees/new">+ Thêm nhân viên</a></div>' +
            '<div class="card filters"><input type="search" id="f-q" placeholder="Tìm tên, mã, email..." value="' +
            U.escapeHtml(q) +
            '"/> ' +
            '<select id="f-dept"><option value="">Mọi phòng ban</option></select> ' +
            '<select id="f-st"><option value="">Mọi trạng thái</option></select> ' +
            '<button type="button" class="btn js-filter">Lọc</button></div>' +
            '<div class="card table-wrap"><table class="table"><thead><tr><th class="emp-thumb-cell"></th><th>Mã</th><th>Họ tên</th><th>Phòng ban</th><th>Chức vụ</th><th>Trạng thái</th><th></th></tr></thead><tbody>' +
            rows +
            "</tbody></table></div>" +
            '<div id="editEmpModal" class="modal" style="display:none">' +
              '<div class="modal-overlay"></div>' +
              '<div class="modal-content">' +
                '<div class="modal-header"><h2>Sửa nhân viên</h2><button type="button" class="btn btn--ghost js-close-modal">✕</button></div>' +
                '<form id="editEmpForm" class="form form--grid" style="padding:1rem;">' +
                  '<label>Họ tên<input name="fullName" required/></label>' +
                  '<label>Phòng ban<select name="departmentId" id="editDept" required></select></label>' +
                  '<label>Chức vụ<select name="jobPositionId" id="editPos" required></select></label>' +
                  '<label>Trạng thái<select name="status" id="editStatus" required></select></label>' +
                  '<div class="span-2"><button type="submit" class="btn btn--primary">Lưu</button> <button type="button" class="btn btn--ghost js-close-modal">Hủy</button></div>' +
                '</form>' +
              '</div>' +
            '</div>';
          $main.html(shellManager("Danh sách nhân viên", "emp", body));
          setUserPill($main, ctx.me);
          
          // Load departments for filter and modal
          HRMS.Api.departmentsList().then(function (dr) {
            var $s = $("#f-dept");
            var $editDept = $("#editDept");
            dr.data.forEach(function (d) {
              $s.append(
                '<option value="' +
                  d.id +
                  '"' +
                  (dept === d.id ? " selected" : "") +
                  ">" +
                  U.escapeHtml(d.name) +
                  "</option>"
              );
              $editDept.append(
                '<option value="' + d.id + '">' + U.escapeHtml(d.name) + "</option>"
              );
            });
          });
          
          // Load statuses for filter and modal
          var $st = $("#f-st");
          var $editStatus = $("#editStatus");
          Object.keys(E.employeeStatus).forEach(function (k) {
            $st.append(
              '<option value="' +
                k +
                '"' +
                (st === k ? " selected" : "") +
                ">" +
                U.escapeHtml(E.employeeStatus[k]) +
                "</option>"
            );
            $editStatus.append(
              '<option value="' + k + '">' + U.escapeHtml(E.employeeStatus[k]) + "</option>"
            );
          });
          
          // Load positions for modal
          HRMS.Api.positionsList().then(function (pr) {
            var $editPos = $("#editPos");
            pr.data.forEach(function (p) {
              $editPos.append(
                '<option value="' + p.id + '">' + U.escapeHtml(p.name) + "</option>"
              );
            });
          });
          
          // Filter handler
          $(".js-filter").on("click", function () {
            q = $("#f-q").val();
            dept = $("#f-dept").val();
            st = $("#f-st").val();
            load();
          });
          
          // Edit employee handler
          $(".js-edit-emp").on("click", function () {
            var id = $(this).data("id");
            HRMS.Api.employeeGet(id).then(function (res) {
              if (res.error || !res.data) {
                U.toast("Không tìm thấy nhân viên", "error");
                return;
              }
              var emp = res.data;
              var $form = $("#editEmpForm");
              $form.find('[name="fullName"]').val(emp.fullName || "");
              $form.find('[name="departmentId"]').val(emp.departmentId || "");
              $form.find('[name="jobPositionId"]').val(emp.jobPositionId || "");
              $form.find('[name="status"]').val(emp.status || "");
              $form.data("emp-id", id);
              $("#editEmpModal").show();
            });
          });
          
          // Modal close handlers
          $(".js-close-modal").on("click", function () {
            $("#editEmpModal").hide();
          });
          
          $("#editEmpModal").on("click", function (e) {
            if ($(e.target).is("#editEmpModal")) {
              $(this).hide();
            }
          });
          
          // Form submit handler
          $("#editEmpForm").on("submit", function (e) {
            e.preventDefault();
            var id = $(this).data("emp-id");
            var $f = $(this);
            var updateData = {
              fullName: $f.find('[name="fullName"]').val(),
              departmentId: $f.find('[name="departmentId"]').val(),
              jobPositionId: $f.find('[name="jobPositionId"]').val(),
              status: $f.find('[name="status"]').val()
            };
            HRMS.Api.employeePatch(id, updateData).then(function (res) {
              if (res.error) {
                U.toast(res.error.message, "error");
              } else {
                U.toast("Đã cập nhật nhân viên", "success");
                $("#editEmpModal").hide();
                load();
              }
            });
          });
          
          // Delete employee handler
          $(".js-del-emp").on("click", function () {
            var id = $(this).data("id");
            if (!U.confirm("Xóa nhân viên này?")) return;
            HRMS.Api.employeeDelete(id).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã xóa", "success");
                load();
              }
            });
          });
        });
      }
      load();
    },

    /** Form tạo NV mới (PB, chức vụ, avatar). */
    "employee-new": function ($main, ctx) {
      HRMS.Api.departmentsList().then(function (dr) {
        HRMS.Api.positionsList().then(function (pr) {
          var dopts = dr.data
            .map(function (d) {
              return '<option value="' + d.id + '">' + U.escapeHtml(d.name) + "</option>";
            })
            .join("");
          var popts = pr.data
            .map(function (p) {
              return '<option value="' + p.id + '">' + U.escapeHtml(p.name) + "</option>";
            })
            .join("");
          var stOpts = Object.keys(E.employeeStatus)
            .map(function (k) {
              return '<option value="' + k + '">' + U.escapeHtml(E.employeeStatus[k]) + "</option>";
            })
            .join("");
          var gopts = Object.keys(E.gender)
            .map(function (k) {
              return '<option value="' + k + '">' + U.escapeHtml(E.gender[k]) + "</option>";
            })
            .join("");
          var body =
            '<div class="card"><form id="form-new-emp" class="form form--grid">' +
            '<label>Mã NV *<input name="employeeCode" required/></label>' +
            '<label>Họ tên *<input name="fullName" required/></label>' +
            '<label>Phòng ban *<select name="departmentId" required>' +
            dopts +
            "</select></label>" +
            '<label>Chức vụ *<select name="jobPositionId" required>' +
            popts +
            "</select></label>" +
            '<label>Trạng thái<select name="status">' +
            stOpts +
            "</select></label>" +
            '<label>Ngày sinh<input name="dateOfBirth" type="date"/></label>' +
            '<label>Giới tính<select name="gender">' +
            gopts +
            "</select></label>" +
            '<label>CCCD<input name="nationalId"/></label>' +
            '<label>Điện thoại<input name="phone"/></label>' +
            '<label>Email cá nhân<input name="emailPersonal" type="email"/></label>' +
            '<label class="span-2">Địa chỉ<textarea name="address" rows="2"></textarea></label>' +
            '<label>Ngày vào làm<input name="hireDate" type="date"/></label>' +
            '<div class="span-2 emp-avatar-block">' +
            '<div><p class="muted" style="margin:0 0 0.35rem;font-size:0.85rem">Ảnh đại diện (tùy chọn)</p>' +
            '<img id="new-emp-avatar-preview" class="emp-avatar-preview" alt="" style="display:none"/>' +
            '<div id="new-emp-avatar-ph" class="emp-avatar-ph">Chưa chọn ảnh</div></div>' +
            '<div class="emp-avatar-actions">' +
            '<label class="btn btn--ghost btn--small">Chọn ảnh<input type="file" id="new-emp-avatar-in" accept="image/*"/></label></div></div>' +
            '<div class="span-2"><button type="submit" class="btn btn--primary">Tạo</button> <a class="btn btn--ghost" href="#/employees">Huỷ</a></div></form></div>';
          $main.html(shellManager("Thêm nhân viên", "emp", body));
          setUserPill($main, ctx.me);
          var newEmpAvatarUrl = null;
          $("#new-emp-avatar-in").on("change", function () {
            var file = this.files && this.files[0];
            if (!file) return;
            U.fileToAvatarDataUrl(file, function (url) {
              newEmpAvatarUrl = url;
              $("#new-emp-avatar-preview").attr("src", url).show();
              $("#new-emp-avatar-ph").hide();
            });
            $(this).val("");
          });
          $("#form-new-emp").on("submit", function (e) {
            e.preventDefault();
            var $f = $(this);
            HRMS.Api.employeeCreate({
              employeeCode: $f.find('[name="employeeCode"]').val(),
              fullName: $f.find('[name="fullName"]').val(),
              avatarUrl: newEmpAvatarUrl,
              departmentId: $f.find('[name="departmentId"]').val(),
              jobPositionId: $f.find('[name="jobPositionId"]').val(),
              status: $f.find('[name="status"]').val(),
              dateOfBirth: $f.find('[name="dateOfBirth"]').val() || null,
              gender: $f.find('[name="gender"]').val(),
              nationalId: $f.find('[name="nationalId"]').val() || null,
              phone: $f.find('[name="phone"]').val() || null,
              emailPersonal: $f.find('[name="emailPersonal"]').val() || null,
              address: $f.find('[name="address"]').val() || null,
              hireDate: $f.find('[name="hireDate"]').val() || null,
            }).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã tạo nhân viên", "success");
                HRMS.Router.go("/employees/" + r.data.id);
              }
            });
          });
        });
      });
    },

    /** Chi tiết NV: tab Thông tin / Bằng cấp / Tệp & HĐ; sửa, upload, xuất PDF. */
    "employee-detail": function ($main, ctx) {
      var id = ctx.route.params.id;
      HRMS.Api.employeeGet(id).then(function (r) {
        if (r.error || !r.data) {
          $main.html(shellManager("Chi tiết nhân viên", "emp", "<p>Không tìm thấy.</p>"));
          return;
        }
        var emp = r.data;
        var tabs =
          '<div class="tabs"><button type="button" class="tab is-active" data-tab="info">Thông tin</button>' +
          '<button type="button" class="tab" data-tab="qual">Trình độ & kỹ năng</button>' +
          '<button type="button" class="tab" data-tab="files">Tệp & Hợp đồng</button></div>' +
          '<div id="tab-panel"></div>';
        $main.html(
          shellManager("NV: " + emp.fullName, "emp", '<p class="breadcrumb"><a href="#/employees">← Danh sách</a></p>' + tabs)
        );
        setUserPill($main, ctx.me);

        /** Tab Thông tin: form sửa NV + avatar. */
        function panelInfo() {
          var gopts = Object.keys(E.gender)
            .map(function (k) {
              return (
                '<option value="' +
                k +
                '"' +
                (emp.gender === k ? " selected" : "") +
                ">" +
                U.escapeHtml(E.gender[k]) +
                "</option>"
              );
            })
            .join("");
          var stOpts = Object.keys(E.employeeStatus)
            .map(function (k) {
              return (
                '<option value="' +
                k +
                '"' +
                (emp.status === k ? " selected" : "") +
                ">" +
                U.escapeHtml(E.employeeStatus[k]) +
                "</option>"
              );
            })
            .join("");
          HRMS.Api.departmentsList().then(function (dr) {
            HRMS.Api.positionsList().then(function (pr) {
              var dopts = dr.data
                .map(function (d) {
                  return (
                    '<option value="' +
                    d.id +
                    '"' +
                    (emp.departmentId === d.id ? " selected" : "") +
                    ">" +
                    U.escapeHtml(d.name) +
                    "</option>"
                  );
                })
                .join("");
              var popts = pr.data
                .map(function (p) {
                  return (
                    '<option value="' +
                    p.id +
                    '"' +
                    (emp.jobPositionId === p.id ? " selected" : "") +
                    ">" +
                    U.escapeHtml(p.name) +
                    "</option>"
                  );
                })
                .join("");
              $("#tab-panel").html(
                '<div class="card"><form id="form-emp-edit" class="form form--grid">' +
                  '<div class="span-2 emp-avatar-block">' +
                  '<div>' +
                  '<img id="emp-avatar-preview" class="emp-avatar-preview" alt="Ảnh đại diện"' +
                  (emp.avatarUrl ? ' src="' + emp.avatarUrl + '"' : "") +
                  ' style="' +
                  (emp.avatarUrl ? "" : "display:none") +
                  '"/>' +
                  '<div id="emp-avatar-ph" class="emp-avatar-ph" style="' +
                  (emp.avatarUrl ? "display:none" : "") +
                  '">Chưa có ảnh</div></div>' +
                  '<div class="emp-avatar-actions">' +
                  '<label class="btn btn--ghost btn--small">Tải ảnh lên<input type="file" id="emp-avatar-input" accept="image/*"/></label> ' +
                  '<button type="button" class="btn btn--ghost btn--small js-emp-avatar-clear">Xóa ảnh</button>' +
                  "</div></div>" +
                  '<label>Mã NV<input name="employeeCode" value="' +
                  U.escapeHtml(emp.employeeCode) +
                  '"/></label>' +
                  '<label>Họ tên<input name="fullName" value="' +
                  U.escapeHtml(emp.fullName) +
                  '"/></label>' +
                  '<label>Phòng ban<select name="departmentId">' +
                  dopts +
                  "</select></label>" +
                  '<label>Chức vụ<select name="jobPositionId">' +
                  popts +
                  "</select></label>" +
                  '<label>Trạng thái<select name="status">' +
                  stOpts +
                  "</select></label>" +
                  '<label>Ngày sinh<input name="dateOfBirth" type="date" value="' +
                  U.escapeHtml(emp.dateOfBirth || "") +
                  '"/></label>' +
                  '<label>Giới tính<select name="gender">' +
                  gopts +
                  "</select></label>" +
                  '<label>CCCD<input name="nationalId" value="' +
                  U.escapeHtml(emp.nationalId || "") +
                  '"/></label>' +
                  '<label>Điện thoại<input name="phone" value="' +
                  U.escapeHtml(emp.phone || "") +
                  '"/></label>' +
                  '<label>Email cá nhân<input name="emailPersonal" type="email" value="' +
                  U.escapeHtml(emp.emailPersonal || "") +
                  '"/></label>' +
                  '<label class="span-2">Địa chỉ<textarea name="address" rows="2">' +
                  U.escapeHtml(emp.address || "") +
                  "</textarea></label>" +
                  '<label>Ngày vào làm<input name="hireDate" type="date" value="' +
                  U.escapeHtml(emp.hireDate || "") +
                  '"/></label>' +
                  '<div class="span-2"><button type="submit" class="btn btn--primary">Lưu</button></div></form></div>'
              );
              $("#form-emp-edit").on("submit", function (e) {
                e.preventDefault();
                var $f = $(this);
                HRMS.Api.employeePatch(id, {
                  employeeCode: $f.find('[name="employeeCode"]').val(),
                  fullName: $f.find('[name="fullName"]').val(),
                  departmentId: $f.find('[name="departmentId"]').val(),
                  jobPositionId: $f.find('[name="jobPositionId"]').val(),
                  status: $f.find('[name="status"]').val(),
                  dateOfBirth: $f.find('[name="dateOfBirth"]').val() || null,
                  gender: $f.find('[name="gender"]').val(),
                  nationalId: $f.find('[name="nationalId"]').val() || null,
                  phone: $f.find('[name="phone"]').val() || null,
                  emailPersonal: $f.find('[name="emailPersonal"]').val() || null,
                  address: $f.find('[name="address"]').val() || null,
                  hireDate: $f.find('[name="hireDate"]').val() || null,
                }).then(function (res) {
                  if (res.error) U.toast(res.error.message, "error");
                  else {
                    U.toast("Đã lưu", "success");
                    emp = res.data;
                    HRMS.Pages["employee-detail"]($main, ctx);
                  }
                });
              });
              $("#emp-avatar-input").on("change", function () {
                var file = this.files && this.files[0];
                if (!file) return;
                var input = this;
                U.fileToAvatarDataUrl(file, function (url) {
                  HRMS.Api.employeePatch(id, { avatarUrl: url }).then(function (res) {
                    if (res.error) U.toast(res.error.message, "error");
                    else {
                      U.toast("Đã cập nhật ảnh đại diện", "success");
                      emp = res.data;
                      $("#emp-avatar-preview").attr("src", url).show();
                      $("#emp-avatar-ph").hide();
                    }
                  });
                  $(input).val("");
                });
              });
              $(".js-emp-avatar-clear").on("click", function () {
                if (!U.confirm("Xóa ảnh đại diện?")) return;
                HRMS.Api.employeePatch(id, { avatarUrl: null }).then(function (res) {
                  if (res.error) U.toast(res.error.message, "error");
                  else {
                    U.toast("Đã xóa ảnh", "success");
                    emp = res.data;
                    $("#emp-avatar-preview").removeAttr("src").hide();
                    $("#emp-avatar-ph").show();
                  }
                });
              });
            });
          });
        }

        /** Tab Trình độ & kỹ năng: CRUD qualification. */
        function panelQual() {
          HRMS.Api.qualificationsList(id).then(function (list) {
            var rows = list
              .map(function (q) {
                return (
                  "<tr><td>" +
                  U.escapeHtml(E.qualificationKind[q.kind] || q.kind) +
                  "</td><td>" +
                  U.escapeHtml(q.title) +
                  "</td><td>" +
                  U.escapeHtml(q.detail || "—") +
                  '</td><td><button type="button" class="btn btn--small js-q-edit" data-id="' +
                  q.id +
                  '">Sửa</button> <button type="button" class="btn btn--small btn--danger js-q-del" data-id="' +
                  q.id +
                  '">Xóa</button></td></tr>'
                );
              })
              .join("");
            var kopts = Object.keys(E.qualificationKind)
              .map(function (k) {
                return '<option value="' + k + '">' + U.escapeHtml(E.qualificationKind[k]) + "</option>";
              })
              .join("");
            $("#tab-panel").html(
              '<div class="card"><h3>Thêm mới</h3><form id="form-q" class="form form--inline">' +
                '<select name="kind">' +
                kopts +
                '</select> <input name="title" placeholder="Tiêu đề" required/> <input name="detail" placeholder="Chi tiết"/> ' +
                '<button type="submit" class="btn btn--primary">Thêm</button></form></div>' +
                '<div class="card table-wrap"><table class="table"><thead><tr><th>Loại</th><th>Tiêu đề</th><th>Chi tiết</th><th></th></tr></thead><tbody>' +
                (rows || '<tr><td colspan="4" class="muted">Chưa có</td></tr>') +
                "</tbody></table></div>"
            );
            $("#form-q").on("submit", function (e) {
              e.preventDefault();
              var $f = $(this);
              HRMS.Api.qualificationCreate(id, {
                kind: $f.find('[name="kind"]').val(),
                title: $f.find('[name="title"]').val(),
                detail: $f.find('[name="detail"]').val() || null,
              }).then(function () {
                U.toast("Đã thêm", "success");
                panelQual();
              });
            });
            $(".js-q-del").on("click", function () {
              var qid = $(this).data("id");
              HRMS.Api.qualificationDelete(id, qid).then(function (r) {
                if (r.error) U.toast(r.error.message, "error");
                else {
                  U.toast("Đã xóa", "success");
                  panelQual();
                }
              });
            });
            $(".js-q-edit").on("click", function () {
              var qid = $(this).data("id");
              var item = list.find(function (x) {
                return x.id === qid;
              });
              if (!item) return;
              var nt = prompt("Tiêu đề", item.title);
              if (nt == null) return;
              var nd = prompt("Chi tiết", item.detail || "");
              HRMS.Api.qualificationPatch(id, qid, { title: nt, detail: nd || null }).then(function () {
                U.toast("Đã cập nhật", "success");
                panelQual();
              });
            });
          });
        }

        /** Tab Tệp & Hợp đồng: giấy tờ, HĐ, upload/tải/reupload/xóa. */
        function panelFiles() {
          Promise.all([HRMS.Api.filesList(id), HRMS.Api.contractsMe(id)]).then(function (results) {
            var list = results[0];
            var contractList = results[1];
            // Giấy tờ: mọi tệp không phải hợp đồng (filesList đã theo employee id)
            var docFiles = list.filter(function (f) {
              return f.category !== "contract";
            });
            // Hợp đồng: chỉ bản ghi của đúng nhân viên này (API contractsMe lọc theo employeeId)
            var contractFiles = contractList.filter(function (c) {
              return String(c.employeeId) === String(id);
            });

            /** Tải scan HĐ: cache base64, data URL, hoặc fallback PDF từ metadata. */
            function downloadContractScan(f) {
              if (!f) {
                U.toast("Không tìm thấy hồ sơ hợp đồng.", "error");
                return;
              }
              if (f.fileId && window._contractFilesCache && window._contractFilesCache[f.fileId]) {
                var cached = window._contractFilesCache[f.fileId];
                var link = document.createElement("a");
                link.href = cached.base64;
                link.download =
                  (f.title || "hop-dong") + "_" + new Date().toISOString().slice(0, 10) + ".pdf";
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                U.toast("Đã tải file hợp đồng.", "success");
                return;
              }
              var url = f.fileDownloadUrl;
              if (url && url !== "#" && /^data:/i.test(String(url))) {
                var mimeMatch = String(url).match(/^data:([^;]+);/);
                var mime = mimeMatch ? mimeMatch[1] : "";
                var ext = ".pdf";
                if (mime.indexOf("pdf") !== -1) ext = ".pdf";
                else if (mime.indexOf("word") !== -1 || mime.indexOf("document") !== -1) ext = ".docx";
                else if (mime.indexOf("sheet") !== -1 || mime.indexOf("excel") !== -1) ext = ".xlsx";
                else if (mime.indexOf("image/png") !== -1) ext = ".png";
                else if (mime.indexOf("image/jpeg") !== -1) ext = ".jpg";
                else if (mime.indexOf("zip") !== -1) ext = ".zip";
                var safeName = String(f.title || "tep-hop-dong")
                  .replace(/[<>:"/\\|?*]+/g, "_")
                  .slice(0, 120);
                var a = document.createElement("a");
                a.href = url;
                a.download = safeName + ext;
                a.rel = "noopener";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                U.toast("Đã tải xuống.", "success");
                return;
              }
              if (url && url !== "#" && /^https?:\/\//i.test(String(url))) {
                window.open(url, "_blank", "noopener");
                return;
              }
              var safe = String(f.title || "hop-dong")
                .replace(/[<>:"/\\|?*]+/g, "_")
                .slice(0, 80);
              U.downloadPdfFromHtml("scan-" + safe + ".pdf", contractScanHtml(f)).then(function () {
                U.toast("Đã tải PDF (tạo từ dữ liệu hợp đồng).", "success");
              });
            }

            /** Tải giấy tờ / tệp (data URL dài không dùng window.open — trình duyệt thường chặn hoặc lỗi). */
            function downloadEmployeeDocument(f) {
              if (!f) {
                U.toast("Không tìm thấy tệp.", "error");
                return;
              }
              if (f.fileId && window._contractFilesCache && window._contractFilesCache[f.fileId]) {
                var cached = window._contractFilesCache[f.fileId];
                var link = document.createElement("a");
                link.href = cached.base64;
                link.download = String(cached.name || f.title || "tai-lieu")
                  .replace(/[<>:"/\\|?*]+/g, "_")
                  .slice(0, 180);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                U.toast("Đã tải xuống.", "success");
                return;
              }
              var url = f.fileDownloadUrl;
              if (!url || url === "#") {
                U.toast("Tệp không có dữ liệu để tải.", "error");
                return;
              }
              if (/^data:/i.test(String(url))) {
                var mimeMatch = String(url).match(/^data:([^;]+);/);
                var mime = mimeMatch ? mimeMatch[1] : "";
                var ext = ".bin";
                if (mime.indexOf("pdf") !== -1) ext = ".pdf";
                else if (mime.indexOf("word") !== -1 || mime.indexOf("document") !== -1) ext = ".docx";
                else if (mime.indexOf("sheet") !== -1 || mime.indexOf("excel") !== -1) ext = ".xlsx";
                else if (mime.indexOf("plain") !== -1) ext = ".txt";
                else if (mime.indexOf("image/png") !== -1) ext = ".png";
                else if (mime.indexOf("image/jpeg") !== -1) ext = ".jpg";
                else if (mime.indexOf("zip") !== -1) ext = ".zip";
                var safeName = String(f.title || "tai-lieu")
                  .replace(/[<>:"/\\|?*]+/g, "_")
                  .slice(0, 120);
                var a = document.createElement("a");
                a.href = url;
                a.download = safeName + ext;
                a.rel = "noopener";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                U.toast("Đã tải xuống.", "success");
                return;
              }
              if (/^https?:\/\//i.test(String(url))) {
                window.open(url, "_blank", "noopener");
                return;
              }
              U.toast("Tệp không có dữ liệu hợp lệ để tải.", "error");
            }

            // Render hàng cho danh sách giấy tờ / tệp
            var docRows = docFiles
              .map(function (f) {
                var extra = U.escapeHtml(f.note || "—");
                var actions =
                  '<button type="button" class="btn btn--small js-f-download" data-id="' +
                  f.id +
                  '" title="Tải xuống tệp">Tải xuống</button> ' +
                  '<button type="button" class="btn btn--small js-f-reupload" data-id="' +
                  f.id +
                  '" title="Tải lên lại">Reload</button> ' +
                  '<button type="button" class="btn btn--small btn--danger js-f-del" data-id="' +
                  f.id +
                  '" title="Xóa">Xóa</button>';
                return (
                  "<tr><td>" +
                  U.escapeHtml(E.fileCategory[f.category] || f.category) +
                  "</td><td>" +
                  U.escapeHtml(f.title || "—") +
                  "</td><td>" +
                  extra +
                  "</td><td>" +
                  actions +
                  "</td></tr>"
                );
              })
              .join("");

            // Render hàng cho danh sách hợp đồng (chỉ có tải xuống)
            var contractRows = contractFiles
              .map(function (f) {
                var extra =
                  U.escapeHtml(E.contractType[f.contractType] || "") +
                  " · " +
                  U.escapeHtml(f.startDate || "") +
                  " → " +
                  U.escapeHtml(f.endDate || "—");
                var actions =
                  '<button type="button" class="btn btn--small js-c-download" data-id="' +
                  f.id +
                  '" title="Tải xuống tệp đính kèm">Tải xuống</button>';
                return (
                  "<tr><td>" +
                  U.escapeHtml(E.fileCategory[f.category] || f.category) +
                  "</td><td>" +
                  U.escapeHtml(f.title || "—") +
                  "</td><td>" +
                  extra +
                  "</td><td>" +
                  actions +
                  "</td></tr>"
                );
              })
              .join("");

            var copt = Object.keys(E.fileCategory)
              .map(function (k) {
                return '<option value="' + k + '">' + U.escapeHtml(E.fileCategory[k]) + "</option>";
              })
              .join("");
            var ctopt = Object.keys(E.contractType)
              .map(function (k) {
                return '<option value="' + k + '">' + U.escapeHtml(E.contractType[k]) + "</option>";
              })
              .join("");

            // Render toàn bộ giao diện
            $("#tab-panel").html(
              '<div class="card">' +
                '<h3>Upload Tệp / Giấy Tờ</h3>' +
                '<form id="form-f-upload" class="form form--grid">' +
                '<label>Tệp<input type="file" name="document" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.zip" required/></label>' +
                '<label>Loại<select name="category">' +
                copt +
                '</select></label>' +
                '<label>Tiêu đề<input name="title" placeholder="Nhập tiêu đề (tùy chọn)"/></label>' +
                '<label class="span-2">Ghi chú<input name="note" placeholder="Ghi chú thêm (tùy chọn)"/></label>' +
                '<div class="span-2"><button type="submit" class="btn btn--primary">Tải lên Tệp</button></div>' +
                "</form></div>" +
                (docRows
                  ? '<div style="margin-bottom: 20px;" class="card table-wrap"><h3>Danh Sách Giấy Tờ / Tệp</h3><table class="table"><thead><tr><th>Loại</th><th>Tiêu đề</th><th>Ghi chú</th><th>Hành động</th></tr></thead><tbody>' +
                    docRows +
                    "</tbody></table></div>"
                  : "") +
                (contractRows
                  ? '<div class="card table-wrap"><h3>Hợp đồng — ' +
                    U.escapeHtml(emp.fullName || "nhân viên") +
                    '</h3><table class="table"><thead><tr><th>Loại</th><th>Tiêu đề</th><th>Chi Tiết</th><th>Hành động</th></tr></thead><tbody>' +
                    contractRows +
                    "</tbody></table></div>"
                  : "")
            );

            // Handle upload tệp
            $("#form-f-upload").on("submit", function (e) {
              e.preventDefault();
              var $form = $(this);
              var fileInput = $form.find('[name="document"]')[0];
              var file = fileInput && fileInput.files && fileInput.files[0];

              if (!file) {
                U.toast("Vui lòng chọn tệp", "error");
                return;
              }

              U.fileToDocumentDataUrl(file, function (fileData) {
                HRMS.Api.fileCreate(id, {
                  category: $form.find('[name="category"]').val(),
                  title: $form.find('[name="title"]').val() || fileData.name,
                  note: $form.find('[name="note"]').val() || null,
                  fileDownloadUrl: fileData.dataUrl, // Lưu base64 data URL
                }).then(function (res) {
                  if (res.error) {
                    U.toast(res.error.message, "error");
                  } else {
                    U.toast("Đã tải lên tệp thành công", "success");
                    $form[0].reset();
                    panelFiles();
                  }
                });
              });
            });

            // Handle thêm hợp đồng
            $("#form-f-ct").on("submit", function (e) {
              e.preventDefault();
              var $f = $(this);
              HRMS.Api.fileCreate(id, {
                category: "contract",
                contractType: $f.find('[name="contractType"]').val(),
                title: $f.find('[name="title"]').val() || "Hợp đồng",
                startDate: $f.find('[name="startDate"]').val(),
                endDate: $f.find('[name="endDate"]').val() || null,
                baseSalary: $f.find('[name="baseSalary"]').val() || null,
                note: $f.find('[name="note"]').val() || null,
              }).then(function (res) {
                if (res.error) {
                  U.toast(res.error.message, "error");
                } else {
                  U.toast("Đã thêm hợp đồng", "success");
                  $f[0].reset();
                  panelFiles();
                }
              });
            });

            // Handle tải xuống tệp giấy tờ (data URL → <a download>, không dùng window.open)
            $(".js-f-download").on("click", function () {
              var fid = $(this).attr("data-id") || $(this).data("id");
              HRMS.Api.fileGet(id, fid).then(function (f) {
                downloadEmployeeDocument(f);
              });
            });

            // Handle tải xuống hợp đồng (file upload / data URL / PDF từ dữ liệu)
            $(".js-c-download").on("click", function () {
              var fid = $(this).data("id");
              HRMS.Api.fileGet(id, fid).then(function (f) {
                downloadContractScan(f);
              });
            });

            // Handle tải lên lại tệp
            $(".js-f-reupload").on("click", function () {
              var fid = $(this).data("id");
              var file = list.find(function (f) {
                return f.id === fid;
              });
              if (!file) {
                U.toast("Tệp không tồn tại", "error");
                return;
              }

              // Tạo input file tạm để chọn tệp mới
              var $fileInput = $('<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.zip"/>');
              $fileInput.on("change", function () {
                var newFile = this.files && this.files[0];
                if (!newFile) return;

                U.fileToDocumentDataUrl(newFile, function (fileData) {
                  // Update file với dữ liệu mới
                  HRMS.Api.filePatch(id, fid, {
                    title: fileData.name,
                    fileDownloadUrl: fileData.dataUrl,
                  }).then(function (res) {
                    if (res.error) {
                      U.toast(res.error.message, "error");
                    } else {
                      U.toast("Đã cập nhật tệp thành công", "success");
                      panelFiles();
                    }
                  });
                });
              });
              // Trigger file dialog
              $fileInput.click();
            });

            // Handle xóa tệp
            $(".js-f-del").on("click", function () {
              var fid = $(this).data("id");
              if (!U.confirm("Xác nhận xóa tệp?")) return;

              HRMS.Api.fileDelete(id, fid).then(function (r) {
                if (r.error) {
                  U.toast(r.error.message, "error");
                } else {
                  U.toast("Đã xóa tệp", "success");
                  panelFiles();
                }
              });
            });
          });
        }

        panelInfo();
        $(".tab").on("click", function () {
          $(".tab").removeClass("is-active");
          $(this).addClass("is-active");
          var t = $(this).data("tab");
          if (t === "info") panelInfo();
          else if (t === "qual") panelQual();
          else panelFiles();
        });
      });
    },

    /** CRUD phòng ban (danh sách + thêm + sửa tên + xóa nếu rỗng). */
    departments: function ($main, ctx) {
      /** Render bảng PB và gắn handler form/xóa/sửa. */
      function load() {
        HRMS.Api.departmentsList().then(function (r) {
          var rows = r.data
            .map(function (d) {
              return (
                "<tr><td>" +
                U.escapeHtml(d.code) +
                "</td><td>" +
                U.escapeHtml(d.name) +
                "</td><td>" +
                U.escapeHtml(d.description || "—") +
                "</td><td>" +
                (d.isActive ? "Hoạt động" : "Ngưng") +
                '</td><td><button type="button" class="btn btn--small js-d-edit" data-id="' +
                d.id +
                '">Sửa</button> <button type="button" class="btn btn--small btn--danger js-d-del" data-id="' +
                d.id +
                '">Xóa</button></td></tr>'
              );
            })
            .join("");
          var body =
            '<div class="card"><form id="form-dept" class="form form--inline">' +
            '<input name="code" placeholder="Mã" required/> <input name="name" placeholder="Tên" required/> <input name="description" placeholder="Mô tả" style="min-width:200px"/>' +
            '<label><input type="checkbox" name="isActive" checked/> Hoạt động</label> <button type="submit" class="btn btn--primary">Thêm</button></form></div>' +
            '<div class="card table-wrap"><table class="table"><thead><tr><th>Mã</th><th>Tên</th><th>Mô tả</th><th>TT</th><th></th></tr></thead><tbody>' +
            rows +
            "</tbody></table></div>";
          $main.html(shellManager("Phòng ban", "dept", body));
          setUserPill($main, ctx.me);
          $("#form-dept").on("submit", function (e) {
            e.preventDefault();
            var $f = $(this);
            HRMS.Api.departmentCreate({
              code: $f.find('[name="code"]').val(),
              name: $f.find('[name="name"]').val(),
              description: $f.find('[name="description"]').val() || null,
              isActive: $f.find('[name="isActive"]').is(":checked"),
            }).then(function () {
              U.toast("Đã thêm phòng ban", "success");
              load();
            });
          });
          $(".js-d-del").on("click", function () {
            var did = $(this).data("id");
            HRMS.Api.departmentDelete(did).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã xóa", "success");
                load();
              }
            });
          });
          $(".js-d-edit").on("click", function () {
            var did = $(this).data("id");
            var d = r.data.find(function (x) {
              return x.id === did;
            });
            if (!d) return;
            var name = prompt("Tên phòng ban", d.name);
            if (name == null) return;
            HRMS.Api.departmentPatch(did, { name: name }).then(function () {
              U.toast("Đã cập nhật", "success");
              load();
            });
          });
        });
      }
      load();
    },

    /** CRUD chức vụ (cấp bậc, hoạt động). */
    positions: function ($main, ctx) {
      /** Render bảng chức vụ và gắn handler. */
      function load() {
        HRMS.Api.positionsList().then(function (r) {
          var rows = r.data
            .map(function (p) {
              return (
                "<tr><td>" +
                U.escapeHtml(p.code) +
                "</td><td>" +
                U.escapeHtml(p.name) +
                "</td><td>" +
                p.level +
                "</td><td>" +
                (p.isActive ? "Hoạt động" : "Ngưng") +
                '</td><td><button type="button" class="btn btn--small js-p-edit" data-id="' +
                p.id +
                '">Sửa</button> <button type="button" class="btn btn--small btn--danger js-p-del" data-id="' +
                p.id +
                '">Xóa</button></td></tr>'
              );
            })
            .join("");
          var body =
            '<div class="card"><form id="form-pos" class="form form--inline">' +
            '<input name="code" placeholder="Mã" required/> <input name="name" placeholder="Tên" required/> <input name="level" type="number" placeholder="Cấp" value="1"/>' +
            '<label><input type="checkbox" name="isActive" checked/> Hoạt động</label> <button type="submit" class="btn btn--primary">Thêm</button></form></div>' +
            '<div class="card table-wrap"><table class="table"><thead><tr><th>Mã</th><th>Tên</th><th>Cấp</th><th>TT</th><th></th></tr></thead><tbody>' +
            rows +
            "</tbody></table></div>";
          $main.html(shellManager("Chức vụ", "pos", body));
          setUserPill($main, ctx.me);
          $("#form-pos").on("submit", function (e) {
            e.preventDefault();
            var $f = $(this);
            HRMS.Api.positionCreate({
              code: $f.find('[name="code"]').val(),
              name: $f.find('[name="name"]').val(),
              level: Number($f.find('[name="level"]').val()) || 0,
              isActive: $f.find('[name="isActive"]').is(":checked"),
            }).then(function () {
              U.toast("Đã thêm chức vụ", "success");
              load();
            });
          });
          $(".js-p-del").on("click", function () {
            var pid = $(this).data("id");
            HRMS.Api.positionDelete(pid).then(function (res) {
              if (res.error) U.toast(res.error.message, "error");
              else {
                U.toast("Đã xóa", "success");
                load();
              }
            });
          });
          $(".js-p-edit").on("click", function () {
            var pid = $(this).data("id");
            var p = r.data.find(function (x) {
              return x.id === pid;
            });
            if (!p) return;
            var name = prompt("Tên chức vụ", p.name);
            if (name == null) return;
            HRMS.Api.positionPatch(pid, { name: name }).then(function () {
              U.toast("Đã cập nhật", "success");
              load();
            });
          });
        });
      }
      load();
    },

    /** Danh sách hợp đồng toàn công ty: thêm/sửa/upload/scan PDF/xóa. */
    contracts: function ($main, ctx) {
      var self = this;
      
      /** Vẽ lại bảng + form thêm + gắn sự kiện từng dòng. */
      function renderContracts() {
        HRMS.Api.contractsList({}).then(function (r) {
          // Tạo bảng hiển thị hợp đồng
          var rows = r.data
            .map(function (c) {
              var fileStatus = c.fileId ? '<span class="badge" style="background:#10b981;color:white;padding:2px 8px;border-radius:3px;font-size:11px">Đã up</span>' : '<span class="badge" style="background:#ef4444;color:white;padding:2px 8px;border-radius:3px;font-size:11px">Chưa up</span>';
              return (
                "<tr><td>" +
                U.escapeHtml(c.employeeName) +
                '</td><td>' +
                U.escapeHtml(c.title || "—") +
                "</td><td>" +
                U.escapeHtml(E.contractType[c.contractType] || c.contractType || "—") +
                "</td><td>" +
                U.escapeHtml(c.startDate || "—") +
                "</td><td>" +
                U.escapeHtml(c.endDate || "—") +
                "</td><td>" +
                U.formatMoney(c.baseSalary) +
                "</td><td>" +
                fileStatus +
                '</td><td style="white-space:nowrap">' +
                '<button type="button" class="btn btn--small js-ct-upload" data-eid="' +
                U.escapeHtml(c.employeeId) +
                '" data-cid="' +
                U.escapeHtml(c.id) +
                '" data-title="' +
                U.escapeHtml(c.title || "hop-dong") +
                '">' + (c.fileId ? 'Sửa file' : 'Upload') + '</button> ' +
                '<button type="button" class="btn btn--small js-contract-scan" data-eid="' +
                U.escapeHtml(c.employeeId) +
                '" data-fid="' +
                U.escapeHtml(c.id) +
                '">Tải scan</button> ' +
                '<button type="button" class="btn btn--small js-ct-edit" data-eid="' +
                U.escapeHtml(c.employeeId) +
                '" data-cid="' +
                U.escapeHtml(c.id) +
                '">Sửa</button> ' +
                '<button type="button" class="btn btn--small btn--danger js-ct-del" data-eid="' +
                U.escapeHtml(c.employeeId) +
                '" data-cid="' +
                U.escapeHtml(c.id) +
                '">Xóa</button>' +
                "</td></tr>"
              );
            })
            .join("");
          
          // Lấy danh sách nhân viên để select trong form thêm hợp đồng
          HRMS.Api.employeesList(null, null, null, 1, 200).then(function (er) {
            var empOpts = er.data
              .map(function (e) {
                return '<option value="' + U.escapeHtml(e.id) + '">' + U.escapeHtml(e.fullName) + ' (' + U.escapeHtml(e.employeeCode) + ')</option>';
              })
              .join("");
            
            // Lấy loại hợp đồng từ enums
            var contractTypeOpts = "";
            for (var ct in E.contractType) {
              contractTypeOpts += '<option value="' + U.escapeHtml(ct) + '">' + U.escapeHtml(E.contractType[ct]) + '</option>';
            }
            
            var body =
              '<div class="card"><h3>Thêm hợp đồng mới</h3>' +
              '<form id="form-ct-new" class="form form--grid">' +
              '<label>Nhân viên<select name="employeeId" required>' +
              '<option value="">-- Chọn nhân viên --</option>' +
              empOpts +
              '</select></label>' +
              '<label>Loại HĐ<select name="contractType" required>' +
              '<option value="">-- Chọn loại --</option>' +
              contractTypeOpts +
              '</select></label>' +
              '<label>Tiêu đề<input name="title" type="text" required/></label>' +
              '<label>Ngày bắt đầu<input name="startDate" type="date" required/></label>' +
              '<label>Ngày kết thúc<input name="endDate" type="date"/></label>' +
              '<label>Lương HĐ<input name="baseSalary" type="text" step="1000"/></label>' +
              '<label class="span-2">Ghi chú<input name="note" type="text"/></label>' +
              '<div class="span-2"><button type="submit" class="btn btn--primary">Thêm hợp đồng</button></div>' +
              '</form></div>' +
              '<div class="card table-wrap"><table class="table"><thead><tr><th>Nhân viên</th><th>Tiêu đề</th><th>Loại</th><th>Bắt đầu</th><th>Kết thúc</th><th>Lương HĐ</th><th>File</th><th>Hành động</th></tr></thead><tbody>' +
              (rows || '<tr><td colspan="8" class="muted">Chưa có hợp đồng</td></tr>') +
              "</tbody></table></div>";
            
            $main.html(shellManager("Hợp đồng toàn công ty", "ctr", body));
            setUserPill($main, ctx.me);
            
            // Xử lý form thêm hợp đồng mới
            $("#form-ct-new").on("submit", function (e) {
              e.preventDefault();
              var $f = $(this);
              var empId = $f.find('[name="employeeId"]').val();
              if (!empId) {
                U.toast("Vui lòng chọn nhân viên", "error");
                return;
              }
              
              HRMS.Api.fileCreate(empId, {
                category: "contract",
                contractType: $f.find('[name="contractType"]').val(),
                title: $f.find('[name="title"]').val(),
                startDate: $f.find('[name="startDate"]').val(),
                endDate: $f.find('[name="endDate"]').val() || null,
                baseSalary: $f.find('[name="baseSalary"]').val() || null,
                note: $f.find('[name="note"]').val() || null,
              }).then(function (res) {
                if (res.error) {
                  U.toast(res.error.message, "error");
                  return;
                }
                U.toast("Đã tạo hợp đồng mới", "success");
                $f[0].reset();
                renderContracts();
              });
            });
            
            // Xử lý upload file
            $main.find(".js-ct-upload").on("click", function () {
              var eid = $(this).data("eid");
              var cid = $(this).data("cid");
              var title = $(this).data("title");
              
              var input = document.createElement("input");
              input.type = "file";
              input.accept = "application/pdf,.pdf";
              
              input.onchange = function () {
                var file = this.files && this.files[0];
                if (!file) return;
                
                if (!/pdf|application/.test(file.type)) {
                  U.toast("Vui lòng chọn file PDF", "error");
                  return;
                }
                if (file.size > 10 * 1024 * 1024) {
                  U.toast("File tối đa 10MB", "error");
                  return;
                }
                
                var reader = new FileReader();
                reader.onload = function () {
                  // Tạo unique file ID
                  var fileId = "file-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
                  
                  // Lưu file data vào memory cache (persist qua session)
                  if (!window._contractFilesCache) {
                    window._contractFilesCache = {};
                  }
                  window._contractFilesCache[fileId] = {
                    id: fileId,
                    name: file.name,
                    base64: reader.result,
                    size: file.size,
                    uploadedAt: new Date().toISOString()
                  };
                  
                  // Cập nhật hợp đồng với fileId
                  HRMS.Api.filePatch(eid, cid, {
                    fileId: fileId,
                    fileDownloadUrl: "#"
                  }).then(function (res) {
                    if (res.error) {
                      U.toast(res.error.message, "error");
                      delete window._contractFilesCache[fileId];
                      return;
                    }
                    U.toast("Đã tải file hợp đồng (" + Math.round(file.size / 1024) + "KB)", "success");
                    renderContracts();
                  });
                };
                reader.onerror = function () {
                  U.toast("Lỗi khi đọc file", "error");
                };
                reader.readAsDataURL(file);
              };
              
              input.click();
            });
            
            // Xử lý download scan PDF
            $main.find(".js-contract-scan").on("click", function () {
              var eid = $(this).data("eid");
              var fid = $(this).data("fid");
              HRMS.Api.fileGet(eid, fid).then(function (f) {
                if (!f) {
                  U.toast("Không tìm thấy hồ sơ hợp đồng.", "error");
                  return;
                }
                
                // Nếu có file upload, download file upload
                if (f.fileId && window._contractFilesCache && window._contractFilesCache[f.fileId]) {
                  var fileData = window._contractFilesCache[f.fileId];
                  var link = document.createElement("a");
                  link.href = fileData.base64;
                  link.download = (f.title || "hop-dong") + "_" + new Date().toISOString().slice(0, 10) + ".pdf";
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  U.toast("Đã tải file hợp đồng (" + Math.round(fileData.size / 1024) + "KB)", "success");
                  return;
                }
                
                // Không có file upload, tạo PDF từ dữ liệu
                var safe = String(f.title || "hop-dong")
                  .replace(/[<>:"/\\|?*]+/g, "_")
                  .slice(0, 80);
                U.downloadPdfFromHtml("scan-" + safe + ".pdf", contractScanHtml(f)).then(function () {
                  U.toast("Đã tải PDF scan hợp đồng (tự động tạo từ dữ liệu)", "success");
                });
              });
            });
            
            // Xử lý sửa hợp đồng
            $main.find(".js-ct-edit").on("click", function () {
              var eid = $(this).data("eid");
              var cid = $(this).data("cid");
              
              HRMS.Api.fileGet(eid, cid).then(function (f) {
                if (!f) {
                  U.toast("Không tìm thấy hợp đồng", "error");
                  return;
                }
                
                // Lấy loại hợp đồng từ enums
                var contractTypeOpts = "";
                for (var ct in E.contractType) {
                  var sel = ct === f.contractType ? ' selected' : '';
                  contractTypeOpts += '<option value="' + U.escapeHtml(ct) + '"' + sel + '>' + U.escapeHtml(E.contractType[ct]) + '</option>';
                }
                
                // Tạo modal overlay
                var modalId = "modal-ct-edit-" + Date.now();
                var modalHtml = 
                  '<div id="' + modalId + '-overlay" style="position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.4);z-index:998;display:flex;align-items:center;justify-content:center">' +
                  '<div class="card" style="background:var(--bg);border:1px solid var(--border-strong);border-radius:var(--radius);padding:24px;box-shadow:var(--shadow-md);z-index:999;max-width:500px;width:90%">' +
                  '<h3 style="margin:0 0 16px;color:var(--text)">Sửa hợp đồng</h3>' +
                  '<form id="' + modalId + '" class="form form--grid" style="gap:12px">' +
                  '<label><span style="color:var(--text);display:block;margin-bottom:4px;font-weight:500">Loại HĐ</span><select name="contractType" required style="width:100%;padding:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);border-radius:6px">' +
                  contractTypeOpts +
                  '</select></label>' +
                  '<label><span style="color:var(--text);display:block;margin-bottom:4px;font-weight:500">Tiêu đề</span><input name="title" type="text" value="' + U.escapeHtml(f.title || "") + '" required style="width:100%;padding:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);border-radius:6px"/></label>' +
                  '<label><span style="color:var(--text);display:block;margin-bottom:4px;font-weight:500">Ngày bắt đầu</span><input name="startDate" type="date" value="' + U.escapeHtml(f.startDate || "") + '" required style="width:100%;padding:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);border-radius:6px"/></label>' +
                  '<label><span style="color:var(--text);display:block;margin-bottom:4px;font-weight:500">Ngày kết thúc</span><input name="endDate" type="date" value="' + U.escapeHtml(f.endDate || "") + '" style="width:100%;padding:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);border-radius:6px"/></label>' +
                  '<label><span style="color:var(--text);display:block;margin-bottom:4px;font-weight:500">Lương HĐ</span><input name="baseSalary" type="number" step="1000" value="' + U.escapeHtml(f.baseSalary || "") + '" style="width:100%;padding:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);border-radius:6px"/></label>' +
                  '<label><span style="color:var(--text);display:block;margin-bottom:4px;font-weight:500">Ghi chú</span><input name="note" type="text" value="' + U.escapeHtml(f.note || "") + '" style="width:100%;padding:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);border-radius:6px"/></label>' +
                  '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">' +
                  '<button type="submit" class="btn btn--primary">Lưu</button>' +
                  '<button type="button" class="btn btn--ghost js-edit-cancel">Hủy</button>' +
                  '</div>' +
                  '</form>' +
                  '</div>' +
                  '</div>';
                
                $("body").append(modalHtml);
                
                $("#" + modalId).on("submit", function (e) {
                  e.preventDefault();
                  var $form = $(this);
                  
                  HRMS.Api.filePatch(eid, cid, {
                    contractType: $form.find('[name="contractType"]').val(),
                    title: $form.find('[name="title"]').val(),
                    startDate: $form.find('[name="startDate"]').val(),
                    endDate: $form.find('[name="endDate"]').val() || null,
                    baseSalary: $form.find('[name="baseSalary"]').val() || null,
                    note: $form.find('[name="note"]').val() || null,
                  }).then(function (res) {
                    if (res.error) {
                      U.toast(res.error.message, "error");
                      return;
                    }
                    U.toast("Đã cập nhật hợp đồng", "success");
                    $("#" + modalId + "-overlay").remove();
                    renderContracts();
                  });
                });
                
                // Close modal khi click nút Hủy hoặc click overlay
                var closeModal = function () {
                  $("#" + modalId + "-overlay").remove();
                };
                
                $("body").on("click", "#" + modalId + "-overlay", function (e) {
                  if (e.target === this) closeModal();
                });
                
                $("body").on("click", ".js-edit-cancel", function () {
                  closeModal();
                });
              });
            });
            
            // Xử lý xóa hợp đồng
            $main.find(".js-ct-del").on("click", function () {
              var eid = $(this).data("eid");
              var cid = $(this).data("cid");
              
              if (!U.confirm("Bạn chắc chắn muốn xóa hợp đồng này?")) return;
              
              HRMS.Api.fileDelete(eid, cid).then(function (res) {
                if (res.error) {
                  U.toast(res.error.message, "error");
                  return;
                }
                U.toast("Đã xóa hợp đồng", "success");
                renderContracts();
              });
            });
          });
        });
      }
      
      renderContracts();
    },

    /** Bảng giám sát chấm công (manager): lọc PB, NV, khoảng ngày. */
    "attendance-overview": function ($main, ctx) {
      var dept = "";
      var emp = "";
      var from = new Date();
      from.setDate(from.getDate() - 14);
      var fromStr = from.toISOString().slice(0, 10);
      var toStr = new Date().toISOString().slice(0, 10);
      /** Nạp bảng overview theo filter dept/emp/from/to. */
      function load() {
        HRMS.Api.attendanceOverview({
          departmentId: dept || undefined,
          employeeId: emp || undefined,
          from: fromStr,
          to: toStr,
        }).then(function (list) {
          var sorted = list.slice().sort(function (a, b) {
            var da = a.workDate || "";
            var db = b.workDate || "";
            return db.localeCompare(da);
          });
          var rows = sorted
            .map(function (a) {
              return (
                "<tr><td>" +
                U.escapeHtml(a.workDate) +
                "</td><td>" +
                U.escapeHtml(a.employeeName) +
                "</td><td>" +
                U.escapeHtml(a.departmentName) +
                "</td><td>" +
                U.formatDateTime(a.checkInAt) +
                "</td><td>" +
                U.formatDateTime(a.checkOutAt) +
                "</td><td>" +
                U.escapeHtml(a.note || "—") +
                "</td></tr>"
              );
            })
            .join("");
          var body =
            '<div class="card filters"><select id="ov-dept"><option value="">Mọi phòng ban</option></select> ' +
            '<select id="ov-emp"><option value="">Mọi nhân viên</option></select> ' +
            '<label>Từ <input type="date" id="ov-from" value="' +
            fromStr +
            '"/></label> ' +
            '<label>Đến <input type="date" id="ov-to" value="' +
            toStr +
            '"/></label> ' +
            '<button type="button" class="btn js-ov-filter">Lọc</button></div>' +
            '<div class="card table-wrap"><table class="table"><thead><tr><th>Ngày</th><th>NV</th><th>Phòng ban</th><th>Vào</th><th>Ra</th><th>Ghi chú</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="6" class="muted">Không có dữ liệu</td></tr>') +
            "</tbody></table></div>";
          $main.html(shellManager("Giám sát chấm công", "atov", body));
          setUserPill($main, ctx.me);
          HRMS.Api.departmentsList().then(function (dr) {
            dr.data.forEach(function (d) {
              $("#ov-dept").append(
                '<option value="' +
                  d.id +
                  '"' +
                  (dept === d.id ? " selected" : "") +
                  ">" +
                  U.escapeHtml(d.name) +
                  "</option>"
              );
            });
          });
          HRMS.Api.employeesList(null, null, null, 1, 200).then(function (er) {
            er.data.forEach(function (e) {
              $("#ov-emp").append(
                '<option value="' +
                  e.id +
                  '"' +
                  (emp === e.id ? " selected" : "") +
                  ">" +
                  U.escapeHtml(e.fullName) +
                  "</option>"
              );
            });
          });
          $(".js-ov-filter").on("click", function () {
            dept = $("#ov-dept").val();
            emp = $("#ov-emp").val();
            fromStr = $("#ov-from").val();
            toStr = $("#ov-to").val();
            load();
          });
        });
      }
      load();
    },

    /** Bảng lương theo kỳ: thêm bản ghi, sửa CB, khóa, xuất PDF. */
    payroll: function ($main, ctx) {
      var period = "";
      function loadTable() {
        HRMS.Api.payrollEntries(period || null, null, 1, 100).then(function (res) {
          var rows = res.data
            .map(function (p) {
              return (
                "<tr data-id=\"" +
                p.id +
                "\"><td>" +
                U.escapeHtml(p.employeeName) +
                "</td><td>" +
                U.escapeHtml(p.periodCode) +
                "</td><td>" +
                U.formatMoney(p.baseSalary) +
                "</td><td>" +
                U.formatMoney(p.allowance) +
                "</td><td>" +
                U.formatMoney(p.bonus) +
                "</td><td>" +
                U.formatMoney(p.penalty) +
                "</td><td>" +
                U.formatMoney(p.deduction) +
                "</td><td><strong>" +
                U.formatMoney(p.netSalary) +
                "</strong></td><td>" +
                (p.isLocked ? "Đã khóa" : "Mở") +
                '</td><td><button type="button" class="btn btn--small js-pe-edit"' +
                (p.isLocked ? " disabled" : "") +
                '>Sửa</button> <button type="button" class="btn btn--small js-pe-lock"' +
                (p.isLocked ? " disabled" : "") +
                '>Khóa</button></td></tr>'
              );
            })
            .join("");
          var body =
            '<div  class="card"><label>Kỳ <select style="border-radius: var(--radius-sm); padding: 0.5rem 1rem;" id="pay-period">' +
            "</select></label> <button type=\"button\" class=\"btn js-pay-load\">Tìm Kiếm</button> <button type=\"button\" class=\"btn btn--ghost js-pay-export\">Xuất PDF</button></div>" +
            '<div class="card"><h3>Thêm bản ghi</h3><form id="form-pay-new" class="form form--inline">' +
            '<select id="new-emp"></select> <input id="new-period" placeholder="YYYY-MM" value="' +
            U.escapeHtml(period || "2026-03") +
            '"/> ' +
            '<input id="new-base" type="text" placeholder="Lương CB" value="10000000"/> ' +
            '<input id="new-all" type="text" placeholder="Phụ cấp"> ' +
            '<input id="new-bon" type="text" placeholder="Thưởng"> ' +
            '<input id="new-pen" type="text" placeholder="Phạt"> ' +
            '<input id="new-ded" type="text" placeholder="Khấu trừ"> ' +
            '<button type="submit" class="btn btn--primary">Thêm</button></form></div>' +
            '<div class="card table-wrap"><table class="table"><thead><tr><th>NV</th><th>Kỳ</th><th>CB</th><th>PC</th><th>Thưởng</th><th>Phạt</th><th>Khấu trừ</th><th>Thực lĩnh</th><th>TT</th><th></th></tr></thead><tbody>' +
            rows +
            "</tbody></table></div>";
          $main.html(shellManager("Lương theo kỳ", "pay", body));
          setUserPill($main, ctx.me);
          HRMS.Api.payrollPeriodCodes().then(function (codes) {
            var $sel = $("#pay-period");
            codes.forEach(function (c) {
              $sel.append(
                '<option value="' +
                  c +
                  '"' +
                  (period === c ? " selected" : "") +
                  ">" +
                  U.escapeHtml(c) +
                  "</option>"
              );
            });
            if (!period && codes[0]) {
              period = codes[0];
              $sel.val(period);
            }
          });
          HRMS.Api.employeesList(null, null, "active", 1, 200).then(function (er) {
            er.data.forEach(function (e) {
              $("#new-emp").append(
                '<option value="' +
                  e.id +
                  '">' +
                  U.escapeHtml(e.fullName) +
                  "</option>"
              );
            });
          });
          $(".js-pay-load").on("click", function () {
            period = $("#pay-period").val();
            loadTable();
          });
          $(".js-pay-export").on("click", function () {
            var p = period || $("#pay-period").val() || "";
            HRMS.Api.payrollEntries(p || null, null, 1, 2000).then(function (res) {
              if (!res.data.length) {
                U.toast("Không có dữ liệu để xuất cho kỳ đã chọn.", "error");
                return;
              }
              var label = p || "Tất cả";
              var fname = "bang-luong-" + String(p || "tat-ca").replace(/[^\w.-]+/g, "_") + ".pdf";
              U.downloadPdfFromHtml(fname, payrollExportHtml(label, res.data)).then(function () {
                U.toast("Đã tải PDF bảng lương (" + res.data.length + " dòng).", "success");
              });
            });
          });
          $("#form-pay-new").on("submit", function (e) {
            e.preventDefault();
            HRMS.Api.payrollCreate({
              employeeId: $("#new-emp").val(),
              periodCode: $("#new-period").val(),
              baseSalary: $("#new-base").val(),
              allowance: $("#new-all").val(),
              bonus: $("#new-bon").val(),
              penalty: $("#new-pen").val(),
              deduction: $("#new-ded").val(),
            }).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã thêm", "success");
                loadTable();
              }
            });
          });
          $(".js-pe-edit").on("click", function () {
            var $tr = $(this).closest("tr");
            var pid = $tr.data("id");
            var b = prompt("Lương cơ bản mới");
            if (b == null) return;
            HRMS.Api.payrollPatch(pid, { baseSalary: b }).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã cập nhật", "success");
                loadTable();
              }
            });
          });
          $(".js-pe-lock").on("click", function () {
            var pid = $(this).closest("tr").data("id");
            HRMS.Api.payrollLock(pid).then(function (r) {
              if (r.error) U.toast(r.error.message, "error");
              else {
                U.toast("Đã khóa bản ghi", "success");
                loadTable();
              }
            });
          });
        });
      }
      HRMS.Api.payrollPeriodCodes().then(function (codes) {
        period = codes[0] || "";
        loadTable();
      });
    },

    /** Dashboard báo cáo: biểu đồ headcount + danh sách HĐ sắp hết hạn. */
    reports: function ($main, ctx) {
      HRMS.Api.reportsHeadcount().then(function (hc) {
        HRMS.Api.reportsContractExpiring(60).then(function (ex) {
          var chartH =
            hc.length > 0 ? Math.min(560, Math.max(220, hc.length * 44 + 80)) : 0;
          var chartBlock =
            hc.length > 0
              ? '<div class="chart-wrap" style="height:' +
                chartH +
                'px"><canvas id="chart-headcount" aria-label="Biểu đồ headcount theo phòng ban"></canvas></div>'
              : '<p class="muted" style="padding:2rem 1rem;text-align:center;margin:0">Chưa có dữ liệu headcount.</p>';
          var erows = ex
            .map(function (c) {
              return (
                "<tr><td>" +
                U.escapeHtml(c.employeeName) +
                "</td><td>" +
                U.escapeHtml(c.title || "") +
                "</td><td>" +
                U.escapeHtml(c.endDate || "") +
                "</td></tr>"
              );
            })
            .join("");
          var body =
            '<div class="reports-grid">' +
            '<div class="card chart-card"><h3>Headcount theo phòng ban</h3><p class="muted" style="margin:0 0 0.5rem;font-size:0.85rem">Nhân viên đang làm việc</p>' +
            chartBlock +
            "</div>" +
            '<div class="card"><h3>Hợp đồng sắp hết hạn</h3><p class="muted" style="margin:0 0 1rem;font-size:0.85rem">Trong vòng 60 ngày tới</p>' +
            '<div class="table-wrap"><table class="table"><thead><tr><th>Nhân viên</th><th>Hợp đồng</th><th>Hết hạn</th></tr></thead><tbody>' +
            (erows || '<tr><td colspan="3" class="muted">Không có</td></tr>') +
            "</tbody></table></div></div></div>";
          $main.html(
            shellManager("Báo cáo", "rep", body, "Tổng quan nhân sự và rủi ro hợp đồng")
          );
          setUserPill($main, ctx.me);

          if (typeof Chart !== "undefined" && hc.length > 0) {
            var el = document.getElementById("chart-headcount");
            if (el) {
              var labels = hc.map(function (x) {
                return x.departmentName || "—";
              });
              var data = hc.map(function (x) {
                return Math.round(Number(x.count) || 0);
              });
              var maxCount = data.reduce(function (m, v) {
                return Math.max(m, v);
              }, 0);
              var chart = new Chart(el.getContext("2d"), {
                type: "bar",
                data: {
                  labels: labels,
                  datasets: [
                    {
                      label: "Số người",
                      data: data,
                      backgroundColor: "rgba(99, 102, 241, 0.5)",
                      borderColor: "rgba(129, 140, 248, 0.95)",
                      borderWidth: 1,
                      borderRadius: 6,
                    },
                  ],
                },
                options: {
                  indexAxis: "y",
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    x: {
                      type: "linear",
                      beginAtZero: true,
                      suggestedMax: Math.max(maxCount, 1),
                      grace: "8%",
                      grid: { color: "rgba(148, 163, 184, 0.1)" },
                      ticks: {
                        color: "#94a3b8",
                        stepSize: 1,
                        callback: function (value) {
                          var n = Number(value);
                          return Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : "";
                        },
                      },
                    },
                    y: {
                      grid: { display: false },
                      ticks: { color: "#cbd5e1", font: { size: 11 } },
                    },
                  },
                },
              });
              HRMS.ui._charts.push(chart);
            }
          }
        });
      });
    },

    /** Trang “Tệp & giấy tờ” tập trung: lọc theo NV/PB/loại, CRUD file, tải xuống. */
    "employee-documents": function ($main, ctx) {
      /** Tải file giấy tờ thường (không xử lý như HĐ scan). */
      function dmDownloadEmployeeFile(f) {
        if (!f) {
          U.toast("Không tìm thấy tệp.", "error");
          return;
        }
        if (f.fileId && window._contractFilesCache && window._contractFilesCache[f.fileId]) {
          var cached = window._contractFilesCache[f.fileId];
          var link = document.createElement("a");
          link.href = cached.base64;
          link.download = String(cached.name || f.title || "tai-lieu")
            .replace(/[<>:"/\\|?*]+/g, "_")
            .slice(0, 180);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          U.toast("Đã tải xuống.", "success");
          return;
        }
        var url = f.fileDownloadUrl;
        if (!url || url === "#") {
          U.toast("Tệp không có dữ liệu để tải.", "error");
          return;
        }
        if (/^data:/i.test(String(url))) {
          var mimeMatch = String(url).match(/^data:([^;]+);/);
          var mime = mimeMatch ? mimeMatch[1] : "";
          var ext = ".bin";
          if (mime.indexOf("pdf") !== -1) ext = ".pdf";
          else if (mime.indexOf("word") !== -1 || mime.indexOf("document") !== -1) ext = ".docx";
          else if (mime.indexOf("sheet") !== -1 || mime.indexOf("excel") !== -1) ext = ".xlsx";
          else if (mime.indexOf("plain") !== -1) ext = ".txt";
          else if (mime.indexOf("image/png") !== -1) ext = ".png";
          else if (mime.indexOf("image/jpeg") !== -1) ext = ".jpg";
          else if (mime.indexOf("zip") !== -1) ext = ".zip";
          var safeName = String(f.title || "tai-lieu")
            .replace(/[<>:"/\\|?*]+/g, "_")
            .slice(0, 120);
          var a = document.createElement("a");
          a.href = url;
          a.download = safeName + ext;
          a.rel = "noopener";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          U.toast("Đã tải xuống.", "success");
          return;
        }
        if (/^https?:\/\//i.test(String(url))) {
          window.open(url, "_blank", "noopener");
          return;
        }
        U.toast("Tệp không có dữ liệu hợp lệ để tải.", "error");
      }

      /** Tải / xuất PDF hợp đồng (logic tương tự chi tiết NV). */
      function dmDownloadContractFile(f) {
        if (!f) {
          U.toast("Không tìm thấy hồ sơ hợp đồng.", "error");
          return;
        }
        if (f.fileId && window._contractFilesCache && window._contractFilesCache[f.fileId]) {
          var cached = window._contractFilesCache[f.fileId];
          var link2 = document.createElement("a");
          link2.href = cached.base64;
          link2.download =
            (f.title || "hop-dong") + "_" + new Date().toISOString().slice(0, 10) + ".pdf";
          document.body.appendChild(link2);
          link2.click();
          document.body.removeChild(link2);
          U.toast("Đã tải file hợp đồng.", "success");
          return;
        }
        var url = f.fileDownloadUrl;
        if (url && url !== "#" && /^data:/i.test(String(url))) {
          var mimeMatch2 = String(url).match(/^data:([^;]+);/);
          var mime2 = mimeMatch2 ? mimeMatch2[1] : "";
          var ext2 = ".pdf";
          if (mime2.indexOf("pdf") !== -1) ext2 = ".pdf";
          else if (mime2.indexOf("word") !== -1 || mime2.indexOf("document") !== -1) ext2 = ".docx";
          else if (mime2.indexOf("sheet") !== -1 || mime2.indexOf("excel") !== -1) ext2 = ".xlsx";
          else if (mime2.indexOf("image/png") !== -1) ext2 = ".png";
          else if (mime2.indexOf("image/jpeg") !== -1) ext2 = ".jpg";
          else if (mime2.indexOf("zip") !== -1) ext2 = ".zip";
          var safeName2 = String(f.title || "tep-hop-dong")
            .replace(/[<>:"/\\|?*]+/g, "_")
            .slice(0, 120);
          var a2 = document.createElement("a");
          a2.href = url;
          a2.download = safeName2 + ext2;
          a2.rel = "noopener";
          document.body.appendChild(a2);
          a2.click();
          document.body.removeChild(a2);
          U.toast("Đã tải xuống.", "success");
          return;
        }
        if (url && url !== "#" && /^https?:\/\//i.test(String(url))) {
          window.open(url, "_blank", "noopener");
          return;
        }
        var safe = String(f.title || "hop-dong")
          .replace(/[<>:"/\\|?*]+/g, "_")
          .slice(0, 80);
        U.downloadPdfFromHtml("scan-" + safe + ".pdf", contractScanHtml(f)).then(function () {
          U.toast("Đã tải PDF (tạo từ dữ liệu hợp đồng).", "success");
        });
      }

      /** Chuỗi `<option>` loại file (fileCategory). */
      function dmCategoryOptions(selected) {
        return Object.keys(E.fileCategory)
          .map(function (k) {
            return (
              '<option value="' +
              k +
              '"' +
              (selected === k ? " selected" : "") +
              ">" +
              U.escapeHtml(E.fileCategory[k]) +
              "</option>"
            );
          })
          .join("");
      }

      /** Chuỗi `<option>` loại hợp đồng (contractType). */
      function dmContractTypeOptions(selected) {
        return Object.keys(E.contractType)
          .map(function (k) {
            return (
              '<option value="' +
              k +
              '"' +
              (selected === k ? " selected" : "") +
              ">" +
              U.escapeHtml(E.contractType[k]) +
              "</option>"
            );
          })
          .join("");
      }

      /** HTML khối lọc + form thêm + form sửa ẩn + vùng bảng. */
      function buildBody(filtersHtml, tableWrap) {
        return (
          '<div class="card">' +
          '<h3>Lọc</h3>' +
          '<form id="dm-filter" class="form form--inline" style="flex-wrap:wrap;gap:0.75rem;align-items:flex-end">' +
          '<label>Tìm NV<input id="dm-q" type="search" placeholder="Tên / mã / email" style="min-width:200px"/></label>' +
          '<label>Phòng ban<select id="dm-dept" style="min-width:180px"><option value="">Tất cả</option></select></label>' +
          '<label>Loại tệp<select id="dm-cat" style="min-width:160px"><option value="">Tất cả</option>' +
          Object.keys(E.fileCategory)
            .map(function (k) {
              return '<option value="' + k + '">' + U.escapeHtml(E.fileCategory[k]) + "</option>";
            })
            .join("") +
          "</select></label>" +
          '<button type="submit" class="btn btn--primary">Áp dụng</button>' +
          "</form></div>" +
          '<div class="card"><h3>Thêm tệp / giấy tờ cho nhân viên</h3>' +
          '<form id="dm-add" class="form form--grid">' +
          '<label>Nhân viên<select name="employeeId" id="dm-add-emp" required></select></label>' +
          '<label>Loại<select name="category" id="dm-add-cat">' +
          dmCategoryOptions("") +
          "</select></label>" +
          '<label>Tiêu đề<input name="title" placeholder="Tiêu đề"/></label>' +
          '<label class="span-2">Ghi chú<input name="note" placeholder="Ghi chú"/></label>' +
          '<label class="span-2">Tệp đính kèm (không bắt buộc với HĐ chỉ nhập liệu)<input type="file" name="document" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.zip"/></label>' +
          '<div id="dm-add-contract" class="span-2" style="display:none;border-top:1px solid var(--border, #e2e8f0);padding-top:1rem;margin-top:0.5rem">' +
          '<div class="form form--grid" style="margin:0">' +
          '<label>Loại HĐ<select name="contractType">' +
          dmContractTypeOptions("official") +
          "</select></label>" +
          '<label>Ngày bắt đầu<input type="date" name="startDate"/></label>' +
          '<label>Ngày kết thúc<input type="date" name="endDate"/></label>' +
          '<label>Lương HĐ<input name="baseSalary" placeholder="VD: 15000000"/></label>' +
          "</div></div>" +
          '<div class="span-2"><button type="submit" class="btn btn--primary">Thêm</button></div>' +
          "</form></div>" +
          '<div class="card" id="dm-edit-card" style="display:none">' +
          '<h3>Sửa tệp</h3>' +
          '<form id="dm-edit" class="form form--grid">' +
          '<input type="hidden" name="employeeId" id="dm-e-emp"/>' +
          '<input type="hidden" name="fileId" id="dm-e-fid"/>' +
          '<label>Loại<select name="category" id="dm-e-cat">' +
          dmCategoryOptions("") +
          "</select></label>" +
          '<label>Tiêu đề<input name="title" id="dm-e-title"/></label>' +
          '<label class="span-2">Ghi chú<input name="note" id="dm-e-note"/></label>' +
          '<div id="dm-edit-contract" class="span-2" style="display:none">' +
          '<div class="form form--grid" style="margin:0">' +
          '<label>Loại HĐ<select name="contractType" id="dm-e-ct">' +
          dmContractTypeOptions("") +
          "</select></label>" +
          '<label>Ngày bắt đầu<input type="date" name="startDate" id="dm-e-sd"/></label>' +
          '<label>Ngày kết thúc<input type="date" name="endDate" id="dm-e-ed"/></label>' +
          '<label>Lương HĐ<input name="baseSalary" id="dm-e-bs"/></label>' +
          "</div></div>" +
          '<label class="span-2">Thay thế tệp (tùy chọn)<input type="file" name="replace" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.zip"/></label>' +
          '<div class="span-2">' +
          '<button type="submit" class="btn btn--primary">Lưu</button> ' +
          '<button type="button" class="btn btn--ghost" id="dm-e-cancel">Hủy</button>' +
          "</div></form></div>" +
          tableWrap
        );
      }

      /** Gộp filesList theo từng NV, lọc loại, sort và render `#dm-tbody`. */
      function loadTable() {
        var q = ($("#dm-q").val() || "").trim() || null;
        var dept = $("#dm-dept").val() || null;
        var catFilter = $("#dm-cat").val() || "";
        HRMS.Api.employeesList(q, dept, null, 1, 500).then(function (er) {
          Promise.all(
            er.data.map(function (e) {
              return HRMS.Api.filesList(e.id).then(function (files) {
                return files.map(function (f) {
                  return { f: f, emp: e };
                });
              });
            })
          ).then(function (groups) {
            var rows = [].concat.apply([], groups);
            if (catFilter) {
              rows = rows.filter(function (r) {
                return r.f.category === catFilter;
              });
            }
            rows.sort(function (a, b) {
              var ta = String(a.f.updatedAt || a.f.createdAt || "");
              var tb = String(b.f.updatedAt || b.f.createdAt || "");
              return tb.localeCompare(ta);
            });
            var tbody = rows
              .map(function (r) {
                var f = r.f;
                var e = r.emp;
                var catLabel = U.escapeHtml(E.fileCategory[f.category] || f.category || "—");
                var detail =
                  f.category === "contract"
                    ? U.escapeHtml(E.contractType[f.contractType] || "") +
                      " · " +
                      U.escapeHtml(f.startDate || "") +
                      " → " +
                      U.escapeHtml(f.endDate || "—")
                    : U.escapeHtml(f.note || "—");
                return (
                  "<tr data-eid=\"" +
                  U.escapeHtml(e.id) +
                  "\" data-fid=\"" +
                  U.escapeHtml(f.id) +
                  "\"><td>" +
                  U.escapeHtml(e.employeeCode || "") +
                  "</td><td>" +
                  U.escapeHtml(e.fullName || "") +
                  "</td><td>" +
                  catLabel +
                  "</td><td>" +
                  U.escapeHtml(f.title || "—") +
                  "</td><td>" +
                  detail +
                  "</td><td>" +
                  U.escapeHtml((f.updatedAt || f.createdAt || "").slice(0, 10)) +
                  '</td><td><button type="button" class="btn btn--small js-dm-dl">Tải xuống</button> ' +
                  '<button type="button" class="btn btn--small js-dm-ed">Sửa</button> ' +
                  '<button type="button" class="btn btn--small btn--danger js-dm-del">Xóa</button></td></tr>'
                );
              })
              .join("");
            $("#dm-tbody").html(
              tbody ||
                '<tr><td colspan="7" class="muted">Không có bản ghi.</td></tr>'
            );
          });
        });
      }

      var tableWrap =
        '<div class="card table-wrap"><h3>Danh sách tệp & giấy tờ</h3>' +
        '<table class="table"><thead><tr><th>Mã NV</th><th>Họ tên</th><th>Loại</th><th>Tiêu đề</th><th>Chi tiết</th><th>Cập nhật</th><th></th></tr></thead><tbody id="dm-tbody">' +
        '<tr><td colspan="7" class="muted">Đang tải…</td></tr>' +
        "</tbody></table></div>";

      $main.html(
        shellManager(
          "Tệp & giấy tờ nhân viên",
          "docs",
          buildBody("", tableWrap),
          "Quản lý tập trung — CRUD và tải xuống"
        )
      );
      setUserPill($main, ctx.me);

      HRMS.Api.departmentsList().then(function (dr) {
        var $sd = $("#dm-dept");
        dr.data.forEach(function (d) {
          $sd.append(
            '<option value="' +
              d.id +
              '">' +
              U.escapeHtml(d.name) +
              "</option>"
          );
        });
      });

      HRMS.Api.employeesList(null, null, null, 1, 500).then(function (er) {
        var $ae = $("#dm-add-emp");
        er.data.forEach(function (e) {
          $ae.append(
            '<option value="' +
              e.id +
              '">' +
              U.escapeHtml(e.employeeCode + " — " + e.fullName) +
              "</option>"
          );
        });
      });

      /** Hiện/ẩn block nhập chi tiết HĐ khi chọn category contract. */
      function toggleAddContract() {
        if ($("#dm-add-cat").val() === "contract") $("#dm-add-contract").show();
        else $("#dm-add-contract").hide();
      }
      $("#dm-add-cat").on("change", toggleAddContract);
      toggleAddContract();

      $("#dm-filter").on("submit", function (e) {
        e.preventDefault();
        loadTable();
      });

      $("#dm-add").on("submit", function (e) {
        e.preventDefault();
        var $form = $(this);
        var empId = $form.find('[name="employeeId"]').val();
        var category = $form.find('[name="category"]').val();
        var fileInput = $form.find('[name="document"]')[0];
        var file = fileInput && fileInput.files && fileInput.files[0];

        /** Gọi API tạo file sau khi đã có body (có thể kèm data URL). */
        function doCreate(body) {
          HRMS.Api.fileCreate(empId, body).then(function (res) {
            if (res.error) U.toast(res.error.message, "error");
            else {
              U.toast("Đã thêm tệp", "success");
              $form[0].reset();
              toggleAddContract();
              loadTable();
            }
          });
        }

        if (category === "contract") {
          var cbody = {
            category: "contract",
            contractType: $form.find('[name="contractType"]').val(),
            title: $form.find('[name="title"]').val() || "Hợp đồng",
            startDate: $form.find('[name="startDate"]').val(),
            endDate: $form.find('[name="endDate"]').val() || null,
            baseSalary: $form.find('[name="baseSalary"]').val() || null,
            note: $form.find('[name="note"]').val() || null,
          };
          if (file) {
            U.fileToDocumentDataUrl(file, function (fd) {
              cbody.fileDownloadUrl = fd.dataUrl;
              cbody.title = $form.find('[name="title"]').val() || fd.name;
              doCreate(cbody);
            });
          } else {
            doCreate(cbody);
          }
          return;
        }

        if (!file) {
          U.toast("Chọn tệp hoặc chọn loại Hợp đồng để nhập không cần file.", "error");
          return;
        }
        U.fileToDocumentDataUrl(file, function (fd) {
          doCreate({
            category: category,
            title: $form.find('[name="title"]').val() || fd.name,
            note: $form.find('[name="note"]').val() || null,
            fileDownloadUrl: fd.dataUrl,
          });
        });
      });

      $main.on("click", ".js-dm-dl", function () {
        var $tr = $(this).closest("tr");
        var eid = $tr.data("eid");
        var fid = $tr.data("fid");
        HRMS.Api.fileGet(eid, fid).then(function (f) {
          if (!f) {
            U.toast("Không tìm thấy tệp.", "error");
            return;
          }
          if (f.category === "contract") dmDownloadContractFile(f);
          else dmDownloadEmployeeFile(f);
        });
      });

      $main.on("click", ".js-dm-ed", function () {
        var $tr = $(this).closest("tr");
        var eid = $tr.data("eid");
        var fid = $tr.data("fid");
        HRMS.Api.fileGet(eid, fid).then(function (f) {
          if (!f) {
            U.toast("Không tìm thấy tệp.", "error");
            return;
          }
          $("#dm-e-emp").val(eid);
          $("#dm-e-fid").val(fid);
          $("#dm-e-cat").html(dmCategoryOptions(f.category));
          $("#dm-e-title").val(f.title || "");
          $("#dm-e-note").val(f.note || "");
          if (f.category === "contract") {
            $("#dm-edit-contract").show();
            $("#dm-e-ct").html(dmContractTypeOptions(f.contractType || "official"));
            $("#dm-e-sd").val(f.startDate || "");
            $("#dm-e-ed").val(f.endDate || "");
            $("#dm-e-bs").val(f.baseSalary || "");
          } else {
            $("#dm-edit-contract").hide();
          }
          $("#dm-edit-card").show();
          document.getElementById("dm-edit-card").scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      });

      $("#dm-e-cat").on("change", function () {
        if ($(this).val() === "contract") $("#dm-edit-contract").show();
        else $("#dm-edit-contract").hide();
      });

      $("#dm-e-cancel").on("click", function () {
        $("#dm-edit-card").hide();
      });

      $("#dm-edit").on("submit", function (e) {
        e.preventDefault();
        var $form = $(this);
        var eid = $("#dm-e-emp").val();
        var fid = $("#dm-e-fid").val();
        var cat = $form.find('[name="category"]').val();
        var patch = {
          category: cat,
          title: $form.find('[name="title"]').val() || null,
          note: $form.find('[name="note"]').val() || null,
        };
        if (cat === "contract") {
          patch.contractType = $form.find('[name="contractType"]').val();
          patch.startDate = $form.find('[name="startDate"]').val() || null;
          patch.endDate = $form.find('[name="endDate"]').val() || null;
          patch.baseSalary = $form.find('[name="baseSalary"]').val() || null;
        }
        var rep = $form.find('[name="replace"]')[0];
        var newFile = rep && rep.files && rep.files[0];
        /** Gửi patch metadata (và URL file mới nếu re-upload). */
        function applyPatch() {
          HRMS.Api.filePatch(eid, fid, patch).then(function (res) {
            if (res.error) U.toast(res.error.message, "error");
            else {
              U.toast("Đã cập nhật", "success");
              $("#dm-edit-card").hide();
              loadTable();
            }
          });
        }
        if (newFile) {
          U.fileToDocumentDataUrl(newFile, function (fd) {
            patch.fileDownloadUrl = fd.dataUrl;
            if (!patch.title) patch.title = fd.name;
            applyPatch();
          });
        } else {
          applyPatch();
        }
      });

      $main.on("click", ".js-dm-del", function () {
        var $tr = $(this).closest("tr");
        var eid = $tr.data("eid");
        var fid = $tr.data("fid");
        if (!U.confirm("Xóa tệp này?")) return;
        HRMS.Api.fileDelete(eid, fid).then(function (r) {
          if (r.error) U.toast(r.error.message, "error");
          else {
            U.toast("Đã xóa", "success");
            loadTable();
          }
        });
      });

      loadTable();
    },
  };

})(window);

/**
 * Mở rộng router: thêm route `#/documents/employees` → `employee-documents` (chỉ manager).
 */
(function (w) {
  var R = w.HRMS.Router;
  if (!R || !R.match) return;
  var _match = R.match;
  R.match = function (hash) {
    var h = (hash || "").replace(/^#/, "").replace(/^\//, "").trim();
    if (h === "documents/employees") return { name: "employee-documents", params: {} };
    return _match.call(R, hash);
  };
  var _isMgr = R.isManagerOnly;
  R.isManagerOnly = function (routeName) {
    if (routeName === "employee-documents") return true;
    return _isMgr.call(R, routeName);
  };
})(window);
