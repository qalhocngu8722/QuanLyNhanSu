using System.Data;
using System.Globalization;
using System.Text.Json;
using Dapper;
using Hrms.Api.Infrastructure;
using Hrms.Api.Models;

namespace Hrms.Api.Repositories;

public sealed class HrmsRepository
{
    private readonly ISqliteConnectionFactory _db;

    public HrmsRepository(ISqliteConnectionFactory db)
    {
        _db = db;
    }

    private IDbConnection Conn() => _db.CreateConnection();

    private static (int skip, int take, int page, int pageSize) Page(int page, int pageSize)
    {
        page = page < 1 ? 1 : page;
        if (pageSize < 1) pageSize = 20;
        if (pageSize > 100) pageSize = 100;
        var skip = (page - 1) * pageSize;
        return (skip, pageSize, page, pageSize);
    }

    public UserRow? GetUserByEmail(string email)
    {
        using var c = Conn();
        return c.QueryFirstOrDefault<UserRow>(
            "SELECT * FROM users WHERE lower(trim(email)) = lower(trim(@email))", new { email });
    }

    public MeResponse? GetMe(string userId)
    {
        using var c = Conn();
        var u = c.QueryFirstOrDefault<UserRow>("SELECT * FROM users WHERE id = @id", new { id = userId });
        if (u == null) return null;
        EmployeeSummaryDto? sum = null;
        if (!string.IsNullOrEmpty(u.EmployeeId))
        {
            const string sql = @"
SELECT e.id AS Id, e.full_name AS FullName, e.employee_code AS EmployeeCode,
d.name AS DepartmentName, j.name AS JobPositionName
FROM employees e
JOIN departments d ON d.id = e.department_id
JOIN job_positions j ON j.id = e.job_position_id
WHERE e.id = @eid";
            sum = c.QueryFirstOrDefault<EmployeeSummaryDto>(sql, new { eid = u.EmployeeId });
        }
        return new MeResponse
        {
            Id = u.Id,
            Email = u.Email,
            Role = u.Role,
            EmployeeId = u.EmployeeId,
            Employee = sum
        };
    }

    public EmployeeDto? GetEmployeeDto(string id)
    {
        using var c = Conn();
        const string sql = @"
SELECT e.id AS Id, e.employee_code AS EmployeeCode, e.full_name AS FullName,
e.avatar_url AS AvatarUrl, e.date_of_birth AS DateOfBirth, e.gender AS Gender,
e.national_id AS NationalId, e.phone AS Phone, e.email_personal AS EmailPersonal,
e.address AS Address, e.department_id AS DepartmentId, d.name AS DepartmentName,
e.job_position_id AS JobPositionId, j.name AS JobPositionName, e.hire_date AS HireDate,
e.status AS Status, e.created_at AS CreatedAt, e.updated_at AS UpdatedAt
FROM employees e
JOIN departments d ON d.id = e.department_id
JOIN job_positions j ON j.id = e.job_position_id
WHERE e.id = @id";
        return c.QueryFirstOrDefault<EmployeeDto>(sql, new { id });
    }

    public PagedResult<EmployeeDto> ListEmployees(string? q, string? departmentId, string? status, int page, int pageSize)
    {
        var (skip, take, p, ps) = Page(page, pageSize);
        using var c = Conn();
        var where = " WHERE 1=1 ";
        if (!string.IsNullOrWhiteSpace(departmentId))
            where += " AND e.department_id = @departmentId ";
        if (!string.IsNullOrWhiteSpace(status))
            where += " AND e.status = @status ";
        if (!string.IsNullOrWhiteSpace(q))
            where += " AND (lower(e.full_name) LIKE @like OR lower(e.employee_code) LIKE @like OR lower(ifnull(e.email_personal,'')) LIKE @like) ";
        var like = string.IsNullOrWhiteSpace(q) ? null : "%" + q.Trim().ToLowerInvariant() + "%";

        var countSql = $"SELECT COUNT(*) FROM employees e {where}";
        var total = c.ExecuteScalar<int>(countSql, new { departmentId, status, like });

        var listSql = $@"
SELECT e.id AS Id, e.employee_code AS EmployeeCode, e.full_name AS FullName,
e.avatar_url AS AvatarUrl, e.date_of_birth AS DateOfBirth, e.gender AS Gender,
e.national_id AS NationalId, e.phone AS Phone, e.email_personal AS EmailPersonal,
e.address AS Address, e.department_id AS DepartmentId, d.name AS DepartmentName,
e.job_position_id AS JobPositionId, j.name AS JobPositionName, e.hire_date AS HireDate,
e.status AS Status, e.created_at AS CreatedAt, e.updated_at AS UpdatedAt
FROM employees e
JOIN departments d ON d.id = e.department_id
JOIN job_positions j ON j.id = e.job_position_id
{where}
ORDER BY e.full_name
LIMIT @take OFFSET @skip";
        var data = c.Query<EmployeeDto>(listSql, new { departmentId, status, like, take, skip }).AsList();
        return new PagedResult<EmployeeDto>
        {
            Data = data,
            Meta = new PageMeta
            {
                Page = p,
                PageSize = ps,
                TotalItems = total,
                TotalPages = Math.Max(1, (int)Math.Ceiling(total / (double)ps))
            }
        };
    }

    public EmployeeDto CreateEmployee(CreateEmployeeRequest body)
    {
        var id = "e-" + Guid.NewGuid().ToString("n")[..12];
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        c.Execute(@"
INSERT INTO employees (id, employee_code, full_name, avatar_url, date_of_birth, gender, national_id, phone, email_personal, address, department_id, job_position_id, hire_date, status, created_at, updated_at)
VALUES (@id, @employeeCode, @fullName, @avatarUrl, @dateOfBirth, @gender, @nationalId, @phone, @emailPersonal, @address, @departmentId, @jobPositionId, @hireDate, @status, @now, @now)",
            new
            {
                id,
                body.EmployeeCode,
                body.FullName,
                avatarUrl = body.AvatarUrl,
                dateOfBirth = body.DateOfBirth,
                gender = body.Gender ?? "unspecified",
                nationalId = body.NationalId,
                phone = body.Phone,
                emailPersonal = body.EmailPersonal,
                address = body.Address,
                body.DepartmentId,
                body.JobPositionId,
                hireDate = body.HireDate,
                status = body.Status ?? "active",
                now
            });
        return GetEmployeeDto(id)!;
    }

    /// <summary>PATCH một phần; chỉ các field có trong JSON mới cập nhật (avatarUrl: null = xóa URL).</summary>
    public EmployeeDto? PatchEmployee(string id, JsonElement root)
    {
        if (GetEmployeeDto(id) == null) return null;
        var sets = new List<string>();
        var p = new DynamicParameters();
        p.Add("id", id);
        if (root.TryGetProperty("employeeCode", out var ec) && ec.ValueKind == JsonValueKind.String)
        {
            sets.Add("employee_code = @employeeCode");
            p.Add("employeeCode", ec.GetString());
        }
        if (root.TryGetProperty("fullName", out var fn) && fn.ValueKind == JsonValueKind.String)
        {
            sets.Add("full_name = @fullName");
            p.Add("fullName", fn.GetString());
        }
        if (root.TryGetProperty("avatarUrl", out var av))
        {
            sets.Add("avatar_url = @avatarUrl");
            p.Add("avatarUrl", av.ValueKind == JsonValueKind.Null ? null : av.GetString());
        }
        if (root.TryGetProperty("dateOfBirth", out var dob))
        {
            sets.Add("date_of_birth = @dateOfBirth");
            p.Add("dateOfBirth", dob.ValueKind == JsonValueKind.Null ? null : dob.GetString());
        }
        if (root.TryGetProperty("gender", out var g) && g.ValueKind == JsonValueKind.String)
        {
            sets.Add("gender = @gender");
            p.Add("gender", g.GetString());
        }
        if (root.TryGetProperty("nationalId", out var nid))
        {
            sets.Add("national_id = @nationalId");
            p.Add("nationalId", nid.ValueKind == JsonValueKind.Null ? null : nid.GetString());
        }
        if (root.TryGetProperty("phone", out var ph))
        {
            sets.Add("phone = @phone");
            p.Add("phone", ph.ValueKind == JsonValueKind.Null ? null : ph.GetString());
        }
        if (root.TryGetProperty("emailPersonal", out var em))
        {
            sets.Add("email_personal = @emailPersonal");
            p.Add("emailPersonal", em.ValueKind == JsonValueKind.Null ? null : em.GetString());
        }
        if (root.TryGetProperty("address", out var ad))
        {
            sets.Add("address = @address");
            p.Add("address", ad.ValueKind == JsonValueKind.Null ? null : ad.GetString());
        }
        if (root.TryGetProperty("departmentId", out var did) && did.ValueKind == JsonValueKind.String)
        {
            sets.Add("department_id = @departmentId");
            p.Add("departmentId", did.GetString());
        }
        if (root.TryGetProperty("jobPositionId", out var jid) && jid.ValueKind == JsonValueKind.String)
        {
            sets.Add("job_position_id = @jobPositionId");
            p.Add("jobPositionId", jid.GetString());
        }
        if (root.TryGetProperty("hireDate", out var hd))
        {
            sets.Add("hire_date = @hireDate");
            p.Add("hireDate", hd.ValueKind == JsonValueKind.Null ? null : hd.GetString());
        }
        if (root.TryGetProperty("status", out var st) && st.ValueKind == JsonValueKind.String)
        {
            sets.Add("status = @status");
            p.Add("status", st.GetString());
        }
        if (sets.Count == 0) return GetEmployeeDto(id);
        sets.Add("updated_at = @now");
        p.Add("now", DateTime.UtcNow.ToString("o"));
        using var c = Conn();
        c.Execute($"UPDATE employees SET {string.Join(", ", sets)} WHERE id = @id", p);
        return GetEmployeeDto(id);
    }

    public bool DeleteEmployee(string id)
    {
        using var c = Conn();
        var n = c.Execute("DELETE FROM employees WHERE id = @id", new { id });
        return n > 0;
    }

    public List<DepartmentDto> ListDepartments()
    {
        using var c = Conn();
        return c.Query<DepartmentDto>("SELECT * FROM departments ORDER BY name").AsList();
    }

    public DepartmentDto CreateDepartment(string code, string name, string? description, bool isActive)
    {
        var id = "d-" + Guid.NewGuid().ToString("n")[..10];
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        c.Execute(@"
INSERT INTO departments (id, code, name, description, is_active, created_at, updated_at)
VALUES (@id, @code, @name, @description, @isActive, @now, @now)",
            new { id, code, name, description, isActive = isActive ? 1 : 0, now });
        return c.QueryFirst<DepartmentDto>("SELECT * FROM departments WHERE id = @id", new { id });
    }

    public DepartmentDto? PatchDepartment(string id, string? code, string? name, string? description, bool? isActive)
    {
        using var c = Conn();
        var now = DateTime.UtcNow.ToString("o");
        c.Execute(@"
UPDATE departments SET
code = COALESCE(@code, code),
name = COALESCE(@name, name),
description = CASE WHEN @description IS NOT NULL THEN @description ELSE description END,
is_active = COALESCE(@isActive, is_active),
updated_at = @now WHERE id = @id",
            new { id, code, name, description, isActive = isActive.HasValue ? (isActive.Value ? 1 : 0) : (int?)null, now });
        return c.QueryFirstOrDefault<DepartmentDto>("SELECT * FROM departments WHERE id = @id", new { id });
    }

    public string? DeleteDepartment(string id)
    {
        using var c = Conn();
        var cnt = c.ExecuteScalar<int>("SELECT COUNT(*) FROM employees WHERE department_id = @id", new { id });
        if (cnt > 0) return "Còn nhân viên thuộc phòng ban này.";
        c.Execute("DELETE FROM departments WHERE id = @id", new { id });
        return null;
    }

    public List<JobPositionDto> ListJobPositions()
    {
        using var c = Conn();
        return c.Query<JobPositionDto>("SELECT * FROM job_positions ORDER BY name").AsList();
    }

    public JobPositionDto CreateJobPosition(string code, string name, int? level, bool isActive)
    {
        var id = "p-" + Guid.NewGuid().ToString("n")[..10];
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        c.Execute(@"
INSERT INTO job_positions (id, code, name, level, is_active, created_at, updated_at)
VALUES (@id, @code, @name, @level, @isActive, @now, @now)",
            new { id, code, name, level, isActive = isActive ? 1 : 0, now });
        return c.QueryFirst<JobPositionDto>("SELECT * FROM job_positions WHERE id = @id", new { id });
    }

    public JobPositionDto? PatchJobPosition(string id, string? code, string? name, int? level, bool? isActive)
    {
        using var c = Conn();
        var now = DateTime.UtcNow.ToString("o");
        c.Execute(@"
UPDATE job_positions SET
code = COALESCE(@code, code),
name = COALESCE(@name, name),
level = COALESCE(@level, level),
is_active = COALESCE(@isActive, is_active),
updated_at = @now WHERE id = @id",
            new { id, code, name, level, isActive = isActive.HasValue ? (isActive.Value ? 1 : 0) : (int?)null, now });
        return c.QueryFirstOrDefault<JobPositionDto>("SELECT * FROM job_positions WHERE id = @id", new { id });
    }

    public string? DeleteJobPosition(string id)
    {
        using var c = Conn();
        var cnt = c.ExecuteScalar<int>("SELECT COUNT(*) FROM employees WHERE job_position_id = @id", new { id });
        if (cnt > 0) return "Còn nhân viên đang giữ chức vụ này.";
        c.Execute("DELETE FROM job_positions WHERE id = @id", new { id });
        return null;
    }

    public List<QualificationDto> ListQualifications(string employeeId, string? kind)
    {
        using var c = Conn();
        var sql = "SELECT * FROM employee_qualifications WHERE employee_id = @employeeId ";
        if (!string.IsNullOrWhiteSpace(kind))
            sql += " AND kind = @kind ";
        sql += " ORDER BY sort_order, title";
        return c.Query<QualificationDto>(sql, new { employeeId, kind }).AsList();
    }

    public QualificationDto CreateQualification(string employeeId, QualificationWriteRequest body)
    {
        var id = "q-" + Guid.NewGuid().ToString("n")[..10];
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        c.Execute(@"
INSERT INTO employee_qualifications (id, employee_id, kind, title, detail, sort_order, created_at)
VALUES (@id, @employeeId, @kind, @title, @detail, @sortOrder, @now)",
            new
            {
                id,
                employeeId,
                body.Kind,
                body.Title,
                detail = body.Detail,
                sortOrder = body.SortOrder ?? 0,
                now
            });
        return c.QueryFirst<QualificationDto>("SELECT * FROM employee_qualifications WHERE id = @id", new { id });
    }

    public QualificationDto? PatchQualification(string employeeId, string qid, QualificationWriteRequest body)
    {
        using var c = Conn();
        c.Execute(@"
UPDATE employee_qualifications SET
kind = COALESCE(@kind, kind),
title = COALESCE(@title, title),
detail = COALESCE(@detail, detail),
sort_order = COALESCE(@sortOrder, sort_order)
WHERE id = @qid AND employee_id = @employeeId",
            new { qid, employeeId, kind = body.Kind, title = body.Title, detail = body.Detail, sortOrder = body.SortOrder });
        return c.QueryFirstOrDefault<QualificationDto>(
            "SELECT * FROM employee_qualifications WHERE id = @qid AND employee_id = @employeeId", new { qid, employeeId });
    }

    public bool DeleteQualification(string employeeId, string qid)
    {
        using var c = Conn();
        return c.Execute("DELETE FROM employee_qualifications WHERE id = @qid AND employee_id = @employeeId", new { qid, employeeId }) > 0;
    }

    public FileRow InsertFile(string userId, string originalName, string storageKey, string mimeType, long sizeBytes)
    {
        var id = "file-" + Guid.NewGuid().ToString("n");
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        c.Execute(@"
INSERT INTO files (id, original_name, storage_key, mime_type, size_bytes, uploaded_by, created_at)
VALUES (@id, @originalName, @storageKey, @mimeType, @sizeBytes, @userId, @now)",
            new { id, originalName, storageKey, mimeType, sizeBytes, userId, now });
        return c.QueryFirst<FileRow>("SELECT * FROM files WHERE id = @id", new { id });
    }

    public FileRow? GetFile(string id)
    {
        using var c = Conn();
        return c.QueryFirstOrDefault<FileRow>("SELECT * FROM files WHERE id = @id", new { id });
    }

    public List<EmployeeFileDto> ListEmployeeFiles(string employeeId, string? category, string downloadBase)
    {
        using var c = Conn();
        var sql = "SELECT * FROM employee_files WHERE employee_id = @employeeId ";
        if (!string.IsNullOrWhiteSpace(category))
            sql += " AND category = @category ";
        sql += " ORDER BY created_at DESC";
        var rows = c.Query<dynamic>(sql, new { employeeId, category }).AsList();
        var list = new List<EmployeeFileDto>();
        foreach (var r in rows)
        {
            var fid = (string?)r.file_id;
            string? dl = null;
            if (!string.IsNullOrEmpty(fid))
                dl = downloadBase.TrimEnd('/') + "/api/v1/files/" + fid + "/download";
            list.Add(new EmployeeFileDto
            {
                Id = r.id,
                EmployeeId = r.employee_id,
                FileId = fid,
                Category = r.category,
                Title = r.title,
                Note = r.note,
                ContractType = r.contract_type,
                StartDate = r.start_date,
                EndDate = r.end_date,
                BaseSalary = r.base_salary,
                FileDownloadUrl = dl,
                CreatedAt = r.created_at,
                UpdatedAt = r.updated_at
            });
        }
        return list;
    }

    public EmployeeFileDto CreateEmployeeFile(string employeeId, EmployeeFileCreateRequest body)
    {
        var id = "f-" + Guid.NewGuid().ToString("n")[..10];
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        c.Execute(@"
INSERT INTO employee_files (id, employee_id, file_id, category, title, note, contract_type, start_date, end_date, base_salary, created_at, updated_at)
VALUES (@id, @employeeId, @fileId, @category, @title, @note, @contractType, @startDate, @endDate, @baseSalary, @now, @now)",
            new
            {
                id,
                employeeId,
                fileId = body.FileId,
                body.Category,
                title = body.Title,
                note = body.Note,
                contractType = body.ContractType,
                startDate = body.StartDate,
                endDate = body.EndDate,
                baseSalary = body.BaseSalary,
                now
            });
        return c.QueryFirst<EmployeeFileDto>(@"
SELECT ef.id AS Id, ef.employee_id AS EmployeeId, ef.file_id AS FileId, ef.category AS Category,
ef.title AS Title, ef.note AS Note, ef.contract_type AS ContractType, ef.start_date AS StartDate, ef.end_date AS EndDate,
ef.base_salary AS BaseSalary, ef.created_at AS CreatedAt, ef.updated_at AS UpdatedAt
FROM employee_files ef WHERE ef.id = @id", new { id });
    }

    public EmployeeFileDto? PatchEmployeeFile(string employeeId, string fid, JsonElement root)
    {
        using var c = Conn();
        var now = DateTime.UtcNow.ToString("o");
        var sets = new List<string>();
        var p = new DynamicParameters();
        p.Add("fid", fid);
        p.Add("employeeId", employeeId);
        p.Add("now", now);
        void AddStr(string jsonName, string col)
        {
            if (!root.TryGetProperty(jsonName, out var el)) return;
            sets.Add($"{col} = @{jsonName}");
            p.Add(jsonName, el.ValueKind == JsonValueKind.Null ? null : el.GetString());
        }
        AddStr("title", "title");
        AddStr("note", "note");
        AddStr("fileId", "file_id");
        AddStr("contractType", "contract_type");
        AddStr("startDate", "start_date");
        AddStr("endDate", "end_date");
        AddStr("category", "category");
        if (root.TryGetProperty("baseSalary", out var bs))
        {
            sets.Add("base_salary = @baseSalary");
            p.Add("baseSalary", bs.ValueKind == JsonValueKind.Null ? null : bs.ValueKind == JsonValueKind.Number ? bs.GetRawText() : bs.GetString());
        }
        if (sets.Count == 0) return GetEmployeeFileRaw(c, employeeId, fid);
        sets.Add("updated_at = @now");
        c.Execute($"UPDATE employee_files SET {string.Join(", ", sets)} WHERE id = @fid AND employee_id = @employeeId", p);
        return GetEmployeeFileRaw(c, employeeId, fid);
    }

    private static EmployeeFileDto? GetEmployeeFileRaw(IDbConnection c, string employeeId, string fid)
    {
        return c.QueryFirstOrDefault<EmployeeFileDto>(@"
SELECT id AS Id, employee_id AS EmployeeId, file_id AS FileId, category AS Category,
title AS Title, note AS Note, contract_type AS ContractType, start_date AS StartDate, end_date AS EndDate,
base_salary AS BaseSalary, created_at AS CreatedAt, updated_at AS UpdatedAt
FROM employee_files WHERE id = @fid AND employee_id = @employeeId", new { fid, employeeId });
    }

    public bool DeleteEmployeeFile(string employeeId, string fid)
    {
        using var c = Conn();
        return c.Execute("DELETE FROM employee_files WHERE id = @fid AND employee_id = @employeeId", new { fid, employeeId }) > 0;
    }

    public PagedResult<ContractListItemDto> ListContracts(string? employeeId, string? from, string? to, int page, int pageSize, string downloadBase)
    {
        var (skip, take, p, ps) = Page(page, pageSize);
        using var c = Conn();
        var where = " WHERE ef.category = 'contract' ";
        if (!string.IsNullOrWhiteSpace(employeeId))
            where += " AND ef.employee_id = @employeeId ";
        if (!string.IsNullOrWhiteSpace(from))
            where += " AND (ef.start_date IS NULL OR ef.start_date >= @from) ";
        if (!string.IsNullOrWhiteSpace(to))
            where += " AND (ef.start_date IS NULL OR ef.start_date <= @to) ";

        var total = c.ExecuteScalar<int>($@"SELECT COUNT(*) FROM employee_files ef {where}", new { employeeId, from, to });

        var rows = c.Query<ContractJoinRow>($@"
SELECT ef.id AS Id, ef.employee_id AS EmployeeId, ef.file_id AS FileId, ef.category AS Category, ef.title AS Title, ef.note AS Note,
ef.contract_type AS ContractType, ef.start_date AS StartDate, ef.end_date AS EndDate, ef.base_salary AS BaseSalary, ef.created_at AS CreatedAt, ef.updated_at AS UpdatedAt,
e.full_name AS EmployeeName
FROM employee_files ef
JOIN employees e ON e.id = ef.employee_id
{where}
ORDER BY ef.start_date DESC
LIMIT @take OFFSET @skip", new { employeeId, from, to, take, skip }).AsList();

        var data = rows.Select(r => MapContract(r, downloadBase)).ToList();
        return new PagedResult<ContractListItemDto>
        {
            Data = data,
            Meta = new PageMeta { Page = p, PageSize = ps, TotalItems = total, TotalPages = Math.Max(1, (int)Math.Ceiling(total / (double)ps)) }
        };
    }

    public List<ContractListItemDto> ListContractsForEmployee(string employeeId, string downloadBase)
    {
        using var c = Conn();
        var rows = c.Query<ContractJoinRow>(@"
SELECT ef.id AS Id, ef.employee_id AS EmployeeId, ef.file_id AS FileId, ef.category AS Category, ef.title AS Title, ef.note AS Note,
ef.contract_type AS ContractType, ef.start_date AS StartDate, ef.end_date AS EndDate, ef.base_salary AS BaseSalary, ef.created_at AS CreatedAt, ef.updated_at AS UpdatedAt,
e.full_name AS EmployeeName
FROM employee_files ef
JOIN employees e ON e.id = ef.employee_id
WHERE ef.category = 'contract' AND ef.employee_id = @employeeId
ORDER BY ef.start_date DESC", new { employeeId }).AsList();
        return rows.Select(r => MapContract(r, downloadBase)).ToList();
    }

    private static ContractListItemDto MapContract(ContractJoinRow r, string downloadBase)
    {
        string? dl = null;
        if (!string.IsNullOrEmpty(r.FileId))
            dl = downloadBase.TrimEnd('/') + "/api/v1/files/" + r.FileId + "/download";
        return new ContractListItemDto
        {
            Id = r.Id,
            EmployeeId = r.EmployeeId,
            EmployeeName = r.EmployeeName,
            Category = r.Category,
            Title = r.Title,
            ContractType = r.ContractType,
            StartDate = r.StartDate,
            EndDate = r.EndDate,
            BaseSalary = r.BaseSalary,
            FileId = r.FileId,
            FileDownloadUrl = dl,
            Note = r.Note,
            CreatedAt = r.CreatedAt,
            UpdatedAt = r.UpdatedAt
        };
    }

    public AttendanceRecordDto? GetAttendanceToday(string employeeId)
    {
        var wd = VietnamTime.TodayYmd();
        using var c = Conn();
        return c.QueryFirstOrDefault<AttendanceRecordDto>(
            "SELECT * FROM attendance_records WHERE employee_id = @employeeId AND work_date = @wd",
            new { employeeId, wd });
    }

    public List<AttendanceRecordDto> GetAttendanceMe(string employeeId, string? from, string? to)
    {
        using var c = Conn();
        var sql = "SELECT * FROM attendance_records WHERE employee_id = @employeeId ";
        if (!string.IsNullOrWhiteSpace(from)) sql += " AND work_date >= @from ";
        if (!string.IsNullOrWhiteSpace(to)) sql += " AND work_date <= @to ";
        sql += " ORDER BY work_date DESC";
        return c.Query<AttendanceRecordDto>(sql, new { employeeId, from, to }).AsList();
    }

    public (AttendanceRecordDto? data, string? error) CheckIn(string employeeId, string? note)
    {
        var wd = VietnamTime.TodayYmd();
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        var rec = c.QueryFirstOrDefault<AttendanceRecordDto>(
            "SELECT * FROM attendance_records WHERE employee_id = @employeeId AND work_date = @wd",
            new { employeeId, wd });
        if (rec != null && !string.IsNullOrEmpty(rec.CheckInAt))
            return (null, "Bạn đã chấm vào ca hôm nay.");
        var id = "att-" + Guid.NewGuid().ToString("n")[..10];
        if (rec == null)
        {
            c.Execute(@"
INSERT INTO attendance_records (id, employee_id, work_date, check_in_at, check_out_at, note, created_at, updated_at)
VALUES (@id, @employeeId, @wd, @now, NULL, @note, @now, @now)",
                new { id, employeeId, wd, now, note });
        }
        else
        {
            c.Execute(@"
UPDATE attendance_records SET check_in_at = @now, note = COALESCE(@note, note), updated_at = @now
WHERE id = @id", new { id = rec.Id, now, note });
            id = rec.Id;
        }
        return (c.QueryFirst<AttendanceRecordDto>("SELECT * FROM attendance_records WHERE id = @id", new { id }), null);
    }

    public (AttendanceRecordDto? data, string? error) CheckOut(string employeeId)
    {
        var wd = VietnamTime.TodayYmd();
        var now = DateTime.UtcNow.ToString("o");
        using var c = Conn();
        var rec = c.QueryFirstOrDefault<AttendanceRecordDto>(
            "SELECT * FROM attendance_records WHERE employee_id = @employeeId AND work_date = @wd",
            new { employeeId, wd });
        if (rec == null || string.IsNullOrEmpty(rec.CheckInAt))
            return (null, "Chưa có giờ vào ca.");
        if (!string.IsNullOrEmpty(rec.CheckOutAt))
            return (null, "Bạn đã chấm ra ca hôm nay.");
        c.Execute("UPDATE attendance_records SET check_out_at = @now, updated_at = @now WHERE id = @id", new { id = rec.Id, now });
        return (c.QueryFirst<AttendanceRecordDto>("SELECT * FROM attendance_records WHERE id = @id", new { id = rec.Id }), null);
    }

    public List<AttendanceOverviewRowDto> ListAttendanceOverview(string? departmentId, string? employeeId, string? from, string? to)
    {
        using var c = Conn();
        var sql = @"
SELECT a.id AS Id, a.employee_id AS EmployeeId, e.full_name AS EmployeeName, d.name AS DepartmentName,
a.work_date AS WorkDate, a.check_in_at AS CheckInAt, a.check_out_at AS CheckOutAt, a.note AS Note
FROM attendance_records a
JOIN employees e ON e.id = a.employee_id
JOIN departments d ON d.id = e.department_id
WHERE 1=1 ";
        if (!string.IsNullOrWhiteSpace(employeeId))
            sql += " AND a.employee_id = @employeeId ";
        if (!string.IsNullOrWhiteSpace(departmentId))
            sql += " AND e.department_id = @departmentId ";
        if (!string.IsNullOrWhiteSpace(from))
            sql += " AND a.work_date >= @from ";
        if (!string.IsNullOrWhiteSpace(to))
            sql += " AND a.work_date <= @to ";
        sql += " ORDER BY a.work_date DESC, e.full_name";
        return c.Query<AttendanceOverviewRowDto>(sql, new { departmentId, employeeId, from, to }).AsList();
    }

    public List<string> PayrollPeriodCodes()
    {
        using var c = Conn();
        return c.Query<string>("SELECT DISTINCT period_code FROM payroll_entries ORDER BY period_code DESC").AsList();
    }

    public PagedResult<PayrollEntryDto> ListPayrollEntries(string? periodCode, string? employeeId, int page, int pageSize)
    {
        var (skip, take, p, ps) = Page(page, pageSize);
        using var c = Conn();
        var where = " WHERE 1=1 ";
        if (!string.IsNullOrWhiteSpace(periodCode))
            where += " AND p.period_code = @periodCode ";
        if (!string.IsNullOrWhiteSpace(employeeId))
            where += " AND p.employee_id = @employeeId ";

        var total = c.ExecuteScalar<int>($"SELECT COUNT(*) FROM payroll_entries p {where}", new { periodCode, employeeId });
        var sql = $@"
SELECT p.id AS Id, p.employee_id AS EmployeeId, e.full_name AS EmployeeName, p.period_code AS PeriodCode,
p.pay_date AS PayDate, p.base_salary AS BaseSalary, p.allowance AS Allowance, p.bonus AS Bonus,
p.penalty AS Penalty, p.deduction AS Deduction, p.net_salary AS NetSalary, p.note AS Note,
p.is_locked AS IsLocked, p.created_at AS CreatedAt, p.updated_at AS UpdatedAt
FROM payroll_entries p
JOIN employees e ON e.id = p.employee_id
{where}
ORDER BY e.full_name
LIMIT @take OFFSET @skip";
        var data = c.Query<PayrollEntryDto>(sql, new { periodCode, employeeId, take, skip }).AsList();
        return new PagedResult<PayrollEntryDto>
        {
            Data = data,
            Meta = new PageMeta { Page = p, PageSize = ps, TotalItems = total, TotalPages = Math.Max(1, (int)Math.Ceiling(total / (double)ps)) }
        };
    }

    public PayrollEntryDto? GetPayrollMe(string employeeId, string? periodCode)
    {
        using var c = Conn();
        if (!string.IsNullOrWhiteSpace(periodCode))
        {
            return c.QueryFirstOrDefault<PayrollEntryDto>(@"
SELECT p.id AS Id, p.employee_id AS EmployeeId, e.full_name AS EmployeeName, p.period_code AS PeriodCode,
p.pay_date AS PayDate, p.base_salary AS BaseSalary, p.allowance AS Allowance, p.bonus AS Bonus,
p.penalty AS Penalty, p.deduction AS Deduction, p.net_salary AS NetSalary, p.note AS Note,
p.is_locked AS IsLocked, p.created_at AS CreatedAt, p.updated_at AS UpdatedAt
FROM payroll_entries p JOIN employees e ON e.id = p.employee_id
WHERE p.employee_id = @employeeId AND p.period_code = @periodCode", new { employeeId, periodCode });
        }
        return c.QueryFirstOrDefault<PayrollEntryDto>(@"
SELECT p.id AS Id, p.employee_id AS EmployeeId, e.full_name AS EmployeeName, p.period_code AS PeriodCode,
p.pay_date AS PayDate, p.base_salary AS BaseSalary, p.allowance AS Allowance, p.bonus AS Bonus,
p.penalty AS Penalty, p.deduction AS Deduction, p.net_salary AS NetSalary, p.note AS Note,
p.is_locked AS IsLocked, p.created_at AS CreatedAt, p.updated_at AS UpdatedAt
FROM payroll_entries p JOIN employees e ON e.id = p.employee_id
WHERE p.employee_id = @employeeId
ORDER BY p.period_code DESC LIMIT 1", new { employeeId });
    }

    public (PayrollEntryDto? data, string? error) CreatePayrollEntry(PayrollCreateRequest body)
    {
        if (GetEmployeeDto(body.EmployeeId) == null)
            return (null, "Nhân viên không tồn tại");
        using var c = Conn();
        var dup = c.ExecuteScalar<int>(
            "SELECT COUNT(*) FROM payroll_entries WHERE employee_id = @eid AND period_code = @pc",
            new { eid = body.EmployeeId, pc = body.PeriodCode });
        if (dup > 0)
            return (null, "Đã có bản ghi lương cho kỳ này.");
        var id = "pay-" + Guid.NewGuid().ToString("n")[..10];
        var now = DateTime.UtcNow.ToString("o");
        var bs = body.BaseSalary;
        var al = body.Allowance ?? "0";
        var bo = body.Bonus ?? "0";
        var pe = body.Penalty ?? "0";
        var de = body.Deduction ?? "0";
        var net = CalcNet(bs, al, bo, pe, de);
        var empName = c.ExecuteScalar<string>("SELECT full_name FROM employees WHERE id = @id", new { id = body.EmployeeId }) ?? "";
        c.Execute(@"
INSERT INTO payroll_entries (id, employee_id, period_code, pay_date, base_salary, allowance, bonus, penalty, deduction, net_salary, note, is_locked, created_at, updated_at)
VALUES (@id, @employeeId, @periodCode, @payDate, @bs, @al, @bo, @pe, @de, @net, @note, 0, @now, @now)",
            new
            {
                id,
                employeeId = body.EmployeeId,
                periodCode = body.PeriodCode,
                payDate = body.PayDate,
                bs, al, bo, pe, de,
                net,
                note = body.Note,
                now
            });
        return (new PayrollEntryDto
        {
            Id = id,
            EmployeeId = body.EmployeeId,
            EmployeeName = empName,
            PeriodCode = body.PeriodCode,
            PayDate = body.PayDate,
            BaseSalary = bs,
            Allowance = al,
            Bonus = bo,
            Penalty = pe,
            Deduction = de,
            NetSalary = net,
            Note = body.Note,
            IsLocked = false,
            CreatedAt = now,
            UpdatedAt = now
        }, null);
    }

    public (PayrollEntryDto? data, string? error) PatchPayrollEntry(string id, PayrollPatchRequest body)
    {
        using var c = Conn();
        var row = c.QueryFirstOrDefault<dynamic>("SELECT * FROM payroll_entries WHERE id = @id", new { id });
        if (row == null) return (null, "Không tìm thấy");
        if (row.is_locked == 1) return (null, "Bản ghi đã khóa, không sửa được.");
        var bs = body.BaseSalary ?? (string)row.base_salary;
        var al = body.Allowance ?? (string)row.allowance;
        var bo = body.Bonus ?? (string)row.bonus;
        var pe = body.Penalty ?? (string)row.penalty;
        var de = body.Deduction ?? (string)row.deduction;
        var net = CalcNet(bs, al, bo, pe, de);
        var now = DateTime.UtcNow.ToString("o");
        c.Execute(@"
UPDATE payroll_entries SET
pay_date = COALESCE(@payDate, pay_date),
base_salary = COALESCE(@baseSalary, base_salary),
allowance = COALESCE(@allowance, allowance),
bonus = COALESCE(@bonus, bonus),
penalty = COALESCE(@penalty, penalty),
deduction = COALESCE(@deduction, deduction),
net_salary = @net,
note = COALESCE(@note, note),
updated_at = @now
WHERE id = @id",
            new
            {
                id,
                payDate = body.PayDate,
                baseSalary = body.BaseSalary,
                allowance = body.Allowance,
                bonus = body.Bonus,
                penalty = body.Penalty,
                deduction = body.Deduction,
                note = body.Note,
                net,
                now
            });
        return (c.QueryFirst<PayrollEntryDto>(@"
SELECT p.id AS Id, p.employee_id AS EmployeeId, e.full_name AS EmployeeName, p.period_code AS PeriodCode,
p.pay_date AS PayDate, p.base_salary AS BaseSalary, p.allowance AS Allowance, p.bonus AS Bonus,
p.penalty AS Penalty, p.deduction AS Deduction, p.net_salary AS NetSalary, p.note AS Note,
p.is_locked AS IsLocked, p.created_at AS CreatedAt, p.updated_at AS UpdatedAt
FROM payroll_entries p JOIN employees e ON e.id = p.employee_id WHERE p.id = @id", new { id }), null);
    }

    public (PayrollEntryDto? data, string? error) LockPayrollEntry(string id)
    {
        using var c = Conn();
        var n = c.Execute("UPDATE payroll_entries SET is_locked = 1, updated_at = @now WHERE id = @id",
            new { id, now = DateTime.UtcNow.ToString("o") });
        if (n == 0) return (null, "Không tìm thấy");
        return (c.QueryFirst<PayrollEntryDto>(@"
SELECT p.id AS Id, p.employee_id AS EmployeeId, e.full_name AS EmployeeName, p.period_code AS PeriodCode,
p.pay_date AS PayDate, p.base_salary AS BaseSalary, p.allowance AS Allowance, p.bonus AS Bonus,
p.penalty AS Penalty, p.deduction AS Deduction, p.net_salary AS NetSalary, p.note AS Note,
p.is_locked AS IsLocked, p.created_at AS CreatedAt, p.updated_at AS UpdatedAt
FROM payroll_entries p JOIN employees e ON e.id = p.employee_id WHERE p.id = @id", new { id }), null);
    }

    private static string CalcNet(string bs, string al, string bo, string pe, string de)
    {
        static decimal P(string s) => decimal.TryParse(s, NumberStyles.Any, CultureInfo.InvariantCulture, out var x) ? x : 0;
        var n = P(bs) + P(al) + P(bo) - P(pe) - P(de);
        return n.ToString(CultureInfo.InvariantCulture);
    }

    public List<HeadcountRowDto> ReportsHeadcount()
    {
        using var c = Conn();
        return c.Query<HeadcountRowDto>(@"
SELECT d.name AS DepartmentName, COUNT(*) AS Count
FROM employees e JOIN departments d ON d.id = e.department_id
WHERE e.status = 'active'
GROUP BY d.id, d.name
ORDER BY d.name").AsList();
    }

    public List<ContractListItemDto> ReportsContractExpiring(int days, string downloadBase)
    {
        var limit = DateTime.UtcNow.AddDays(days).ToString("yyyy-MM-dd");
        var today = VietnamTime.TodayYmd();
        using var c = Conn();
        var rows = c.Query<ContractJoinRow>(@"
SELECT ef.id AS Id, ef.employee_id AS EmployeeId, ef.file_id AS FileId, ef.category AS Category, ef.title AS Title, ef.note AS Note,
ef.contract_type AS ContractType, ef.start_date AS StartDate, ef.end_date AS EndDate, ef.base_salary AS BaseSalary, ef.created_at AS CreatedAt, ef.updated_at AS UpdatedAt,
e.full_name AS EmployeeName
FROM employee_files ef
JOIN employees e ON e.id = ef.employee_id
WHERE ef.category = 'contract' AND ef.end_date IS NOT NULL
AND ef.end_date >= @today AND ef.end_date <= @limit
ORDER BY ef.end_date", new { today, limit }).AsList();
        return rows.Select(r => MapContract(r, downloadBase)).ToList();
    }
}
