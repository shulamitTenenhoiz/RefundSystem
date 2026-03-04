namespace RefundSystem.Api.SpModels;

public sealed class CreateRequestRow
{
    public int RequestId { get; set; }
    public int CitizenId { get; set; }
    public int TaxYear { get; set; }
    public string Status { get; set; } = "";
}