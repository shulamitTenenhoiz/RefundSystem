namespace RefundSystem.Api.SpModels;

public sealed class RegisterCitizenAndSubmitRow
{
    public int CitizenId { get; set; }
    public int RequestId { get; set; }
    public string NationalId { get; set; } = "";
    public string FullName { get; set; } = "";
    public int TaxYear { get; set; }
    public string Status { get; set; } = "";
}