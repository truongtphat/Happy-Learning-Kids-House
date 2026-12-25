using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.StaffAuth;

// The password comes from the environment so it never reaches shell history or the process list.
public static class CreateStaffCommand
{
    public const string Name = "create-staff";
    public const string PasswordVariable = "STAFF_PASSWORD";

    private const int MinPasswordLength = 14;

    public static async Task<int> RunAsync(IServiceProvider services, string email, string role)
    {
        if (!Enum.TryParse<StaffRole>(role, ignoreCase: true, out var staffRole) || !StaffPolicies.Allows(staffRole, StaffPolicies.StaffOnly))
        {
            Console.Error.WriteLine("Role must be admin, author or reviewer.");
            return 1;
        }

        var normalizedEmail = AuthRequestValidator.NormalizeEmail(email);
        if (!StaffAuthRequestValidator.IsValidEmail(normalizedEmail))
        {
            Console.Error.WriteLine("Email is not valid.");
            return 1;
        }

        var password = Environment.GetEnvironmentVariable(PasswordVariable);
        if (string.IsNullOrEmpty(password) || password.Length < MinPasswordLength)
        {
            Console.Error.WriteLine($"{PasswordVariable} must be set to at least {MinPasswordLength} characters.");
            return 1;
        }

        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        if (await db.StaffUsers.AnyAsync(user => user.Email == normalizedEmail))
        {
            Console.Error.WriteLine("A staff account with that email already exists.");
            return 1;
        }

        var passwordHasher = scope.ServiceProvider.GetRequiredService<PasswordHasher<StaffUser>>();
        var staff = new StaffUser
        {
            Id = Guid.NewGuid(),
            Email = normalizedEmail,
            PasswordHash = string.Empty,
            Role = staffRole,
        };
        staff.PasswordHash = passwordHasher.HashPassword(staff, password);
        db.StaffUsers.Add(staff);
        await db.SaveChangesAsync();

        Console.WriteLine($"Created staff {AccountClaims.ValueOf(staffRole)}");
        return 0;
    }
}
