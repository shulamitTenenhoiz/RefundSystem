namespace RefundSystem.Api.Dtos;

public class CitizenViewDto
{
    public string NationalId { get; set; } = null!;
    public string FullName { get; set; } = null!;

    public RequestDto? LatestRequest { get; set; }
    public List<RequestDto> History { get; set; } = new();

    public class RequestDto
    {
        public int RequestId { get; set; }
        public int TaxYear { get; set; }
        public string Status { get; set; } = null!;
        public decimal? CalculatedAmount { get; set; }
        public decimal? ApprovedAmount { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? DecidedAt { get; set; }
    }
}