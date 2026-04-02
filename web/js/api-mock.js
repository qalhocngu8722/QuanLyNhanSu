/**
 * API giả lập: Promise có độ trễ, đọc/ghi HRMS.Store + HRMS.Session (đăng nhập  JWT trong sessionStorage).
 * Mọi phương thức trả về Promise để UI dùng `.then` giống gọi mạng thật.
 */
(function (w) {
  w.HRMS = w.HRMS || {};

  /** Trì hoãn resolve để mô phỏng độ trễ mạng (ms mặc định 120). */
  function delay(ms, val) {
    ms = ms == null ? 120 : ms;
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve(val);
      }, ms);
    });
  }

  /** Phiên đăng nhập demo: token + userId trong sessionStorage. */
  HRMS.Session = {
    KEY: "hrms_demo_session",

    /** Đọc phiên đăng nhập hoặc null nếu lỗi parse / rỗng. */
    get: function () {
      try {
        var s = sessionStorage.getItem(this.KEY);
        return s ? JSON.parse(s) : null;
      } catch (e) {
        return null;
      }
    },

    /** Lưu object session (ghi đè). */
    set: function (obj) {
      sessionStorage.setItem(this.KEY, JSON.stringify(obj));
    },

    /** Xóa phiên (đăng xuất). */
    clear: function () {
      sessionStorage.removeItem(this.KEY);
    },
  };

  HRMS.Api = {
    /** Kiểm tra “mạng” ( luôn allowed). */
    networkStatus: function () {
      return delay(80, { allowed: true, message: "Kết nối mạng nội bộ " });
    },

    /** Đăng nhập: khớp user trong Store, lưu Session, trả accessToken. */
    login: function (email, password) {
      var u = HRMS.Store.data.users.find(function (x) {
        return x.email.toLowerCase() === String(email).toLowerCase().trim();
      });
      if (!u || u.password !== password) {
        return delay(200, { error: { message: "Email hoặc mật khẩu không đúng." } });
      }
      if (!u.isActive) {
        return delay(200, { error: { message: "Tài khoản đã bị khóa." } });
      }
      var token = "mock-jwt-" + u.id;
      HRMS.Session.set({ token: token, userId: u.id });
      return delay(200, { accessToken: token });
    },

    /** Xóa Session. */
    logout: function () {
      HRMS.Session.clear();
      return delay(50, { ok: true });
    },

    /** User hiện tại + tóm tắt nhân viên liên kết (nếu có); lỗi nếu chưa đăng nhập. */
    me: function () {
      var s = HRMS.Session.get();
      if (!s || !s.userId) {
        return delay(50, { error: { code: "UNAUTHORIZED", message: "Chưa đăng nhập" } });
      }
      var u = HRMS.Store.data.users.find(function (x) {
        return x.id === s.userId;
      });
      if (!u) {
        return delay(50, { error: { message: "Phiên không hợp lệ" } });
      }
      var emp = u.employeeId ? HRMS.Store.getEmployee(u.employeeId) : null;
      var summary = emp
        ? {
            id: emp.id,
            fullName: emp.fullName,
            employeeCode: emp.employeeCode,
            departmentName: emp.departmentName,
            jobPositionName: emp.jobPositionName,
          }
        : null;
      return delay(80, {
        id: u.id,
        email: u.email,
        role: u.role,
        employeeId: u.employeeId || null,
        employee: summary,
      });
    },

    /** Danh sách NV (lọc + phân trang) — ủy quyền Store.listEmployees. */
    employeesList: function (q, departmentId, status, page, pageSize) {
      return delay(100, HRMS.Store.listEmployees(q, departmentId, status, page, pageSize));
    },

    /** Chi tiết một NV: { data } hoặc { error }. */
    employeeGet: function (id) {
      var e = HRMS.Store.getEmployee(id);
      return delay(
        80,
        e ? { data: e } : { error: { message: "Không tìm thấy nhân viên" } }
      );
    },

    /** Bản ghi nhân viên thuần (không bọc data) — dùng trang hồ sơ. */
    employeeMe: function (employeeId) {
      var e = HRMS.Store.getEmployee(employeeId);
      return delay(80, e || null);
    },

    /** Tạo NV mới. */
    employeeCreate: function (body) {
      try {
        var e = HRMS.Store.createEmployee(body);
        return delay(100, { data: e });
      } catch (err) {
        return delay(100, { error: { message: err.message || "Lỗi" } });
      }
    },

    /** Cập nhật NV. */
    employeePatch: function (id, body) {
      var e = HRMS.Store.patchEmployee(id, body);
      return delay(80, e ? { data: e } : { error: { message: "Không tìm thấy" } });
    },

    /** Xóa NV. */
    employeeDelete: function (id) {
      var ok = HRMS.Store.deleteEmployee(id);
      return delay(
        100,
        ok ? { ok: true } : { error: { message: "Không tìm thấy" } }
      );
    },

    /** Danh sách phòng ban. */
    departmentsList: function () {
      return delay(60, { data: HRMS.Store.listDepartments() });
    },

    /** Thêm phòng ban. */
    departmentCreate: function (body) {
      var d = HRMS.Store.createDepartment(body);
      return delay(80, { data: d });
    },

    /** Sửa phòng ban. */
    departmentPatch: function (id, body) {
      var d = HRMS.Store.patchDepartment(id, body);
      return delay(60, d ? { data: d } : { error: { message: "Không tìm thấy" } });
    },

    /** Xóa phòng ban (lỗi nếu còn NV). */
    departmentDelete: function (id) {
      var r = HRMS.Store.deleteDepartment(id);
      return delay(
        80,
        r.error ? { error: { message: r.error } } : { ok: true }
      );
    },

    /** Danh sách chức vụ. */
    positionsList: function () {
      return delay(60, { data: HRMS.Store.listJobPositions() });
    },

    /** Thêm chức vụ. */
    positionCreate: function (body) {
      var p = HRMS.Store.createJobPosition(body);
      return delay(80, { data: p });
    },

    /** Sửa chức vụ. */
    positionPatch: function (id, body) {
      var p = HRMS.Store.patchJobPosition(id, body);
      return delay(60, p ? { data: p } : { error: { message: "Không tìm thấy" } });
    },

    /** Xóa chức vụ (lỗi nếu còn NV). */
    positionDelete: function (id) {
      var r = HRMS.Store.deleteJobPosition(id);
      return delay(
        80,
        r.error ? { error: { message: r.error } } : { ok: true }
      );
    },

    /** Bằng cấp / kỹ năng của NV. */
    qualificationsList: function (employeeId, kind) {
      return delay(60, HRMS.Store.listQualifications(employeeId, kind));
    },

    /** Thêm qualification. */
    qualificationCreate: function (employeeId, body) {
      var q = HRMS.Store.createQualification(employeeId, body);
      return delay(80, { data: q });
    },

    /** Sửa qualification. */
    qualificationPatch: function (employeeId, qid, body) {
      var q = HRMS.Store.patchQualification(employeeId, qid, body);
      return delay(60, q ? { data: q } : { error: { message: "Không tìm thấy" } });
    },

    /** Xóa qualification. */
    qualificationDelete: function (employeeId, qid) {
      var ok = HRMS.Store.deleteQualification(employeeId, qid);
      return delay(60, ok ? { ok: true } : { error: { message: "Không tìm thấy" } });
    },

    /** File đính kèm NV (CV, HĐ, …). */
    filesList: function (employeeId, category) {
      return delay(60, HRMS.Store.listEmployeeFiles(employeeId, category));
    },

    /** Một file theo id. */
    fileGet: function (employeeId, fid) {
      var list = HRMS.Store.listEmployeeFiles(employeeId);
      var f = list.find(function (x) {
        return x.id === fid;
      });
      return delay(40, f || null);
    },

    /** Giả lập upload — trả metadata file (demo không lưu blob thật qua API này). */
    fileUpload: function () {
      return delay(200, {
        id: "file-" + Date.now(),
        originalName: "upload-demo.pdf",
        mimeType: "application/pdf",
        sizeBytes: 102400,
        downloadUrl: "#",
      });
    },

    /** Tạo bản ghi file trong Store. */
    fileCreate: function (employeeId, body) {
      var f = HRMS.Store.createEmployeeFile(employeeId, body);
      return delay(80, { data: f });
    },

    /** Sửa metadata file. */
    filePatch: function (employeeId, fid, body) {
      var f = HRMS.Store.patchEmployeeFile(employeeId, fid, body);
      return delay(60, f ? { data: f } : { error: { message: "Không tìm thấy" } });
    },

    /** Xóa file. */
    fileDelete: function (employeeId, fid) {
      var ok = HRMS.Store.deleteEmployeeFile(employeeId, fid);
      return delay(60, ok ? { ok: true } : { error: { message: "Không tìm thấy" } });
    },

    /** Danh sách hợp đồng (từ employeeFiles category contract). */
    contractsList: function (filters) {
      var list = HRMS.Store.contractsAsList(filters);
      return delay(80, { data: list, meta: { page: 1, pageSize: list.length, totalItems: list.length, totalPages: 1 } });
    },

    /** Hợp đồng của một NV. */
    contractsMe: function (employeeId) {
      var list = HRMS.Store.contractsAsList({ employeeId: employeeId });
      return delay(80, list);
    },

    /** Lịch sử chấm công NV trong khoảng ngày. */
    attendanceMeRange: function (employeeId, from, to) {
      return delay(80, HRMS.Store.getAttendanceMe(employeeId, from, to));
    },

    /** Bản ghi chấm công hôm nay (một dòng hoặc undefined). */
    attendanceToday: function (employeeId) {
      return delay(50, HRMS.Store.getAttendanceToday(employeeId));
    },

    /** Chấm vào ca. */
    checkIn: function (employeeId, note) {
      var r = HRMS.Store.checkIn(employeeId, note);
      return delay(150, r.error ? { error: r.error } : { data: r.data });
    },

    /** Chấm ra ca. */
    checkOut: function (employeeId) {
      var r = HRMS.Store.checkOut(employeeId);
      return delay(150, r.error ? { error: r.error } : { data: r.data });
    },

    /** Tổng quan chấm công (manager). */
    attendanceOverview: function (filters) {
      return delay(100, HRMS.Store.listAttendanceOverview(filters));
    },

    /** Các kỳ lương có dữ liệu. */
    payrollPeriodCodes: function () {
      return delay(50, HRMS.Store.payrollPeriodCodes());
    },

    /** Bảng lương có phân trang. */
    payrollEntries: function (periodCode, employeeId, page, pageSize) {
      return delay(100, HRMS.Store.listPayrollEntries(periodCode, employeeId, page, pageSize));
    },

    /** Tạo dòng lương. */
    payrollCreate: function (body) {
      var r = HRMS.Store.createPayrollEntry(body);
      return delay(100, r.error ? { error: r.error } : { data: r.data });
    },

    /** Sửa dòng lương. */
    payrollPatch: function (id, body) {
      var r = HRMS.Store.patchPayrollEntry(id, body);
      return delay(100, r.error ? { error: r.error } : { data: r.data });
    },

    /** Khóa dòng lương. */
    payrollLock: function (id) {
      var r = HRMS.Store.lockPayrollEntry(id);
      return delay(100, r.error ? { error: r.error } : { data: r.data });
    },

    /** Phiếu lương cá nhân (một kỳ hoặc mới nhất). */
    payrollMe: function (employeeId, periodCode) {
      var p = HRMS.Store.getPayrollMe(employeeId, periodCode);
      return delay(80, p);
    },

    /** Metadata xuất lương (demo; UI có thể dùng CSV/PDF cục bộ). */
    payrollExport: function (periodCode) {
      return delay(100, { blob: "csv", filename: "payroll-" + periodCode + ".csv" });
    },

    /** Báo cáo số đầu người theo phòng ban. */
    reportsHeadcount: function () {
      return delay(80, HRMS.Store.reportsHeadcount());
    },

    /** Hợp đồng sắp hết hạn trong N ngày. */
    reportsContractExpiring: function (days) {
      return delay(80, HRMS.Store.reportsContractExpiring(days));
    },
  };
})(window);
