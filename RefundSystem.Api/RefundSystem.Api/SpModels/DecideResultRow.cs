namespace RefundSystem.Api.SpModels;

public sealed class DecideResultRow
{
    public string Result { get; set; } = "";
    public int RequestId { get; set; }
    public decimal? ApprovedAmount { get; set; }
    public DateTime? BudgetMonth { get; set; }
    public decimal? BudgetAvailableAfter { get; set; }
}