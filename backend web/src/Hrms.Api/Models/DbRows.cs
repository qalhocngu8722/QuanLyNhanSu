namespace Hrms.Api.Models;

/// <summary>Hàng users — Dapper + underscore.</summary>
public sealed class UserRow
{
    public string Id { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string? EmployeeId { get; set; }
    public string Role { get; set; } = "";
    public bool IsActive { get; set; }
}

/// <summary>JOIN employee_files + employees cho màn hợp đồng.</summary>
public sealed class ContractJoinRow
{
    public string Id { get; set; } = "";
    public string EmployeeId { get; set; } = "";
    public string? FileId { get; set; }
    public string Category { get; set; } = "";
    public string? Title { get; set; }
    public string? Note { get; set; }
    public string? ContractType { get; set; }
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
    public string? BaseSalary { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
    public string EmployeeName { get; set; } = "";
}

public sealed class FileRow
{
    public string Id { get; set; } = "";
    public string OriginalName { get; set; } = "";
    public string StorageKey { get; set; } = "";
    public string MimeType { get; set; } = "";
    public long SizeBytes { get; set; }
    public string UploadedBy { get; set; } = "";
    public string CreatedAt { get; set; } = "";
}
