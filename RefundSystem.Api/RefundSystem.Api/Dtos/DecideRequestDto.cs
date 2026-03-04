namespace RefundSystem.Api.Dtos;

public class DecideRequestDto
{
    public string Decision { get; set; } = null!;

    public decimal? ApproveAmount { get; set; }
}