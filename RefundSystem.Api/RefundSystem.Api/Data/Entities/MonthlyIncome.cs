namespace RefundSystem.Api.Data.Entities;

public class MonthlyIncome
{
    public int MonthlyIncomeId { get; set; }
    public int CitizenId { get; set; }
    public int TaxYear { get; set; }
    public byte TaxMonth { get; set; }
    public decimal Amount { get; set; }
    public DateTime CreatedAt { get; set; }

    public Citizen Citizen { get; set; } = null!;
}