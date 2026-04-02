using System.Security.Claims;

namespace Hrms.Api.Extensions;

public static class ClaimsExtensions
{
    public static string? UserId(this ClaimsPrincipal u) =>
        u.FindFirstValue(ClaimTypes.NameIdentifier);

    public static string? EmployeeId(this ClaimsPrincipal u) =>
        u.FindFirstValue(HrmsClaims.EmployeeId);

    public static bool IsManager(this ClaimsPrincipal u) =>
        u.IsInRole(HrmsRoles.Manager);
}
