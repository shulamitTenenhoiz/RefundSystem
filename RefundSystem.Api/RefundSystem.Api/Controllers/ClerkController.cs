using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using RefundSystem.Api.Data;
using RefundSystem.Api.Dtos;

namespace RefundSystem.Api.Controllers;

[ApiController]
[Route("api/clerk")]
public class ClerkController : ControllerBase
{
    private readonly RefundDbContext _db;
    public ClerkController(RefundDbContext db) => _db = db;

    [HttpGet("requests/pending")]
    public async Task<IActionResult> GetPending()
    {
        var rows = await _db.RefundRequests
            .AsNoTracking()
            .Where(r => r.Status == "Pending")
            .OrderBy(r => r.CreatedAt)
        .Select(r => new ClerkPendingRowDto
        {
            RequestId = r.RequestId,
            TaxYear = r.TaxYear,
            CreatedAt = r.CreatedAt,
            CitizenId = r.CitizenId,
            FullName = r.Citizen.FullName,
            NationalId = r.Citizen.NationalId
        })
            .ToListAsync();

        return Ok(rows);
    }

    [HttpGet("requests/{requestId:int}")]
    public async Task<IActionResult> GetRequestDetails(int requestId)
    {
        var req = await _db.RefundRequests
            .AsNoTracking()
            .Include(r => r.Citizen)
            .FirstOrDefaultAsync(r => r.RequestId == requestId);

        if (req is null) return NotFound();

        var incomesByYear = await _db.MonthlyIncome
            .AsNoTracking()
            .Where(i => i.CitizenId == req.CitizenId)
            .OrderBy(i => i.TaxYear).ThenBy(i => i.TaxMonth)
            .Select(i => new { i.TaxYear, i.TaxMonth, i.Amount })
            .ToListAsync();

        var history = await _db.RefundRequests
            .AsNoTracking()
            .Where(r => r.CitizenId == req.CitizenId)
            .OrderByDescending(r => r.RequestId)
            .Select(r => new
            {
                r.RequestId,
                r.TaxYear,
                r.Status,
                r.CalculatedAmount,
                r.ApprovedAmount,
                r.CreatedAt,
                r.DecidedAt
            })
            .ToListAsync();

        var dto = new ClerkRequestDetailsResponseDto
        {
            Citizen = new ClerkRequestDetailsResponseDto.CitizenDto
            {
                CitizenId = req.Citizen.CitizenId,
                NationalId = req.Citizen.NationalId,
                FullName = req.Citizen.FullName
            },
            CurrentRequest = new ClerkRequestDetailsResponseDto.CurrentRequestDto
            {
                RequestId = req.RequestId,
                TaxYear = req.TaxYear,
                Status = req.Status,
                CalculatedAmount = req.CalculatedAmount,
                ApprovedAmount = req.ApprovedAmount,
                CreatedAt = req.CreatedAt,
                DecidedAt = req.DecidedAt
            },
            Incomes = incomesByYear.Select(i => new ClerkRequestDetailsResponseDto.IncomeRowDto
            {
                TaxYear = i.TaxYear,
                TaxMonth = i.TaxMonth,
                Amount = i.Amount
            }).ToList(),
            RequestsHistory = history.Select(r => new ClerkRequestDetailsResponseDto.RequestHistoryRowDto
            {
                RequestId = r.RequestId,
                TaxYear = r.TaxYear,
                Status = r.Status,
                CalculatedAmount = r.CalculatedAmount,
                ApprovedAmount = r.ApprovedAmount,
                CreatedAt = r.CreatedAt,
                DecidedAt = r.DecidedAt
            }).ToList()
        };

        return Ok(dto);
    }
    [HttpPost("requests/{requestId:int}/calc-preview")]
    public async Task<IActionResult> CalcPreview(int requestId)
    {
        try
        {
            var rows = await _db.CalcPreviewRows
                .FromSqlInterpolated($"EXEC dbo.sp_Refund_CalcPreview @RequestId={requestId}")
                .AsNoTracking()
                .ToListAsync();

            var row = rows.FirstOrDefault();
            if (row is null) return NotFound();

            return Ok(row);
        }
        catch (SqlException ex) when (ex.Number == 50003)
        {
            return Conflict("An approved request already exists for this citizen and tax year.");
        }
        catch (SqlException ex) when (ex.Number == 50004)
        {
            return BadRequest("At least 6 months of income are required for the requested tax year.");
        }
        catch (SqlException ex) when (ex.Number == 50002)
        {
            return BadRequest("Only Pending requests can be calculated.");
        }
        catch (SqlException ex) when (ex.Number == 50001)
        {
            return NotFound("Request not found.");
        }
    }
    [HttpPost("requests/{requestId:int}/decide")]
    public async Task<IActionResult> Decide(int requestId, [FromBody] DecideRequestDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Decision))
            return BadRequest("Decision is required (Approve/Reject).");

        try
        {
            var rows = await _db.DecideResultRows
                .FromSqlInterpolated($@"
                EXEC dbo.sp_Refund_Decide 
                    @RequestId={requestId}, 
                    @Decision={dto.Decision}, 
                    @ApproveAmount={dto.ApproveAmount}")
                .AsNoTracking()
                .ToListAsync();

            var row = rows.FirstOrDefault();

            if (row is null) return StatusCode(500, "Decide did not return a result row.");

            return Ok(row);
        }
        catch (SqlException ex) when (ex.Number == 50010)
        {
            return BadRequest("Decision must be Approve or Reject.");
        }
        catch (SqlException ex) when (ex.Number == 50011)
        {
            return NotFound("Request not found.");
        }
        catch (SqlException ex) when (ex.Number == 50012)
        {
            return BadRequest("Only Pending requests can be decided.");
        }
        catch (SqlException ex) when (ex.Number == 50013)
        {
            return BadRequest("CalculatedAmount is missing. Run preview first.");
        }
        catch (SqlException ex) when (ex.Number == 50014)
        {
            return BadRequest("ApproveAmount cannot be negative.");
        }
        catch (SqlException ex) when (ex.Number == 50015)
        {
            return Conflict("An approved request already exists for this citizen and tax year.");
        }
        catch (SqlException ex) when (ex.Number == 50016)
        {
            return Conflict("Monthly budget row is missing for current month.");
        }
        catch (SqlException ex) when (ex.Number == 50017)
        {
            return Conflict("Insufficient monthly budget available for approval.");
        }
        catch (SqlException ex) when (ex.Number == 50018)
        {
            return Conflict("Request status changed during decision. Please refresh and try again.");
        }
    }
}