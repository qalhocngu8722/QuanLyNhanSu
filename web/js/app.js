/**
 * Điểm vào SPA (jQuery): gắn hashchange, đăng xuất delegated, và vòng render theo route.
 * Luồng: đọc hash → HRMS.Router.match → HRMS.Api.me → kiểm tra quyền/redirect → HRMS.Pages[route]($app, ctx).
 */
(function ($) {
  /**
   * Vẽ lại #app theo URL hash hiện tại.
   * Hủy biểu đồ cũ, lấy user, chặn truy cập trái phép (login/forbidden/manager-only), rồi gọi handler trang.
   */
  function render() {
    if (HRMS.ui.destroyCharts) HRMS.ui.destroyCharts();
    var $app = $("#app");
    var route = HRMS.Router.match(window.location.hash);

    HRMS.Api.me().then(function (me) {
      var authed = !!(me && me.id && !me.error);
      var isLogin = route.name === "login";
      var isForbiddenPage = route.name === "forbidden";

      if (!isLogin && !isForbiddenPage && !authed) {
        HRMS.Router.go("/login");
        return;
      }

      if (isLogin && authed) {
        HRMS.Router.go(HRMS.Router.defaultForRole(me.role));
        return;
      }

      if (isForbiddenPage && !authed) {
        HRMS.Router.go("/login");
        return;
      }

      if (HRMS.Router.isManagerOnly(route.name) && (!authed || me.role !== "manager")) {
        if (!authed) {
          HRMS.Router.go("/login");
          return;
        }
        HRMS.Router.go("/forbidden");
        return;
      }

      var handler = HRMS.Pages[route.name];
      if (!handler) {
        HRMS.Pages.notfound($app);
        return;
      }

      handler($app, { me: authed ? me : null, route: route });
    });
  }

  $(function () {
    // Delegation: nhiều trang gắn HTML bất đồng bộ sau Api.*.then — bind trực tiếp sẽ trượt hoặc dính DOM cũ.
    $("#app").on("click.hrmsLogout", "button.js-logout", function (e) {
      e.preventDefault();
      HRMS.Api.logout().then(function () {
        HRMS.ui.toast("Đã đăng xuất.", "success");
        HRMS.Router.go("/login");
      });
    });

    if (!window.location.hash || window.location.hash === "#") {
      window.location.hash = "#/login";
    }
    $(window).on("hashchange", render);
    render();
  });
})(jQuery);
