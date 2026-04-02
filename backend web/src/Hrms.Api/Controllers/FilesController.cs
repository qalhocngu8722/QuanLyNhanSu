using Hrms.Api.Extensions;
using Hrms.Api.Models;
using Hrms.Api.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/v1/files")]
[Authorize]
public sealed class FilesController : ControllerBase
{
    private readonly HrmsRepository _repo;
    private readonly IWebHostEnvironment _env;

    public FilesController(HrmsRepository repo, IWebHostEnvironment env)
    {
        _repo = repo;
        _env = env;
    }

    [HttpPost("upload")]
    public async Task<ActionResult<FileUploadResponse>> Upload(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new ApiErrorBody { Error = new ApiErrorInner { Message = "Thiếu file (field name: file)." } });
        var uid = Guid.NewGuid().ToString("n");
        var ext = Path.GetExtension(file.FileName);
        if (string.IsNullOrEmpty(ext)) ext = ".bin";
        var storageKey = Path.Combine("uploads", uid + ext).Replace('\\', '/');
        var dir = Path.Combine(_env.ContentRootPath, "App_Data", "uploads");
        Directory.CreateDirectory(dir);
        var physical = Path.Combine(_env.ContentRootPath, "App_Data", storageKey.Replace('/', Path.DirectorySeparatorChar));
        await using (var fs = System.IO.File.Create(physical))
            await file.CopyToAsync(fs);

        var userId = User.UserId();
        if (string.IsNullOrEmpty(userId))
            return Unauthorized();
        var row = _repo.InsertFile(userId, file.FileName, storageKey, file.ContentType ?? "application/octet-stream", file.Length);
        var url = $"{Request.Scheme}://{Request.Host}/api/v1/files/{row.Id}/download";
        return Ok(new FileUploadResponse
        {
            Id = row.Id,
            OriginalName = row.OriginalName,
            MimeType = row.MimeType,
            SizeBytes = row.SizeBytes,
            DownloadUrl = url
        });
    }

    [HttpGet("{id}/download")]
    public IActionResult Download(string id)
    {
        var f = _repo.GetFile(id);
        if (f == null) return NotFound();
        var path = Path.Combine(_env.ContentRootPath, "App_Data", f.StorageKey.Replace('/', Path.DirectorySeparatorChar));
        if (!System.IO.File.Exists(path))
            return NotFound();
        return PhysicalFile(path, f.MimeType, f.OriginalName);
    }
}
