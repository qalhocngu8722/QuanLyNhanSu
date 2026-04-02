using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/payroll")]
[Authorize]
public sealed class PayrollController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public PayrollController(HrmsRepository repo) => _repo = repo;

    [HttpGet("period-codes")]
    public ActionResult<List<string>> PeriodCodes() =>
        Ok(_repo.PayrollPeriodCodes());

    [HttpGet("entries")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<PagedResult<PayrollEntryDto>> Entries(
        [FromQuery] string? periodCode,
        [FromQuery] string? employeeId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        return Ok(_repo.ListPayrollEntries(periodCode, employeeId, page, pageSize));
    }

    [HttpPost("entries")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<PayrollEntryDto> CreateEntry([FromBody] PayrollCreateRequest body)
    {
        var (data, err) = _repo.CreatePayrollEntry(body);
        if (err != null)
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = err } });
        return Ok(data);
    }

    [HttpPatch("entries/{id}")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<PayrollEntryDto> PatchEntry(string id, [FromBody] PayrollPatchRequest body)
    {
        var (data, err) = _repo.PatchPayrollEntry(id, body);
        if (err != null)
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = err } });
        return Ok(data);
    }

    [HttpPost("entries/{id}/lock")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<PayrollEntryDto> Lock(string id)
    {
        var (data, err) = _repo.LockPayrollEntry(id);
        if (err != null)
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = err } });
        return Ok(data);
    }

    [HttpGet("entries/export")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult Export([FromQuery] string periodCode)
    {
        var result = _repo.ListPayrollEntries(periodCode, null, 1, 10000);
        var csv = "employeeId,employeeName,periodCode,baseSalary,netSalary,isLocked\n" +
                  string.Join("\n", result.Data.Select(p =>
                      $"{p.EmployeeId},{Escape(p.EmployeeName)},{p.PeriodCode},{p.BaseSalary},{p.NetSalary},{p.IsLocked}"));
        return File(System.Text.Encoding.UTF8.GetBytes(csv), "text/csv", $"payroll-{periodCode}.csv");
    }

    private static string Escape(string s) => "\"" + s.Replace("\"", "\"\"") + "\"";

    [HttpGet("me")]
    public ActionResult<PayrollEntryDto?> Me([FromQuery] string? periodCode)
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return NotFound();
        var p = _repo.GetPayrollMe(eid, periodCode);
        return p == null ? NotFound() : Ok(p);
    }

    [HttpGet("me/slip")]
    public IActionResult Slip([FromQuery] string? periodCode)
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return NotFound();
        var p = _repo.GetPayrollMe(eid, periodCode);
        if (p == null) return NotFound();
        var line = $"Phiếu lương kỳ {p.PeriodCode}; NV: {p.EmployeeName}; Net: {p.NetSalary}\n";
        return File(System.Text.Encoding.UTF8.GetBytes(line), "text/plain", $"slip-{p.PeriodCode}.txt");
    }
}
