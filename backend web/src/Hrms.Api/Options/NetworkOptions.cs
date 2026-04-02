namespace Hrms.Api.Options;

/// <summary>Cấu hình kiểm tra mạng nội bộ (luongduan §1.2). Để trống = cho phép mọi IP (dev).</summary>
public class NetworkOptions
{
    public const string SectionName = "Network";

    /// <summary>Nếu true, luôn coi như allowed (ví dụ Development).</summary>
    public bool BypassCheck { get; set; }

    /// <summary>Danh sách CIDR IPv4, ví dụ 10.0.0.0/8, 192.168.0.0/16.</summary>
    public string[] AllowedCidrs { get; set; } = Array.Empty<string>();
}
