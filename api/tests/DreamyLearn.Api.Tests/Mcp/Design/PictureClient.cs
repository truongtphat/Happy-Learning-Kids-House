using System.Net.Http.Json;
using DreamyLearn.Api.Features.Media.Uploads;
using DreamyLearn.Api.Tests.Media.Pictures;
using Microsoft.AspNetCore.Mvc.Testing;
using ModelContextProtocol.Client;

namespace DreamyLearn.Api.Tests.Mcp.Design;

/// <summary>Uploads as an AI tool does: it asks for an address, then its own program sends the file.</summary>
public static class PictureClient
{
    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public static object Request(string use = "Lesson", string name = "Red boat") =>
        new { name, use, source = "Drawn for DreamyLearn", tool = "Test Painter" };

    public static async Task<string> AddressAsync(this McpClient tool, string use = "Lesson", string name = "Red boat") =>
        new Uri((await tool.AskAsync("start_picture_upload", Request(use, name))).GetProperty("address").GetString()!).AbsolutePath;

    public static async Task<HttpResponseMessage> SendAsync(this McpTestHost host, string address, byte[] file)
    {
        using var client = host.App.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });
        using var content = new ByteArrayContent(file);
        return await client.PutAsync(new Uri(address, UriKind.Relative), content, Token);
    }

    public static async Task<string> UploadAsync(this McpTestHost host, McpClient tool, string use = "Lesson", string name = "Red boat")
    {
        using var response = await host.SendAsync(await tool.AddressAsync(use, name), PictureSamples.Figure());
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<UploadedPicture>(Token))!.File;
    }
}
