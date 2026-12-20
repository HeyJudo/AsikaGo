namespace AsikaGo.Api.Features.Roadmap;

// Release 1 (D49): requirements that are the same physical document the user carries.
// Marking one ready marks every requirement with the same key ready. Do not map a requirement
// that only looks similar (for example the owners' IDs and TIN, an authorization letter and ID, or proof of location, where steps accept different papers).
public static class SharedDocuments
{
    public const string ValidGovernmentId = "valid-government-id";
    public const string DtiOrSecCertificate = "dti-or-sec-certificate";
    public const string BarangayBusinessClearance = "barangay-business-clearance";

    public static readonly IReadOnlyDictionary<Guid, string> Keys = new Dictionary<Guid, string>
    {
        // One valid government ID (step 1A), Valid government ID (step 5), Valid government ID (step 10A).
        [Guid.Parse("55555555-5555-5555-5555-00000001a002")] = ValidGovernmentId,
        [Guid.Parse("55555555-5555-5555-5555-000000005001")] = ValidGovernmentId,
        [Guid.Parse("55555555-5555-5555-5555-00000010a002")] = ValidGovernmentId,

        // Copy of your DTI or SEC registration (step 2), DTI or SEC certificate (step 5),
        // DTI Certificate of Business Name Registration (step 10A, "the certificate from Step 1A").
        [Guid.Parse("55555555-5555-5555-5555-000000002002")] = DtiOrSecCertificate,
        [Guid.Parse("55555555-5555-5555-5555-000000005003")] = DtiOrSecCertificate,
        [Guid.Parse("55555555-5555-5555-5555-00000010a003")] = DtiOrSecCertificate,

        // Barangay clearance (step 3, "the one you got in Step 2"), Barangay Business Clearance (step 5).
        [Guid.Parse("55555555-5555-5555-5555-000000003004")] = BarangayBusinessClearance,
        [Guid.Parse("55555555-5555-5555-5555-000000005004")] = BarangayBusinessClearance,
    };

    public static string? KeyOf(Guid requirementId) => Keys.GetValueOrDefault(requirementId);
}
