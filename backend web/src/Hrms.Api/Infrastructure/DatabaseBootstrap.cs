using System.Data;
using Dapper;

namespace Hrms.Api.Infrastructure;

public static class DatabaseBootstrap
{
    public static void EnsureCreated(ISqliteConnectionFactory factory, IWebHostEnvironment env, ILogger logger)
    {
        var dir = Path.Combine(env.ContentRootPath, "App_Data");
        Directory.CreateDirectory(dir);

        using var conn = factory.CreateConnection();
        var schemaPath = Path.Combine(env.ContentRootPath, "Data", "schema.sql");
        if (!File.Exists(schemaPath))
        {
            logger.LogWarning("schema.sql not found at {Path}", schemaPath);
            return;
        }

        var sql = File.ReadAllText(schemaPath);
        conn.Execute(sql);

        var count = Convert.ToInt32(conn.ExecuteScalar<long>("SELECT COUNT(*) FROM users"));
        if (count > 0)
            return;

        logger.LogInformation("Seeding initial HRMS data...");
        Seed(conn, logger);
    }

    private static void Seed(IDbConnection conn, ILogger logger)
    {
        var now = DateTime.UtcNow.ToString("o");
        var hashMgr = BCrypt.Net.BCrypt.HashPassword("demo");
        var hashStf = BCrypt.Net.BCrypt.HashPassword("demo");

        conn.Execute(@"
INSERT INTO departments (id, code, name, description, is_active, created_at, updated_at) VALUES
('d-hr','HR','Nhân sự','Phòng nhân sự',1,@now,@now),
('d-it','IT','Công nghệ thông tin','Phát triển & vận hành hệ thống',1,@now,@now),
('d-sale','SALE','Kinh doanh',NULL,1,@now,@now);

INSERT INTO job_positions (id, code, name, level, is_active, created_at, updated_at) VALUES
('p-mgr','MGR','Trưởng phòng',3,1,@now,@now),
('p-dev','DEV','Lập trình viên',2,1,@now,@now),
('p-hr','HR_STF','Chuyên viên nhân sự',2,1,@now,@now);

INSERT INTO employees (id, employee_code, full_name, avatar_file_id, avatar_url, date_of_birth, gender, national_id, phone, email_personal, address, department_id, job_position_id, hire_date, status, created_at, updated_at) VALUES
('e-mgr-1','NV001','Trần Quản Lý',NULL,NULL,'1985-03-15','male','079085001234','0901000001','tran.ql@gmail.com','Hà Nội','d-hr','p-mgr','2020-01-01','active',@now,@now),
('e-stf-1','NV042','Lê Nhân Viên',NULL,NULL,'1996-08-20','male','079096004567','0902000042','le.nv@gmail.com','TP.HCM','d-it','p-dev','2022-06-01','active',@now,@now),
('e-hr-2','NV015','Phạm Thị Hương',NULL,NULL,'1992-11-01','female','079092001111','0903000015',NULL,'Đà Nẵng','d-hr','p-hr','2021-03-10','active',@now,@now);

INSERT INTO users (id, email, password_hash, employee_id, role, is_active, created_at, updated_at) VALUES
('u-mgr-1','manager@congty.vn',@hashMgr,'e-mgr-1','manager',1,@now,@now),
('u-stf-1','nhanvien@congty.vn',@hashStf,'e-stf-1','staff',1,@now,@now);
", new { now, hashMgr, hashStf });

        conn.Execute(@"
INSERT INTO employee_qualifications (id, employee_id, kind, title, detail, sort_order, created_at) VALUES
('q-1','e-stf-1','education','Đại học Bách Khoa','Cử nhân CNTT, 2019',0,@now),
('q-2','e-stf-1','skill','C# / .NET','Thành thạo',1,@now);

INSERT INTO employee_files (id, employee_id, file_id, category, title, note, contract_type, start_date, end_date, base_salary, created_at, updated_at) VALUES
('f-c1','e-stf-1',NULL,'contract','HĐLĐ chính thức',NULL,'official','2024-01-01',NULL,'18000000',@now,@now);

INSERT INTO payroll_entries (id, employee_id, period_code, pay_date, base_salary, allowance, bonus, penalty, deduction, net_salary, note, is_locked, created_at, updated_at) VALUES
('pay-1','e-stf-1','2026-03',NULL,'18000000','500000','0','0','1500000','17000000','Đủ công',1,@now,@now),
('pay-2','e-mgr-1','2026-03',NULL,'25000000','1000000','0','0','2000000','24000000',NULL,1,@now,@now);
", new { now });

        logger.LogInformation("Seed completed (demo users: manager@congty.vn / nhanvien@congty.vn — password: demo).");
    }
}
