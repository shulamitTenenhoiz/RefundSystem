namespace RefundSystem.Api.Data.Entities;

public class Citizen
{
    public int CitizenId { get; set; }
    public string NationalId { get; set; } = null!;
    public string FullName { get; set; } = null!;
    public DateTime CreatedAt { get; set; }

    public List<MonthlyIncome> MonthlyIncome { get; set; } = new();
    public List<RefundRequest> RefundRequests { get; set; } = new();
}