/**
 * Bảng tra cứu nhãn tiếng Việt cho các enum dùng trong form và bảng (key API → text hiển thị).
 * @namespace HRMS.enums
 */
(function (w) {
  w.HRMS = w.HRMS || {};
  HRMS.enums = {
    gender: {
      male: "Nam",
      female: "Nữ",
      other: "Khác",
      unspecified: "Không khai báo",
    },
    employeeStatus: {
      active: "Đang làm việc",
      on_leave: "Nghỉ phép",
      resigned: "Đã nghỉ việc",
    },
    qualificationKind: {
      education: "Học vấn",
      skill: "Kỹ năng",
    },
    fileCategory: {
      cv: "CV",
      contract: "Hợp đồng",
      id_copy: "CMND/CCCD",
      other: "Khác",
    },
    contractType: {
      probation: "Thử việc",
      official: "Chính thức",
      part_time: "Bán thời gian",
      other: "Khác",
    },
  };
})(window);
