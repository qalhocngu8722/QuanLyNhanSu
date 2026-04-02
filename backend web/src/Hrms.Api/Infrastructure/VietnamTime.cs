namespace Hrms.Api.Infrastructure;

public static class VietnamTime
{
    public static string TodayYmd()
    {
        try
        {
            var id = OperatingSystem.IsWindows() ? "SE Asia Standard Time" : "Asia/Ho_Chi_Minh";
            var tz = TimeZoneInfo.FindSystemTimeZoneById(id);
            var local = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
            return local.ToString("yyyy-MM-dd");
        }
        catch
        {
            return DateTime.UtcNow.AddHours(7).ToString("yyyy-MM-dd");
        }
    }
}
