using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/employees/{employeeId}/qualifications")]
[Authorize]
public sealed class EmployeeQualificationsController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public EmployeeQualificationsController(HrmsRepository repo) => _repo = repo;

    private bool Can(string employeeId) =>
        User.IsInRole(HrmsRoles.Manager) || User.EmployeeId() == employeeId;

    [HttpGet]
    public ActionResult<List<QualificationDto>> List(string employeeId, [FromQuery] string? kind)
    {
        if (!Can(employeeId)) return Forbid();
        return Ok(_repo.ListQualifications(employeeId, kind));
    }

    [HttpPost]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<QualificationDto> Create(string employeeId, [FromBody] QualificationWriteRequest body)
    {
        if (!Can(employeeId)) return Forbid();
        return Ok(_repo.CreateQualification(employeeId, body));
    }

    [HttpPatch("{qid}")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<QualificationDto> Patch(string employeeId, string qid, [FromBody] QualificationWriteRequest body)
    {
        if (!Can(employeeId)) return Forbid();
        var q = _repo.PatchQualification(employeeId, qid, body);
        return q == null ? NotFound() : Ok(q);
    }

    [HttpDelete("{qid}")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public IActionResult Delete(string employeeId, string qid)
    {
        if (!Can(employeeId)) return Forbid();
        return _repo.DeleteQualification(employeeId, qid) ? Ok(new { ok = true }) : NotFound();
    }
}
