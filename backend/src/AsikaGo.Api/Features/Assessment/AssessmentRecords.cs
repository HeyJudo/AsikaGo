using System.ComponentModel.DataAnnotations;
using AsikaGo.Api.Data.Entities;

namespace AsikaGo.Api.Features.Assessment;

public sealed record AssessmentOptionsResponse(
    IReadOnlyList<CategoryOption> Categories,
    IReadOnlyList<string> BusinessTypes,
    IReadOnlyList<string> RegistrationStatuses);

public sealed record CategoryOption(Guid Id, string Name, string? Description);

public sealed record SaveBusinessProfileRequest(
    [MaxLength(100)] string? BusinessName,
    [Required] string BusinessType,
    [Required] Guid CategoryId,
    [Required] RegistrationStatus? RegistrationStatus);

public sealed record BusinessProfileResponse(
    Guid Id,
    string? BusinessName,
    string BusinessType,
    Guid CategoryId,
    string CategoryName,
    Guid CityId,
    string CityName,
    RegistrationStatus RegistrationStatus,
    DateTimeOffset CreatedAt,
    string? LogoPreset);

public sealed record SaveLogoRequest(string? LogoPreset);

// D41: the preset logos the frontend ships. The backend only stores one of these names.
public static class BusinessLogos
{
    public static readonly IReadOnlySet<string> Presets = new HashSet<string>
    {
        "food-steaming-bowl", "food-coffee-cup", "food-bakery-cupcake", "food-sizzle-skillet",
        "retail-sari-sari", "retail-shopping-bag", "retail-parcel-box", "retail-market-basket",
        "services-barber", "services-laundry", "services-repair", "services-tailoring",
    };
}