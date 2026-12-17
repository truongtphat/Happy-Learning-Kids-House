using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Health;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? (builder.Environment.IsDevelopment()
        ? "Host=localhost;Database=dreamylearn"
        : throw new InvalidOperationException("ConnectionStrings:Default is not configured."));
builder.Services.AddDbContext<DreamyLearnDbContext>(options =>
    options.UseNpgsql(connectionString).UseSnakeCaseNamingConvention());

var app = builder.Build();

// Clients get a ProblemDetails body, never a stack trace.
app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapHealthEndpoints();

app.Run();

public partial class Program;
