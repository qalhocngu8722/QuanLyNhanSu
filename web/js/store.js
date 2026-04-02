/**
 * Store: bản sao JSON của toàn bộ “CSDL” phía client, đồng bộ localStorage qua HRMS.Persist.
 * Cập nhật tên phòng ban/chức vụ trên nhân viên qua `refreshEmployeeDerived` / `_syncEmployeeNames`.
 */
(function (w) {
  w.HRMS = w.HRMS || {};

  /** Clone sâu qua JSON (đủ cho plain object demo). */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /** Sinh id duy nhất có tiền tố (vd. `e-`, `d-`). */
  function genId(prefix) {
    return prefix + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  }

  HRMS.Store = {
    /** @type {object|null} Toàn bộ collections sau khi init/load. */
    data: null,

    /** Ghi `this.data` xuống localStorage nếu module Persist có sẵn. */
    _persist: function () {
      if (HRMS.Persist && HRMS.Persist.save) HRMS.Persist.save(this.data);
    },

    /** Nạp từ localStorage hoặc copy từ HRMS.SEED. */
    init: function () {
      var loaded = HRMS.Persist && HRMS.Persist.load ? HRMS.Persist.load() : null;
      this.data = loaded || deepClone(HRMS.SEED);
    },

    /** Xóa persist và khôi phục seed (demo reset). */
    reset: function () {
      if (HRMS.Persist && HRMS.Persist.clear) HRMS.Persist.clear();
      this.data = deepClone(HRMS.SEED);
      this._persist();
    },

    /** Đồng bộ `employeeName` trên payrollEntries theo fullName nhân viên hiện tại. */
    _syncEmployeeNames: function () {
      var em = this.data.employees;
      var map = {};
      for (var i = 0; i < em.length; i++) map[em[i].id] = em[i].fullName;
      var pe = this.data.payrollEntries;
      for (var j = 0; j < pe.length; j++) {
        if (map[pe[j].employeeId]) pe[j].employeeName = map[pe[j].employeeId];
      }
    },

    /** Tên phòng ban theo id (helper nội bộ). */
    _deptName: function (id) {
      var d = this.data.departments.find(function (x) {
        return x.id === id;
      });
      return d ? d.name : "";
    },

    /** Tên chức vụ theo id (helper nội bộ). */
    _posName: function (id) {
      var p = this.data.jobPositions.find(function (x) {
        return x.id === id;
      });
      return p ? p.name : "";
    },

    /** Cập nhật departmentName / jobPositionName trên bản ghi nhân viên (sau đổi FK hoặc tên PB/CV). */
    refreshEmployeeDerived: function (emp) {
      emp.departmentName = this._deptName(emp.departmentId);
      emp.jobPositionName = this._posName(emp.jobPositionId);
    },

    /**
     * Danh sách nhân viên có lọc + phân trang.
     * @param {string} [q] - Tìm theo tên, mã NV, email.
     */
    listEmployees: function (q, departmentId, status, page, pageSize) {
      page = page || 1;
      pageSize = pageSize || 20;
      var list = this.data.employees.filter(function (e) {
        if (departmentId && e.departmentId !== departmentId) return false;
        if (status && e.status !== status) return false;
        if (q) {
          var s = (e.fullName + " " + e.employeeCode + " " + (e.emailPersonal || "")).toLowerCase();
          if (s.indexOf(String(q).toLowerCase()) === -1) return false;
        }
        return true;
      });
      var total = list.length;
      var start = (page - 1) * pageSize;
      var slice = list.slice(start, start + pageSize);
      return {
        data: slice,
        meta: {
          page: page,
          pageSize: pageSize,
          totalItems: total,
          totalPages: Math.ceil(total / pageSize) || 1,
        },
      };
    },

    /** Một nhân viên theo id hoặc undefined. */
    getEmployee: function (id) {
      return this.data.employees.find(function (e) {
        return e.id === id;
      });
    },

    /** Tạo nhân viên mới, gán id/timestamp và derived names. */
    createEmployee: function (body) {
      var now = new Date().toISOString();
      var emp = {
        id: genId("e"),
        employeeCode: body.employeeCode,
        fullName: body.fullName,
        avatarUrl: body.avatarUrl != null ? body.avatarUrl : null,
        dateOfBirth: body.dateOfBirth || null,
        gender: body.gender || "unspecified",
        nationalId: body.nationalId || null,
        phone: body.phone || null,
        emailPersonal: body.emailPersonal || null,
        address: body.address || null,
        departmentId: body.departmentId,
        departmentName: "",
        jobPositionId: body.jobPositionId,
        jobPositionName: "",
        hireDate: body.hireDate || null,
        status: body.status || "active",
        createdAt: now,
        updatedAt: now,
      };
      this.refreshEmployeeDerived(emp);
      this.data.employees.push(emp);
      this._persist();
      return emp;
    },

    /** Cập nhật một phần trường nhân viên. */
    patchEmployee: function (id, body) {
      var emp = this.getEmployee(id);
      if (!emp) return null;
      Object.keys(body).forEach(function (k) {
        if (body[k] !== undefined) emp[k] = body[k];
      });
      emp.updatedAt = new Date().toISOString();
      this.refreshEmployeeDerived(emp);
      this._persist();
      return emp;
    },

    /** Xóa NV và dữ liệu phụ thuộc (bằng cấp, file, chấm công, lương). */
    deleteEmployee: function (id) {
      var idx = this.data.employees.findIndex(function (e) {
        return e.id === id;
      });
      if (idx === -1) return false;
      this.data.employees.splice(idx, 1);
      this.data.qualifications = this.data.qualifications.filter(function (q) {
        return q.employeeId !== id;
      });
      this.data.employeeFiles = this.data.employeeFiles.filter(function (f) {
        return f.employeeId !== id;
      });
      this.data.attendance = this.data.attendance.filter(function (a) {
        return a.employeeId !== id;
      });
      this.data.payrollEntries = this.data.payrollEntries.filter(function (p) {
        return p.employeeId !== id;
      });
      this._persist();
      return true;
    },

    /** Copy mảng phòng ban. */
    listDepartments: function () {
      return this.data.departments.slice();
    },

    /** Một phòng ban theo id. */
    getDepartment: function (id) {
      return this.data.departments.find(function (d) {
        return d.id === id;
      });
    },

    /** Thêm phòng ban. */
    createDepartment: function (body) {
      var now = new Date().toISOString();
      var d = {
        id: genId("d"),
        code: body.code,
        name: body.name,
        description: body.description != null ? body.description : null,
        isActive: body.isActive !== false,
        createdAt: now,
        updatedAt: now,
      };
      this.data.departments.push(d);
      this._persist();
      return d;
    },

    /** Sửa phòng ban; refresh tên PB trên NV thuộc PB đó. */
    patchDepartment: function (id, body) {
      var d = this.getDepartment(id);
      if (!d) return null;
      Object.keys(body).forEach(function (k) {
        if (body[k] !== undefined) d[k] = body[k];
      });
      d.updatedAt = new Date().toISOString();
      this.data.employees.forEach(
        function (e) {
          if (e.departmentId === id) this.refreshEmployeeDerived(e);
        }.bind(this)
      );
      this._persist();
      return d;
    },

    /** Xóa PB nếu không còn NV gán; ngược lại trả { error }. */
    deleteDepartment: function (id) {
      var inUse = this.data.employees.some(function (e) {
        return e.departmentId === id;
      });
      if (inUse) return { error: "Còn nhân viên thuộc phòng ban này." };
      var idx = this.data.departments.findIndex(function (d) {
        return d.id === id;
      });
      if (idx === -1) return { error: "Không tìm thấy" };
      this.data.departments.splice(idx, 1);
      this._persist();
      return { ok: true };
    },

    /** Copy mảng chức vụ. */
    listJobPositions: function () {
      return this.data.jobPositions.slice();
    },

    /** Một chức vụ theo id. */
    getJobPosition: function (id) {
      return this.data.jobPositions.find(function (p) {
        return p.id === id;
      });
    },

    /** Thêm chức vụ. */
    createJobPosition: function (body) {
      var now = new Date().toISOString();
      var p = {
        id: genId("p"),
        code: body.code,
        name: body.name,
        level: body.level != null ? body.level : 0,
        isActive: body.isActive !== false,
        createdAt: now,
        updatedAt: now,
      };
      this.data.jobPositions.push(p);
      this._persist();
      return p;
    },

    /** Sửa chức vụ; refresh jobPositionName trên NV dùng chức vụ này. */
    patchJobPosition: function (id, body) {
      var p = this.getJobPosition(id);
      if (!p) return null;
      Object.keys(body).forEach(function (k) {
        if (body[k] !== undefined) p[k] = body[k];
      });
      p.updatedAt = new Date().toISOString();
      this.data.employees.forEach(
        function (e) {
          if (e.jobPositionId === id) this.refreshEmployeeDerived(e);
        }.bind(this)
      );
      this._persist();
      return p;
    },

    /** Xóa chức vụ nếu không còn NV giữ; ngược lại { error }. */
    deleteJobPosition: function (id) {
      var inUse = this.data.employees.some(function (e) {
        return e.jobPositionId === id;
      });
      if (inUse) return { error: "Còn nhân viên đang giữ chức vụ này." };
      var idx = this.data.jobPositions.findIndex(function (p) {
        return p.id === id;
      });
      if (idx === -1) return { error: "Không tìm thấy" };
      this.data.jobPositions.splice(idx, 1);
      this._persist();
      return { ok: true };
    },

    /** Bằng cấp / kỹ năng của một NV, lọc theo kind tùy chọn. */
    listQualifications: function (employeeId, kind) {
      return this.data.qualifications.filter(function (q) {
        if (q.employeeId !== employeeId) return false;
        if (kind && q.kind !== kind) return false;
        return true;
      });
    },

    /** Thêm bản ghi qualification. */
    createQualification: function (employeeId, body) {
      var now = new Date().toISOString();
      var q = {
        id: genId("q"),
        employeeId: employeeId,
        kind: body.kind,
        title: body.title,
        detail: body.detail || null,
        sortOrder: body.sortOrder != null ? body.sortOrder : 0,
        createdAt: now,
      };
      this.data.qualifications.push(q);
      this._persist();
      return q;
    },

    /** Sửa qualification thuộc NV. */
    patchQualification: function (employeeId, qid, body) {
      var q = this.data.qualifications.find(function (x) {
        return x.id === qid && x.employeeId === employeeId;
      });
      if (!q) return null;
      Object.keys(body).forEach(function (k) {
        if (body[k] !== undefined) q[k] = body[k];
      });
      this._persist();
      return q;
    },

    /** Xóa qualification. */
    deleteQualification: function (employeeId, qid) {
      var idx = this.data.qualifications.findIndex(function (x) {
        return x.id === qid && x.employeeId === employeeId;
      });
      if (idx === -1) return false;
      this.data.qualifications.splice(idx, 1);
      this._persist();
      return true;
    },

    /** File giấy tờ / hợp đồng gắn NV, lọc category tùy chọn. */
    /** File giấy tờ / hợp đồng gắn NV, lọc category tùy chọn. */
    listEmployeeFiles: function (employeeId, category) {
      return this.data.employeeFiles.filter(function (f) {
        if (f.employeeId !== employeeId) return false;
        if (category && f.category !== category) return false;
        return true;
      });
    },

    /** Thêm bản ghi file (CV, HĐ, …). */
    /** Thêm bản ghi file (CV, HĐ, …). */
    createEmployeeFile: function (employeeId, body) {
      var now = new Date().toISOString();
      var f = {
        id: genId("f"),
        employeeId: employeeId,
        fileId: body.fileId || null,
        category: body.category,
        title: body.title || null,
        note: body.note || null,
        contractType: body.contractType || null,
        startDate: body.startDate || null,
        endDate: body.endDate != null ? body.endDate : null,
        baseSalary: body.baseSalary != null ? String(body.baseSalary) : null,
        fileDownloadUrl: body.fileDownloadUrl || (body.fileId ? "#" : null),
        createdAt: now,
        updatedAt: now,
      };
      this.data.employeeFiles.push(f);
      this._persist();
      return f;
    },

    /** Sửa metadata file. */
    /** Sửa metadata file. */
    patchEmployeeFile: function (employeeId, fid, body) {
      var f = this.data.employeeFiles.find(function (x) {
        return x.id === fid && x.employeeId === employeeId;
      });
      if (!f) return null;
      Object.keys(body).forEach(function (k) {
        if (body[k] !== undefined) f[k] = body[k];
      });
      f.updatedAt = new Date().toISOString();
      this._persist();
      return f;
    },

    /** Xóa bản ghi file. */
    /** Xóa bản ghi file. */
    deleteEmployeeFile: function (employeeId, fid) {
      var idx = this.data.employeeFiles.findIndex(function (x) {
        return x.id === fid && x.employeeId === employeeId;
      });
      if (idx === -1) return false;
      this.data.employeeFiles.splice(idx, 1);
      this._persist();
      return true;
    },

    /**
     * Gom các employeeFiles loại `contract` thành view danh sách (có tên NV), áp filter ngày/NV.
     */
    /**
     * Gom các employeeFiles loại `contract` thành view danh sách (có tên NV), áp filter ngày/NV.
     */
    contractsAsList: function (filters) {
      filters = filters || {};
      var self = this;
      return this.data.employeeFiles
        .filter(function (f) {
          return f.category === "contract";
        })
        .map(function (f) {
          var emp = self.getEmployee(f.employeeId);
          return {
            id: f.id,
            employeeId: f.employeeId,
            employeeName: emp ? emp.fullName : "",
            category: f.category,
            title: f.title,
            contractType: f.contractType,
            startDate: f.startDate,
            endDate: f.endDate,
            baseSalary: f.baseSalary,
            fileId: f.fileId,
            fileDownloadUrl: f.fileDownloadUrl,
            note: f.note,
            createdAt: f.createdAt,
            updatedAt: f.updatedAt,
          };
        })
        .filter(function (c) {
          if (filters.employeeId && c.employeeId !== filters.employeeId) return false;
          if (filters.from && c.startDate && c.startDate < filters.from) return false;
          if (filters.to && c.startDate && c.startDate > filters.to) return false;
          return true;
        });
    },

    /** Chuỗi ngày local `YYYY-MM-DD` (dùng khóa chấm công theo ngày). */
    /** Chuỗi ngày local `YYYY-MM-DD` (dùng khóa chấm công theo ngày). */
    todayStr: function () {
      var d = new Date();
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, "0");
      var day = String(d.getDate()).padStart(2, "0");
      return y + "-" + m + "-" + day;
    },

    /** Bản ghi chấm công hôm nay của NV (theo todayStr). */
    /** Bản ghi chấm công hôm nay của NV (theo todayStr). */
    getAttendanceToday: function (employeeId) {
      var wd = this.todayStr();
      return this.data.attendance.find(function (a) {
        return a.employeeId === employeeId && a.workDate === wd;
      });
    },

    /** Lịch sử chấm công NV trong khoảng ngày (chuỗi ISO date). */
    /** Lịch sử chấm công NV trong khoảng ngày (chuỗi ISO date). */
    getAttendanceMe: function (employeeId, from, to) {
      return this.data.attendance.filter(function (a) {
        if (a.employeeId !== employeeId) return false;
        if (from && a.workDate < from) return false;
        if (to && a.workDate > to) return false;
        return true;
      });
    },

    /**
     * Chấm vào ca hôm nay; lỗi nếu đã có giờ vào.
     * @returns {{ data: object }|{ error: { message: string } }}
     */
    /**
     * Chấm vào ca hôm nay; lỗi nếu đã có giờ vào.
     * @returns {{ data: object }|{ error: { message: string } }}
     */
    checkIn: function (employeeId, note) {
      var wd = this.todayStr();
      var rec = this.data.attendance.find(function (a) {
        return a.employeeId === employeeId && a.workDate === wd;
      });
      if (rec && rec.checkInAt) {
        return { error: { message: "Bạn đã chấm vào ca hôm nay." } };
      }
      var now = new Date().toISOString();
      if (!rec) {
        rec = {
          id: genId("att"),
          employeeId: employeeId,
          workDate: wd,
          checkInAt: null,
          checkOutAt: null,
          note: note || null,
          createdAt: now,
          updatedAt: now,
        };
        this.data.attendance.push(rec);
      }
      rec.checkInAt = now;
      rec.note = note != null ? note : rec.note;
      rec.updatedAt = now;
      this._persist();
      return { data: rec };
    },

    /**
     * Chấm ra ca; cần đã check-in, chưa check-out.
     * @returns {{ data: object }|{ error: { message: string } }}
     */
    /**
     * Chấm ra ca; cần đã check-in, chưa check-out.
     * @returns {{ data: object }|{ error: { message: string } }}
     */
    checkOut: function (employeeId) {
      var wd = this.todayStr();
      var rec = this.data.attendance.find(function (a) {
        return a.employeeId === employeeId && a.workDate === wd;
      });
      if (!rec || !rec.checkInAt) {
        return { error: { message: "Chưa có giờ vào ca." } };
      }
      if (rec.checkOutAt) {
        return { error: { message: "Bạn đã chấm ra ca hôm nay." } };
      }
      var now = new Date().toISOString();
      rec.checkOutAt = now;
      rec.updatedAt = now;
      this._persist();
      return { data: rec };
    },

    /** Báo cáo chấm công (manager): lọc NV/PB/khoảng ngày, kèm tên hiển thị. */
    /** Báo cáo chấm công (manager): lọc NV/PB/khoảng ngày, kèm tên hiển thị. */
    listAttendanceOverview: function (filters) {
      filters = filters || {};
      var self = this;
      var list = this.data.attendance.filter(function (a) {
        if (filters.employeeId && a.employeeId !== filters.employeeId) return false;
        if (filters.from && a.workDate < filters.from) return false;
        if (filters.to && a.workDate > filters.to) return false;
        if (filters.departmentId) {
          var emp = self.getEmployee(a.employeeId);
          if (!emp || emp.departmentId !== filters.departmentId) return false;
        }
        return true;
      });
      return list.map(function (a) {
        var emp = self.getEmployee(a.employeeId);
        return {
          id: a.id,
          employeeId: a.employeeId,
          employeeName: emp ? emp.fullName : "",
          departmentName: emp ? emp.departmentName : "",
          workDate: a.workDate,
          checkInAt: a.checkInAt,
          checkOutAt: a.checkOutAt,
          note: a.note,
        };
      });
    },

    /** Danh sách kỳ lương có trong dữ liệu, mới nhất trước. */
    /** Danh sách kỳ lương có trong dữ liệu, mới nhất trước. */
    payrollPeriodCodes: function () {
      var set = {};
      this.data.payrollEntries.forEach(function (p) {
        set[p.periodCode] = true;
      });
      return Object.keys(set).sort().reverse();
    },

    /** Bảng lương có phân trang; đồng bộ tên NV trước khi trả. */
    /** Bảng lương có phân trang; đồng bộ tên NV trước khi trả. */
    listPayrollEntries: function (periodCode, employeeId, page, pageSize) {
      page = page || 1;
      pageSize = pageSize || 20;
      var list = this.data.payrollEntries.filter(function (p) {
        if (periodCode && p.periodCode !== periodCode) return false;
        if (employeeId && p.employeeId !== employeeId) return false;
        return true;
      });
      this._syncEmployeeNames();
      var total = list.length;
      var start = (page - 1) * pageSize;
      return {
        data: list.slice(start, start + pageSize),
        meta: {
          page: page,
          pageSize: pageSize,
          totalItems: total,
          totalPages: Math.ceil(total / pageSize) || 1,
        },
      };
    },

    /**
     * Phiếu lương NV: một kỳ cụ thể hoặc kỳ mới nhất nếu không truyền periodCode.
     */
    /**
     * Phiếu lương NV: một kỳ cụ thể hoặc kỳ mới nhất nếu không truyền periodCode.
     */
    getPayrollMe: function (employeeId, periodCode) {
      this._syncEmployeeNames();
      var list = this.data.payrollEntries.filter(function (p) {
        return p.employeeId === employeeId;
      });
      if (periodCode) {
        var one = list.find(function (p) {
          return p.periodCode === periodCode;
        });
        return one || null;
      }
      if (!list.length) return null;
      list.sort(function (a, b) {
        return b.periodCode.localeCompare(a.periodCode);
      });
      return list[0];
    },

    /** Tạo dòng lương; tính netSalary; chặn trùng kỳ cho cùng NV. */
    /** Tạo dòng lương; tính netSalary; chặn trùng kỳ cho cùng NV. */
    createPayrollEntry: function (body) {
      var emp = this.getEmployee(body.employeeId);
      if (!emp) return { error: { message: "Nhân viên không tồn tại" } };
      var dup = this.data.payrollEntries.some(function (p) {
        return p.employeeId === body.employeeId && p.periodCode === body.periodCode;
      });
      if (dup) return { error: { message: "Đã có bản ghi lương cho kỳ này." } };
      var now = new Date().toISOString();
      var net =
        Number(body.baseSalary || 0) +
        Number(body.allowance || 0) +
        Number(body.bonus || 0) -
        Number(body.penalty || 0) -
        Number(body.deduction || 0);
      var row = {
        id: genId("pay"),
        employeeId: body.employeeId,
        employeeName: emp.fullName,
        periodCode: body.periodCode,
        payDate: body.payDate || null,
        baseSalary: String(body.baseSalary),
        allowance: String(body.allowance != null ? body.allowance : 0),
        bonus: String(body.bonus != null ? body.bonus : 0),
        penalty: String(body.penalty != null ? body.penalty : 0),
        deduction: String(body.deduction != null ? body.deduction : 0),
        netSalary: String(net),
        note: body.note || null,
        isLocked: false,
        createdAt: now,
        updatedAt: now,
      };
      this.data.payrollEntries.push(row);
      this._persist();
      return { data: row };
    },

    /** Sửa dòng lương (không đổi nếu đã khóa); tính lại net. */
    /** Sửa dòng lương (không đổi nếu đã khóa); tính lại net. */
    patchPayrollEntry: function (id, body) {
      var p = this.data.payrollEntries.find(function (x) {
        return x.id === id;
      });
      if (!p) return { error: { message: "Không tìm thấy" } };
      if (p.isLocked) return { error: { message: "Bản ghi đã khóa, không sửa được." } };
      Object.keys(body).forEach(function (k) {
        if (body[k] !== undefined && k !== "isLocked") p[k] = body[k];
      });
      p.updatedAt = new Date().toISOString();
      var net =
        Number(p.baseSalary) +
        Number(p.allowance) +
        Number(p.bonus) -
        Number(p.penalty) -
        Number(p.deduction);
      p.netSalary = String(net);
      this._syncEmployeeNames();
      this._persist();
      return { data: p };
    },

    /** Khóa bản ghi lương (không cho sửa sau này). */
    /** Khóa bản ghi lương (không cho sửa sau này). */
    lockPayrollEntry: function (id) {
      var p = this.data.payrollEntries.find(function (x) {
        return x.id === id;
      });
      if (!p) return { error: { message: "Không tìm thấy" } };
      p.isLocked = true;
      p.updatedAt = new Date().toISOString();
      this._persist();
      return { data: p };
    },

    /** Đếm NV đang làm theo phòng ban (báo cáo). */
    /** Đếm NV đang làm theo phòng ban (báo cáo). */
    reportsHeadcount: function () {
      var self = this;
      var map = {};
      this.data.employees.forEach(function (e) {
        if (e.status !== "active") return;
        var name = self._deptName(e.departmentId) || e.departmentName;
        map[name] = (map[name] || 0) + 1;
      });
      return Object.keys(map).map(function (name) {
        return { departmentName: name, count: map[name] };
      });
    },

    /** Hợp đồng còn hiệu lực nhưng hết hạn trong `days` ngày tới. */
    /** Hợp đồng còn hiệu lực nhưng hết hạn trong `days` ngày tới. */
    reportsContractExpiring: function (days) {
      days = days || 30;
      var limit = new Date();
      limit.setDate(limit.getDate() + days);
      var limitStr = limit.toISOString().slice(0, 10);
      var today = this.todayStr();
      var self = this;
      return this.contractsAsList({}).filter(function (c) {
        if (!c.endDate) return false;
        if (c.endDate < today) return false;
        return c.endDate <= limitStr;
      });
    },

    /** Nếu chưa có dữ liệu chấm công: tạo vài ngày mẫu cho demo. */
    /** Nếu chưa có dữ liệu chấm công: tạo vài ngày mẫu cho demo. */
    seedDemoAttendance: function () {
      var self = this;
      if (this.data.attendance.length) return;
      var emps = ["e-stf-1", "e-hr-2"];
      for (var i = 1; i <= 5; i++) {
        var d = new Date();
        d.setDate(d.getDate() - i);
        var wd = d.toISOString().slice(0, 10);
        emps.forEach(function (eid) {
          var start = new Date(d);
          start.setHours(8, 5 + (i % 3), 0, 0);
          var end = new Date(d);
          end.setHours(17, 10 + (i % 2), 0, 0);
          self.data.attendance.push({
            id: genId("att"),
            employeeId: eid,
            workDate: wd,
            checkInAt: start.toISOString(),
            checkOutAt: end.toISOString(),
            note: null,
            createdAt: start.toISOString(),
            updatedAt: end.toISOString(),
          });
        });
      }
      this._persist();
    },
  };

  HRMS.Store.init();
  HRMS.Store.seedDemoAttendance();
})(window);
