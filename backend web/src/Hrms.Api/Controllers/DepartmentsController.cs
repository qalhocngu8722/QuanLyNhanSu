using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/departments")]
[Authorize(Roles = HrmsRoles.Manager)]
public sealed class DepartmentsController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public DepartmentsController(HrmsRepository repo) => _repo = repo;

    [HttpGet]
    public ActionResult<object> List() => Ok(new { data = _repo.ListDepartments() });

    public sealed class CreateDept
    {
        public string Code { get; set; } = "";
        public string Name { get; set; } = "";
        public string? Description { get; set; }
        public bool IsActive { get; set; } = true;
    }

    [HttpPost]
    public ActionResult<DepartmentDto> Create([FromBody] CreateDept body) =>
        Ok(_repo.CreateDepartment(body.Code, body.Name, body.Description, body.IsActive));

    public sealed class PatchDept
    {
        public string? Code { get; set; }
        public string? Name { get; set; }
        public string? Description { get; set; }
        public bool? IsActive { get; set; }
    }

    [HttpPatch("{id}")]
    public ActionResult<DepartmentDto> Patch(string id, [FromBody] PatchDept body) =>
        _repo.PatchDepartment(id, body.Code, body.Name, body.Description, body.IsActive) is { } d
            ? Ok(d)
            : NotFound();

    [HttpDelete("{id}")]
    public IActionResult Delete(string id)
    {
        var err = _repo.DeleteDepartment(id);
        return err != null
            ? BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = err } })
            : Ok(new { ok = true });
    }
}
