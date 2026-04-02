using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/attendance")]
[Authorize]
public sealed class AttendanceController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public AttendanceController(HrmsRepository repo) => _repo = repo;

    [HttpPost("check-in")]
    public ActionResult<AttendanceRecordDto> CheckIn([FromBody] CheckInRequest? body)
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = "Tài khoản không gắn nhân viên." } });
        var (data, err) = _repo.CheckIn(eid, body?.Note);
        if (err != null)
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = err } });
        return Ok(data);
    }

    [HttpPost("check-out")]
    public ActionResult<AttendanceRecordDto> CheckOut()
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = "Tài khoản không gắn nhân viên." } });
        var (data, err) = _repo.CheckOut(eid);
        if (err != null)
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = err } });
        return Ok(data);
    }

    [HttpGet("me")]
    public ActionResult<List<AttendanceRecordDto>> Me(
        [FromQuery] string? from,
        [FromQuery] string? to)
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return NotFound();
        return Ok(_repo.GetAttendanceMe(eid, from, to));
    }

    [HttpGet]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<List<AttendanceOverviewRowDto>> Overview(
        [FromQuery] string? departmentId,
        [FromQuery] string? employeeId,
        [FromQuery] string? from,
        [FromQuery] string? to)
    {
        return Ok(_repo.ListAttendanceOverview(departmentId, employeeId, from, to));
    }
}
