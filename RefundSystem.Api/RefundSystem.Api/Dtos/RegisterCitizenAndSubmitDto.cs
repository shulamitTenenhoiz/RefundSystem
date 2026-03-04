namespace RefundSystem.Api.Dtos;

public sealed class RegisterCitizenAndSubmitDto
{
    public string NationalId { get; set; } = "";
    public string FullName { get; set; } = "";
    public int TaxYear { get; set; }
    public List<IncomeInputDto> MonthlyIncomes { get; set; } = new();

    public sealed class IncomeInputDto
    {
        public int TaxMonth { get; set; }
        public decimal Amount { get; set; }
    }
}