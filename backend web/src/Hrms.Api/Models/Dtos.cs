namespace Hrms.Api.Models;

public sealed class ApiErrorBody
{
    public ApiErrorInner Error { get; set; } = new();
}

public sealed class ApiErrorInner
{
    public string Code { get; set; } = "";
    public string Message { get; set; } = "";
    public object? Details { get; set; }
}

public sealed class PagedResult<T>
{
    public List<T> Data { get; set; } = new();
    public PageMeta Meta { get; set; } = new();
}

public sealed class PageMeta
{
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalItems { get; set; }
    public int TotalPages { get; set; }
}

public sealed class LoginRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}

public sealed class LoginResponse
{
    public string AccessToken { get; set; } = "";
}

public sealed class NetworkStatusResponse
{
    public bool Allowed { get; set; }
    public string Message { get; set; } = "";
}

public sealed class MeResponse
{
    public string Id { get; set; } = "";
    public string Email { get; set; } = "";
    public string Role { get; set; } = "";
    public string? EmployeeId { get; set; }
    public EmployeeSummaryDto? Employee { get; set; }
}

public sealed class EmployeeSummaryDto
{
    public string Id { get; set; } = "";
    public string FullName { get; set; } = "";
    public string EmployeeCode { get; set; } = "";
    public string DepartmentName { get; set; } = "";
    public string JobPositionName { get; set; } = "";
}

public sealed class EmployeeDto
{
    public string Id { get; set; } = "";
    public string EmployeeCode { get; set; } = "";
    public string FullName { get; set; } = "";
    public string? AvatarUrl { get; set; }
    public string? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? NationalId { get; set; }
    public string? Phone { get; set; }
    public string? EmailPersonal { get; set; }
    public string? Address { get; set; }
    public string DepartmentId { get; set; } = "";
    public string DepartmentName { get; set; } = "";
    public string JobPositionId { get; set; } = "";
    public string JobPositionName { get; set; } = "";
    public string? HireDate { get; set; }
    public string Status { get; set; } = "";
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}

public sealed class CreateEmployeeRequest
{
    public string EmployeeCode { get; set; } = "";
    public string FullName { get; set; } = "";
    public string? AvatarUrl { get; set; }
    public string? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? NationalId { get; set; }
    public string? Phone { get; set; }
    public string? EmailPersonal { get; set; }
    public string? Address { get; set; }
    public string DepartmentId { get; set; } = "";
    public string JobPositionId { get; set; } = "";
    public string? HireDate { get; set; }
    public string? Status { get; set; }
}

public sealed class PatchEmployeeRequest
{
    public string? EmployeeCode { get; set; }
    public string? FullName { get; set; }
    public string? AvatarUrl { get; set; }
    public string? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? NationalId { get; set; }
    public string? Phone { get; set; }
    public string? EmailPersonal { get; set; }
    public string? Address { get; set; }
    public string? DepartmentId { get; set; }
    public string? JobPositionId { get; set; }
    public string? HireDate { get; set; }
    public string? Status { get; set; }
}

public sealed class DepartmentDto
{
    public string Id { get; set; } = "";
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}

public sealed class JobPositionDto
{
    public string Id { get; set; } = "";
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public int? Level { get; set; }
    public bool IsActive { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}

public sealed class QualificationDto
{
    public string Id { get; set; } = "";
    public string EmployeeId { get; set; } = "";
    public string Kind { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Detail { get; set; }
    public int SortOrder { get; set; }
    public string CreatedAt { get; set; } = "";
}

public sealed class QualificationWriteRequest
{
    public string Kind { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Detail { get; set; }
    public int? SortOrder { get; set; }
}

public sealed class FileUploadResponse
{
    public string Id { get; set; } = "";
    public string OriginalName { get; set; } = "";
    public string MimeType { get; set; } = "";
    public long SizeBytes { get; set; }
    /// <summary>URL tải (đường dẫn API nội bộ).</summary>
    public string DownloadUrl { get; set; } = "";
}

public sealed class EmployeeFileDto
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
    public string? FileDownloadUrl { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}

public sealed class EmployeeFileCreateRequest
{
    public string? FileId { get; set; }
    public string Category { get; set; } = "";
    public string? Title { get; set; }
    public string? Note { get; set; }
    public string? ContractType { get; set; }
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
    public string? BaseSalary { get; set; }
    public string? FileDownloadUrl { get; set; }
}

public sealed class ContractListItemDto
{
    public string Id { get; set; } = "";
    public string EmployeeId { get; set; } = "";
    public string EmployeeName { get; set; } = "";
    public string Category { get; set; } = "";
    public string? Title { get; set; }
    public string? ContractType { get; set; }
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
    public string? BaseSalary { get; set; }
    public string? FileId { get; set; }
    public string? FileDownloadUrl { get; set; }
    public string? Note { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}

public sealed class AttendanceRecordDto
{
    public string Id { get; set; } = "";
    public string EmployeeId { get; set; } = "";
    public string WorkDate { get; set; } = "";
    public string? CheckInAt { get; set; }
    public string? CheckOutAt { get; set; }
    public string? Note { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}

public sealed class AttendanceOverviewRowDto
{
    public string Id { get; set; } = "";
    public string EmployeeId { get; set; } = "";
    public string EmployeeName { get; set; } = "";
    public string DepartmentName { get; set; } = "";
    public string WorkDate { get; set; } = "";
    public string? CheckInAt { get; set; }
    public string? CheckOutAt { get; set; }
    public string? Note { get; set; }
}

public sealed class CheckInRequest
{
    public string? Note { get; set; }
}

public sealed class PayrollEntryDto
{
    public string Id { get; set; } = "";
    public string EmployeeId { get; set; } = "";
    public string EmployeeName { get; set; } = "";
    public string PeriodCode { get; set; } = "";
    public string? PayDate { get; set; }
    public string BaseSalary { get; set; } = "";
    public string Allowance { get; set; } = "";
    public string Bonus { get; set; } = "";
    public string Penalty { get; set; } = "";
    public string Deduction { get; set; } = "";
    public string NetSalary { get; set; } = "";
    public string? Note { get; set; }
    public bool IsLocked { get; set; }
    public string CreatedAt { get; set; } = "";
    public string UpdatedAt { get; set; } = "";
}

public sealed class PayrollCreateRequest
{
    public string EmployeeId { get; set; } = "";
    public string PeriodCode { get; set; } = "";
    public string? PayDate { get; set; }
    public string BaseSalary { get; set; } = "";
    public string? Allowance { get; set; }
    public string? Bonus { get; set; }
    public string? Penalty { get; set; }
    public string? Deduction { get; set; }
    public string? Note { get; set; }
}

public sealed class PayrollPatchRequest
{
    public string? PayDate { get; set; }
    public string? BaseSalary { get; set; }
    public string? Allowance { get; set; }
    public string? Bonus { get; set; }
    public string? Penalty { get; set; }
    public string? Deduction { get; set; }
    public string? Note { get; set; }
}

public sealed class HeadcountRowDto
{
    public string DepartmentName { get; set; } = "";
    public int Count { get; set; }
}
