namespace Hrms.Api.Options;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "Hrms.Api";
    public string Audience { get; set; } = "Hrms.Web";
    /// <summary>Symmetric key for HS256 (đủ dài, cấu hình qua env trên production).</summary>
    public string SigningKey { get; set; } = "";
    public int AccessTokenMinutes { get; set; } = 480;
}
