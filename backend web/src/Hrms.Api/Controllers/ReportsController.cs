using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/reports")]
[Authorize(Roles = HrmsRoles.Manager)]
public sealed class ReportsController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public ReportsController(HrmsRepository repo) => _repo = repo;

    private string Base => $"{Request.Scheme}://{Request.Host}";

    [HttpGet("headcount-by-department")]
    public ActionResult<List<HeadcountRowDto>> Headcount() =>
        Ok(_repo.ReportsHeadcount());

    [HttpGet("contract-expiring")]
    public ActionResult<List<ContractListItemDto>> ContractExpiring([FromQuery] int days = 30) =>
        Ok(_repo.ReportsContractExpiring(days, Base));
}
