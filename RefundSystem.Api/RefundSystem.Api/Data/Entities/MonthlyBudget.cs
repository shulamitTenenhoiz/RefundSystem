namespace RefundSystem.Api.Data.Entities;

public class MonthlyBudget
{
    public DateTime BudgetMonth { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal UsedAmount { get; set; }
    public DateTime UpdatedAt { get; set; }
}