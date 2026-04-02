/**
 * Định tuyến phía client: parse `location.hash` → { name, params }, điều hướng và kiểm tra route chỉ dành cho quản lý.
 */
(function (w) {
  w.HRMS = w.HRMS || {};

  /** Các route chỉ role `manager` được vào (nhân viên bị chuyển /forbidden). */
  var MANAGER_ONLY = {
    employees: true,
    "employee-new": true,
    "employee-detail": true,
    departments: true,
    positions: true,
    contracts: true,
    "attendance-overview": true,
    payroll: true,
    reports: true,
  };

  HRMS.Router = {
    /**
     * Chuẩn hóa hash (`#/path`) thành tên route và tham số (vd. `employees/:id` → employee-detail).
     * @param {string} hash - Giá trị `window.location.hash` hoặc tương đương.
     * @returns {{ name: string, params: Object.<string,string> }}
     */
    match: function (hash) {
      var h = (hash || "")
        .replace(/^#/, "")
        .replace(/^\//, "")
        .trim();
      if (!h || h === "login") return { name: "login", params: {} };
      if (h === "forbidden") return { name: "forbidden", params: {} };

      if (h === "me") return { name: "me", params: {} };
      if (h === "me/contracts") return { name: "me-contracts", params: {} };
      if (h === "me/payroll") return { name: "me-payroll", params: {} };

      if (h === "attendance/overview")
        return { name: "attendance-overview", params: {} };
      if (h === "attendance") return { name: "attendance", params: {} };

      if (h === "org/departments") return { name: "departments", params: {} };
      if (h === "org/positions") return { name: "positions", params: {} };

      if (h === "contracts") return { name: "contracts", params: {} };
      if (h === "payroll") return { name: "payroll", params: {} };
      if (h === "reports") return { name: "reports", params: {} };

      if (h === "employees") return { name: "employees", params: {} };
      if (h === "employees/new")
        return { name: "employee-new", params: {} };
      var m = h.match(/^employees\/([^/]+)$/);
      if (m) return { name: "employee-detail", params: { id: m[1] } };

      return { name: "notfound", params: {} };
    },

    /**
     * @param {string} routeName - Tên route từ `match()`.
     * @returns {boolean} True nếu route thuộc nhóm chỉ quản lý.
     */
    isManagerOnly: function (routeName) {
      return !!MANAGER_ONLY[routeName];
    },

    /**
     * Trang mặc định sau đăng nhập theo vai trò.
     * @param {string} role - `"manager"` | `"staff"` (hoặc tương thích).
     */
    defaultForRole: function (role) {
      return role === "manager" ? "/employees" : "/me";
    },

    /**
     * Đổi hash (điều hướng không reload trang). Thêm `/` đầu nếu thiếu.
     * @param {string} path - Ví dụ `/login`, `employees`.
     */
    go: function (path) {
      var p = path.indexOf("/") === 0 ? path : "/" + path;
      w.location.hash = p;
    },
  };
})(window);
