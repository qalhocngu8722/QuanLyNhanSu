using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/contracts")]
[Authorize]
public sealed class ContractsController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public ContractsController(HrmsRepository repo) => _repo = repo;

    private string Base => $"{Request.Scheme}://{Request.Host}";

    [HttpGet("me")]
    public ActionResult<List<ContractListItemDto>> MyContracts()
    {
        var eid = User.EmployeeId();
        if (string.IsNullOrEmpty(eid))
            return NotFound(new ApiErrorBody { Error = new ApiErrorInner { Message = "Không có hồ sơ nhân viên." } });
        return Ok(_repo.ListContractsForEmployee(eid, Base));
    }

    [HttpGet]
    [Authorize(Roles = HrmsRoles.Manager)]
    public ActionResult<PagedResult<ContractListItemDto>> List(
        [FromQuery] string? employeeId,
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        return Ok(_repo.ListContracts(employeeId, from, to, page, pageSize, Base));
    }
}
