namespace RefundSystem.Api.Dtos;

public sealed class ClerkPendingRowDto
{
    public int RequestId { get; init; }
    public int CitizenId { get; init; }
    public string NationalId { get; init; } = "";
    public string FullName { get; init; } = "";
    public int TaxYear { get; init; }
    public DateTime CreatedAt { get; init; }
}