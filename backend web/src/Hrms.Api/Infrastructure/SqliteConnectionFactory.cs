using System.Data;
using Microsoft.Data.Sqlite;

namespace Hrms.Api.Infrastructure;

public interface ISqliteConnectionFactory
{
    IDbConnection CreateConnection();
}

public sealed class SqliteConnectionFactory : ISqliteConnectionFactory
{
    private readonly string _connectionString;

    public SqliteConnectionFactory(IConfiguration configuration, IWebHostEnvironment env)
    {
        var raw = configuration.GetConnectionString("Default") ?? "App_Data/hrms.db";
        var path = Path.IsPathRooted(raw) ? raw : Path.Combine(env.ContentRootPath, raw);
        var dir = Path.GetDirectoryName(path);
        if (!string.IsNullOrEmpty(dir))
            Directory.CreateDirectory(dir);
        var b = new SqliteConnectionStringBuilder { DataSource = path };
        _connectionString = b.ConnectionString;
    }

    public IDbConnection CreateConnection()
    {
        var c = new SqliteConnection(_connectionString);
        c.Open();
        return c;
    }
}
