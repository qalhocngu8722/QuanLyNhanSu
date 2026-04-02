using System.Text.Json;
using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/employees")]
[Authorize]
public sealed class EmployeesController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public EmployeesController(HrmsRepository repo) => _repo = repo;

    [HttpGet]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<PagedResult<EmployeeDto>> List(
        [FromQuery] string? q,
        [FromQuery] string? departmentId,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        return Ok(_repo.ListEmployees(q, departmentId, status, page, pageSize));
    }

    [HttpGet("me")]
    public ActionResult<EmployeeDto> GetMe()
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return NotFound(new ApiErrorBody { Error = new ApiErrorInner { Code = "NO_EMPLOYEE", Message = "Tài khoản chưa liên kết nhân viên." } });
        var e = _repo.GetEmployeeDto(eid);
        return e == null ? NotFound() : Ok(e);
    }

    [HttpPatch("me")]
    public ActionResult<EmployeeDto> PatchMe([FromBody] JsonElement body)
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return NotFound(new ApiErrorBody { Error = new ApiErrorInner { Code = "NO_EMPLOYEE", Message = "Tài khoản chưa liên kết nhân viên." } });
        var e = _repo.PatchEmployee(eid, body);
        return e == null ? NotFound() : Ok(e);
    }

    [HttpGet("{id}")]
    public ActionResult<EmployeeDto> GetById(string id)
    {
        if (!CanAccessEmployee(id))
            return Forbid();
        var e = _repo.GetEmployeeDto(id);
        return e == null ? NotFound() : Ok(e);
    }

    [HttpPost]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<EmployeeDto> Create([FromBody] CreateEmployeeRequest body)
    {
        return Ok(_repo.CreateEmployee(body));
    }

    [HttpPatch("{id}")]
    public ActionResult<EmployeeDto> Patch(string id, [FromBody] JsonElement body)
    {
        if (!CanAccessEmployee(id))
            return Forbid();
        if (User.IsInRole(HrmsRoles.Staff) && StaffForbiddenPatch(body))
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Code = "FORBIDDEN_FIELDS", Message = "Nhân viên không được đổi phòng ban/chức vụ/trạng thái qua API này." } });
        var e = _repo.PatchEmployee(id, body);
        return e == null ? NotFound() : Ok(e);
    }

    private static bool StaffForbiddenPatch(JsonElement body)
    {
        return body.TryGetProperty("departmentId", out _)
               || body.TryGetProperty("jobPositionId", out _)
               || body.TryGetProperty("status", out _)
               || body.TryGetProperty("employeeCode", out _);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public IActionResult Delete(string id)
    {
        return _repo.DeleteEmployee(id) ? Ok(new { ok = true }) : NotFound();
    }

    private bool CanAccessEmployee(string employeeId)
    {
        if (User.IsInRole(HrmsRoles.Manager)) return true;
        return User.EmployeeId() == employeeId;
    }
}
