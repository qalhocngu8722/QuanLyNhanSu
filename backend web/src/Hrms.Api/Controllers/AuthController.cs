using Hrms.Api.Infrastructure;
using Hrms.Api.Models;
using Hrms.Api.Options;
using Hrms.Api.Repositories;
using Hrms.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly HrmsRepository _repo;
    private readonly JwtTokenService _jwt;
    private readonly NetworkEvaluator _net;
    private readonly NetworkOptions _netOpt;

    public AuthController(HrmsRepository repo, JwtTokenService jwt, NetworkEvaluator net, IOptions<NetworkOptions> netOpt)
    {
        _repo = repo;
        _jwt = jwt;
        _net = net;
        _netOpt = netOpt.Value;
    }

    /// <summary>Trạng thái mạng nội bộ (luongduan §1.2).</summary>
    [HttpGet("network-status")]
    [AllowAnonymous]
    public ActionResult<NetworkStatusResponse> NetworkStatus()
    {
        var ip = HttpContext.Connection.RemoteIpAddress;
        var allowed = _netOpt.BypassCheck || _net.IsClientAllowed(ip);
        return Ok(new NetworkStatusResponse
        {
            Allowed = allowed,
            Message = allowed ? "Kết nối trong phạm vi cho phép." : "Bạn đang ngoài mạng được phép."
        });
    }

    public sealed class LoginBody
    {
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public ActionResult<LoginResponse> Login([FromBody] LoginBody body)
    {
        var ip = HttpContext.Connection.RemoteIpAddress;
        if (!_netOpt.BypassCheck && !_net.IsClientAllowed(ip))
            return StatusCode(403, new ApiErrorBody { Error = new ApiErrorInner { Code = "NETWORK_DENIED", Message = "Đăng nhập chỉ được phép từ mạng nội bộ." } });

        var u = _repo.GetUserByEmail(body.Email);
        if (u == null || !u.IsActive)
            return Unauthorized(new ApiErrorBody { Error = new ApiErrorInner { Code = "INVALID_CREDENTIALS", Message = "Email hoặc mật khẩu không đúng." } });
        if (!BCrypt.Net.BCrypt.Verify(body.Password, u.PasswordHash))
            return Unauthorized(new ApiErrorBody { Error = new ApiErrorInner { Code = "INVALID_CREDENTIALS", Message = "Email hoặc mật khẩu không đúng." } });

        var token = _jwt.CreateToken(u.Id, u.Role, u.EmployeeId);
        return Ok(new LoginResponse { AccessToken = token });
    }

    [HttpPost("logout")]
    [Authorize]
    public ActionResult<object> Logout() => Ok(new { ok = true });
}
