namespace RefundSystem.Api.Dtos;

public sealed class CreateRefundRequestDto
{
    public string NationalId { get; set; } = null!;
    public int TaxYear { get; set; }
}