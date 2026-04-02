using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1")]
[Authorize]
public sealed class MeController : ControllerBase
{
    private readonly HrmsRepository _repo;

    public MeController(HrmsRepository repo) => _repo = repo;

    [HttpGet("me")]
    public ActionResult<MeResponse> Me()
    {
        var uid = User.UserId();
        if (string.IsNullOrEmpty(uid))
            return Unauthorized();
        var me = _repo.GetMe(uid);
        return me == null ? Unauthorized() : Ok(me);
    }
}
