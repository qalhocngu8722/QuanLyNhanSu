/**
 * Tiện ích UI dùng chung: escape, định dạng số/ngày, toast, upload file, xuất PDF/CSV, Chart cleanup.
 */
(function (w) {
  w.HRMS = w.HRMS || {};

  HRMS.ui = {
    /** Chuẩn hóa chuỗi để gắn an toàn vào HTML (chống XSS). */
    escapeHtml: function (s) {
      if (s == null) return "";
      var t = String(s);
      return t
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    },

    /** Định dạng số tiền locale vi-VN; fallback escape nếu không parse được. */
    formatMoney: function (v) {
      var n = Number(String(v).replace(/,/g, ""));
      if (isNaN(n)) return HRMS.ui.escapeHtml(v);
      return n.toLocaleString("vi-VN");
    },

    /** ISO datetime → chuỗi hiển thị locale; rỗng → "—". */
    formatDateTime: function (iso) {
      if (!iso) return "—";
      try {
        var d = new Date(iso);
        return d.toLocaleString("vi-VN");
      } catch (e) {
        return iso;
      }
    },

    /** Thông báo ngắn góc màn hình (info|success|error|… qua class). */
    toast: function (message, type) {
      type = type || "info";
      var $c = $("#toast-container");
      if (!$c.length) {
        $("body").append('<div id="toast-container" class="toast-container"></div>');
        $c = $("#toast-container");
      }
      var id = "t-" + Date.now();
      var cls = "toast toast--" + type;
      $c.append(
        '<div id="' +
          id +
          '" class="' +
          cls +
          '">' +
          HRMS.ui.escapeHtml(message) +
          "</div>"
      );
      setTimeout(function () {
        $("#" + id).fadeOut(300, function () {
          $(this).remove();
        });
      }, 3200);
    },

    /** Wrapper `window.confirm` (đồng bộ). */
    confirm: function (message) {
      return window.confirm(message);
    },

    /**
     * Đọc file ảnh, resize cạnh dài tối đa maxSide, trả về data URL JPEG (lưu avatar trong demo local).
     */
    fileToAvatarDataUrl: function (file, done, fail) {
      fail =
        fail ||
        function (msg) {
          HRMS.ui.toast(msg, "error");
        };
      if (!file || !/^image\//.test(file.type)) {
        fail("Vui lòng chọn file ảnh (JPG, PNG, WebP…).");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        fail("Ảnh tối đa 5MB.");
        return;
      }
      var maxSide = 400;
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = reader.result;
        var img = new Image();
        img.onload = function () {
          var w = img.naturalWidth;
          var h = img.naturalHeight;
          var nw = w;
          var nh = h;
          if (w > maxSide || h > maxSide) {
            if (w >= h) {
              nw = maxSide;
              nh = Math.round((h * maxSide) / w);
            } else {
              nh = maxSide;
              nw = Math.round((w * maxSide) / h);
            }
          }
          var canvas = document.createElement("canvas");
          canvas.width = nw;
          canvas.height = nh;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, nw, nh);
          var out;
          try {
            out = canvas.toDataURL("image/jpeg", 0.85);
          } catch (err) {
            fail("Không xử lý được ảnh.");
            return;
          }
          done(out);
        };
        img.onerror = function () {
          fail("Không đọc được ảnh.");
        };
        img.src = dataUrl;
      };
      reader.onerror = function () {
        fail("Đọc file thất bại.");
      };
      reader.readAsDataURL(file);
    },

    /**
     * Đọc file document (PDF, DOC, XLS, v.v.), trả về object với metadata + base64 data.
     * Dùng cho upload file giấy tờ / tệp (lưu local).
     */
    fileToDocumentDataUrl: function (file, done, fail) {
      fail =
        fail ||
        function (msg) {
          HRMS.ui.toast(msg, "error");
        };
      if (!file) {
        fail("Vui lòng chọn file.");
        return;
      }
      // Cho phép các loại file phổ biến
      var allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/plain",
        "image/jpeg",
        "image/png",
        "application/zip",
      ];
      if (allowedTypes.indexOf(file.type) === -1) {
        fail(
          "Loại file không được hỗ trợ. Chấp nhận: PDF, Word, Excel, Text, hình ảnh, ZIP."
        );
        return;
      }
      var maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        fail("File tối đa 10MB.");
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var fileData = {
          name: file.name,
          type: file.type,
          size: file.size,
          dataUrl: reader.result, // base64 data URL
        };
        done(fileData);
      };
      reader.onerror = function () {
        fail("Đọc file thất bại.");
      };
      reader.readAsDataURL(file);
    },

    _charts: [],

    /** Hủy mọi Chart.js đã đăng ký trước khi đổi trang (tránh leak / canvas cũ). */
    destroyCharts: function () {
      HRMS.ui._charts.forEach(function (c) {
        try {
          c.destroy();
        } catch (e) {
          /* noop */
        }
      });
      HRMS.ui._charts = [];
    },

    /** Tải file phía client (không cần BE). */
    downloadBlob: function (filename, content, mimeType) {
      mimeType = mimeType || "application/octet-stream";
      var blob = new Blob([content], { type: mimeType });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 2500);
    },

    /**
     * Xuất PDF từ HTML (chụp canvas + jsPDF) — hỗ trợ tiếng Việt qua font hệ thống trong snapshot.
     * Trả về Promise; lỗi thư viện / render đã toast trong hàm.
     */
    downloadPdfFromHtml: function (filename, html) {
      var JsPDF = window.jspdf && window.jspdf.jsPDF;
      if (typeof html2canvas === "undefined" || !JsPDF) {
        HRMS.ui.toast("Không tải được thư viện xuất PDF (html2canvas / jsPDF).", "error");
        return Promise.reject(new Error("pdf-libs"));
      }
      filename = filename || "export.pdf";
      if (!/\.pdf$/i.test(filename)) filename += ".pdf";

      var $wrap = $("<div/>")
        .addClass("hrms-pdf-capture")
        .attr("aria-hidden", "true")
        .css({
          position: "fixed",
          left: "-16000px",
          top: "0",
          width: "720px",
          padding: "28px 32px",
          background: "#ffffff",
          color: "#0f172a",
          fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
          fontSize: "13px",
          lineHeight: "1.45",
          boxSizing: "border-box",
        })
        .html(html);

      $("body").append($wrap);

      return html2canvas($wrap[0], {
        scale: 2,
        backgroundColor: "#ffffff",
        logging: false,
        useCORS: true,
      })
        .then(function (canvas) {
          $wrap.remove();
          var imgData = canvas.toDataURL("image/jpeg", 0.92);
          var pdf = new JsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
          var pw = pdf.internal.pageSize.getWidth();
          var ph = pdf.internal.pageSize.getHeight();
          var margin = 12;
          var imgW = pw - 2 * margin;
          var imgH = (canvas.height * imgW) / canvas.width;
          var pageAvail = ph - 2 * margin;
          var heightLeft = imgH;
          var offsetY = margin;

          pdf.addImage(imgData, "JPEG", margin, offsetY, imgW, imgH);
          heightLeft -= pageAvail;

          while (heightLeft > 0) {
            offsetY = margin - (imgH - heightLeft);
            pdf.addPage();
            pdf.addImage(imgData, "JPEG", margin, offsetY, imgW, imgH);
            heightLeft -= pageAvail;
          }

          pdf.save(filename);
        })
        .catch(function () {
          try {
            $wrap.remove();
          } catch (e2) {
            /* noop */
          }
          HRMS.ui.toast("Lỗi khi tạo PDF.", "error");
          throw new Error("pdf-render");
        });
    },

    /** Escape một ô CSV (dấu ngoặc kép, dấu phẩy, xuống dòng). */
    csvEscape: function (cell) {
      var s = String(cell == null ? "" : cell);
      if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    },

    /** Chuỗi CSV (header + dòng) từ mảng bản ghi payroll. */
    payrollEntriesToCsv: function (entries) {
      var esc = HRMS.ui.csvEscape;
      var headers = [
        "Nhân viên",
        "Kỳ",
        "Lương CB",
        "Phụ cấp",
        "Thưởng",
        "Phạt",
        "Khấu trừ",
        "Thực lĩnh",
        "Khóa",
      ];
      var lines = [headers.map(esc).join(",")];
      entries.forEach(function (p) {
        lines.push(
          [
            p.employeeName,
            p.periodCode,
            p.baseSalary,
            p.allowance,
            p.bonus,
            p.penalty,
            p.deduction,
            p.netSalary,
            p.isLocked ? "Có" : "Không",
          ]
            .map(esc)
            .join(",")
        );
      });
      return lines.join("\r\n");
    },
  };
})(window);
