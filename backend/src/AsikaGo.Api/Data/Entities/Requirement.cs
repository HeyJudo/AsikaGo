namespace AsikaGo.Api.Data.Entities;

public class Requirement
{
    public Guid Id { get; set; }
    public Guid StepId { get; set; }
    public RegistrationStep? Step { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    // D32: false for items with no paper to photograph, like a fee or "Filipino citizen".
    public bool AllowsPhoto { get; set; } = true;
    // D35: true for items that only apply in some cases, as their text or their step's condition note says.
    // The user may mark these as not applying.
    public bool MayNotApply { get; set; }
    public Guid? SourceId { get; set; }
    public SourceReference? Source { get; set; }
}
