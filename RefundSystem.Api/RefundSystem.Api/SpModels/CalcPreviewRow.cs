namespace RefundSystem.Api.SpModels;

public class CalcPreviewRow
{
    public int RequestId { get; set; }
    public int CitizenId { get; set; }
    public int TaxYear { get; set; }

    public int IncomeMonthsCount { get; set; }
    public decimal AvgIncome { get; set; }
    public decimal CalculatedAmount { get; set; }

    public DateTime BudgetMonth { get; set; }
    public decimal BudgetTotal { get; set; }
    public decimal BudgetUsed { get; set; }
    public decimal BudgetAvailable { get; set; }
}