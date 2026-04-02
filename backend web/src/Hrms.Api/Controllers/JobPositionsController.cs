using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/job-positions")]
[Authorize(Roles = HrmsRoles.Manager)]
public sealed class JobPositionsController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public JobPositionsController(HrmsRepository repo) => _repo = repo;

    [HttpGet]
    public ActionResult<object> List() => Ok(new { data = _repo.ListJobPositions() });

    public sealed class CreatePos
    {
        public string Code { get; set; } = "";
        public string Name { get; set; } = "";
        public int? Level { get; set; }
        public bool IsActive { get; set; } = true;
    }

    [HttpPost]
    public ActionResult<JobPositionDto> Create([FromBody] CreatePos body) =>
        Ok(_repo.CreateJobPosition(body.Code, body.Name, body.Level, body.IsActive));

    public sealed class PatchPos
    {
        public string? Code { get; set; }
        public string? Name { get; set; }
        public int? Level { get; set; }
        public bool? IsActive { get; set; }
    }

    [HttpPatch("{id}")]
    public ActionResult<JobPositionDto> Patch(string id, [FromBody] PatchPos body) =>
        _repo.PatchJobPosition(id, body.Code, body.Name, body.Level, body.IsActive) is { } p
            ? Ok(p)
            : NotFound();

    [HttpDelete("{id}")]
    public IActionResult Delete(string id)
    {
        var err = _repo.DeleteJobPosition(id);
        return err != null
            ? BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = err } })
            : Ok(new { ok = true });
    }
}
