namespace RefundSystem.Api.Data.Entities;

public class RefundRequest
{
    public int RequestId { get; set; }
    public int CitizenId { get; set; }
    public int TaxYear { get; set; }
    public string Status { get; set; } = null!;
    public decimal? CalculatedAmount { get; set; }
    public decimal? ApprovedAmount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? DecidedAt { get; set; }

    public Citizen Citizen { get; set; } = null!;
}