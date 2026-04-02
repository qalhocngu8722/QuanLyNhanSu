/**
 * Lưu/đọc snapshot dữ liệu demo ( DB) trong `localStorage`; validate cấu trúc trước khi dùng.
 */
(function (w) {
  w.HRMS = w.HRMS || {};

  var STORAGE_KEY = "hrms_demo_store_v1";

  var REQUIRED_ARRAYS = [
    "users",
    "departments",
    "jobPositions",
    "employees",
    "qualifications",
    "employeeFiles",
    "attendance",
    "payrollEntries",
  ];

  HRMS.Persist = {
    key: STORAGE_KEY,

    /**
     * Kiểm tra object đã parse có đủ các mảng bắt buộc (users, departments, …).
     * @param {*} d - Dữ liệu từ JSON.parse.
     * @returns {boolean}
     */
    validate: function (d) {
      if (!d || typeof d !== "object") return false;
      for (var i = 0; i < REQUIRED_ARRAYS.length; i++) {
        if (!Array.isArray(d[REQUIRED_ARRAYS[i]])) return false;
      }
      return true;
    },

    /** Đọc snapshot JSON đã lưu ( “database” phía client). */
    load: function () {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        var data = JSON.parse(raw);
        return this.validate(data) ? data : null;
      } catch (e) {
        return null;
      }
    },

    /**
     * Ghi toàn bộ store vào localStorage (bỏ qua lỗi quota / chế độ riêng tư).
     * @param {object} data - `HRMS.Store.data`.
     */
    save: function (data) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        /* quota / private mode */
      }
    },

    /** Xóa key lưu trữ (reset dữ liệu phía client). */
    clear: function () {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        /* noop */
      }
    },
  };
})(window);
