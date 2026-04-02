using System.Text.Json;
using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/employees/{employeeId}/files")]
[Authorize]
public sealed class EmployeeFilesController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public EmployeeFilesController(HrmsRepository repo) => _repo = repo;

    private string Base => $"{Request.Scheme}://{Request.Host}";

    private bool Can(string employeeId) =>
        User.IsInRole(HrmsRoles.Manager) || User.EmployeeId() == employeeId;

    [HttpGet]
    public ActionResult<List<EmployeeFileDto>> List(string employeeId, [FromQuery] string? category)
    {
        if (!Can(employeeId)) return Forbid();
        return Ok(_repo.ListEmployeeFiles(employeeId, category, Base));
    }

    [HttpPost]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<EmployeeFileDto> Create(string employeeId, [FromBody] EmployeeFileCreateRequest body)
    {
        if (!Can(employeeId)) return Forbid();
        var f = _repo.CreateEmployeeFile(employeeId, body);
        return Ok(Enrich(f));
    }

    [HttpGet("{fid}")]
    public ActionResult<EmployeeFileDto> GetOne(string employeeId, string fid)
    {
        if (!Can(employeeId)) return Forbid();
        var list = _repo.ListEmployeeFiles(employeeId, null, Base);
        var f = list.FirstOrDefault(x => x.Id == fid);
        return f == null ? NotFound() : Ok(f);
    }

    [HttpPatch("{fid}")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<EmployeeFileDto> Patch(string employeeId, string fid, [FromBody] JsonElement body)
    {
        if (!Can(employeeId)) return Forbid();
        var f = _repo.PatchEmployeeFile(employeeId, fid, body);
        return f == null ? NotFound() : Ok(Enrich(f));
    }

    [HttpDelete("{fid}")]
    [Authorize(Roles = HrmsRoles.Manager)]
    public IActionResult Delete(string employeeId, string fid)
    {
        if (!Can(employeeId)) return Forbid();
        return _repo.DeleteEmployeeFile(employeeId, fid) ? Ok(new { ok = true }) : NotFound();
    }

    private EmployeeFileDto Enrich(EmployeeFileDto f)
    {
        if (!string.IsNullOrEmpty(f.FileId) && string.IsNullOrEmpty(f.FileDownloadUrl))
            f.FileDownloadUrl = $"{Base}/api/v1/files/{f.FileId}/download";
        return f;
    }
}
