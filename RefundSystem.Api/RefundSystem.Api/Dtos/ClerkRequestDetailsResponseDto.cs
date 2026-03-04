namespace RefundSystem.Api.Dtos;

public sealed class ClerkRequestDetailsResponseDto
{
    public CitizenDto Citizen { get; set; } = new();
    public CurrentRequestDto CurrentRequest { get; set; } = new();
    public List<IncomeRowDto> Incomes { get; set; } = new();
    public List<RequestHistoryRowDto> RequestsHistory { get; set; } = new();

    public sealed class CitizenDto
    {
        public int CitizenId { get; set; }
        public string NationalId { get; set; } = "";
        public string FullName { get; set; } = "";
    }

    public sealed class CurrentRequestDto
    {
        public int RequestId { get; set; }
        public int TaxYear { get; set; }
        public string Status { get; set; } = "";
        public decimal? CalculatedAmount { get; set; }
        public decimal? ApprovedAmount { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? DecidedAt { get; set; }
    }

    public sealed class IncomeRowDto
    {
        public int TaxYear { get; set; }
        public int TaxMonth { get; set; }
        public decimal Amount { get; set; }
    }

    public sealed class RequestHistoryRowDto
    {
        public int RequestId { get; set; }
        public int TaxYear { get; set; }
        public string Status { get; set; } = "";
        public decimal? CalculatedAmount { get; set; }
        public decimal? ApprovedAmount { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? DecidedAt { get; set; }
    }
}