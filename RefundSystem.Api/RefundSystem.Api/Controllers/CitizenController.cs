using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using RefundSystem.Api.Data;
using RefundSystem.Api.Data.Entities;
using RefundSystem.Api.Dtos;
using RefundSystem.Api.SpModels;

namespace RefundSystem.Api.Controllers;

[ApiController]
[Route("api/citizen")]
public class CitizenController : ControllerBase
{
    private readonly RefundDbContext _db;
    public CitizenController(RefundDbContext db) => _db = db;

    [HttpGet("{nationalId}")]
    public async Task<IActionResult> GetCitizen(string nationalId)
    {
        var citizen = await _db.Citizens
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.NationalId == nationalId);

        if (citizen is null)
            return NotFound("Citizen not found.");

        var requests = await _db.RefundRequests
            .AsNoTracking()
            .Where(r => r.CitizenId == citizen.CitizenId)
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.RequestId)
            .Select(r => new CitizenViewDto.RequestDto
            {
                RequestId = r.RequestId,
                TaxYear = r.TaxYear,
                Status = r.Status,
                CalculatedAmount = r.CalculatedAmount,
                ApprovedAmount = r.ApprovedAmount,
                CreatedAt = r.CreatedAt,
                DecidedAt = r.DecidedAt
            })
            .ToListAsync();

        var dto = new CitizenViewDto
        {
            NationalId = citizen.NationalId,
            FullName = citizen.FullName,
            LatestRequest = requests.FirstOrDefault(),
            History = requests
        };

        return Ok(dto);
    }

    [HttpPost("requests")]
    public async Task<IActionResult> CreateRequest([FromBody] CreateRefundRequestDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.NationalId))
            return BadRequest("NationalId is required.");

        if (dto.TaxYear < 1900 || dto.TaxYear > 2100)
            return BadRequest("Invalid tax year.");

        try
        {
            var rows = await _db.CreateRequestRows
                .FromSqlInterpolated(
                    $"EXEC dbo.sp_Refund_CreateRequest @NationalId={dto.NationalId}, @TaxYear={dto.TaxYear}")
                .AsNoTracking()
                .ToListAsync();

            var row = rows.FirstOrDefault();
            if (row is null)
                return StatusCode(500, "Failed to create request.");

            return Ok(row);
        }
        catch (SqlException ex) when (ex.Number == 50021)
        {
            return NotFound("Citizen not found.");
        }
        catch (SqlException ex) when (ex.Number == 50022)
        {
            return Conflict("A request already exists for this citizen and tax year.");
        }
        catch (SqlException ex) when (ex.Number == 50020)
        {
            return BadRequest("Invalid tax year.");
        }
    }

    [HttpPost("register-and-submit")]
    public async Task<IActionResult> RegisterAndSubmit([FromBody] RegisterCitizenAndSubmitDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.NationalId))
            return BadRequest("National ID is required.");

        if (!System.Text.RegularExpressions.Regex.IsMatch(dto.NationalId, @"^\d{9}$"))
            return BadRequest("National ID must be exactly 9 digits.");

        if (string.IsNullOrWhiteSpace(dto.FullName))
            return BadRequest("Full name is required.");

        if (dto.TaxYear < 1900 || dto.TaxYear > 2100)
            return BadRequest("Invalid tax year.");

        if (dto.MonthlyIncomes is null || dto.MonthlyIncomes.Count < 6)
            return BadRequest("At least 6 monthly incomes are required.");

        if (dto.MonthlyIncomes.Any(x => x.TaxMonth < 1 || x.TaxMonth > 12))
            return BadRequest("TaxMonth must be between 1 and 12.");

        if (dto.MonthlyIncomes.Any(x => x.Amount < 0))
            return BadRequest("Income amount cannot be negative.");

        var duplicateMonths = dto.MonthlyIncomes
            .GroupBy(x => x.TaxMonth)
            .Where(g => g.Count() > 1)
            .Select(g => g.Key)
            .ToList();

        if (duplicateMonths.Any())
            return BadRequest($"Duplicate months are not allowed: {string.Join(", ", duplicateMonths)}");

        var incomesTable = new System.Data.DataTable();
        incomesTable.Columns.Add("TaxMonth", typeof(int));
        incomesTable.Columns.Add("Amount", typeof(decimal));

        foreach (var income in dto.MonthlyIncomes)
        {
            incomesTable.Rows.Add(income.TaxMonth, income.Amount);
        }

        var nationalIdParam = new SqlParameter("@NationalId", dto.NationalId);
        var fullNameParam = new SqlParameter("@FullName", dto.FullName.Trim());
        var taxYearParam = new SqlParameter("@TaxYear", dto.TaxYear);

        var incomesParam = new SqlParameter("@Incomes", incomesTable)
        {
            SqlDbType = System.Data.SqlDbType.Structured,
            TypeName = "dbo.MonthlyIncomeInputType"
        };

        try
        {
            var rows = await _db.RegisterCitizenAndSubmitRows
                .FromSqlRaw(
                    "EXEC dbo.sp_Refund_RegisterCitizenAndSubmit @NationalId, @FullName, @TaxYear, @Incomes",
                    nationalIdParam, fullNameParam, taxYearParam, incomesParam)
                .AsNoTracking()
                .ToListAsync();

            var row = rows.FirstOrDefault();
            if (row is null)
                return StatusCode(500, "Failed to register citizen and submit request.");

            return Ok(new RegisterCitizenAndSubmitResultDto
            {
                CitizenId = row.CitizenId,
                RequestId = row.RequestId,
                NationalId = row.NationalId,
                FullName = row.FullName,
                TaxYear = row.TaxYear,
                Status = row.Status
            });
        }
        catch (SqlException ex) when (ex.Number == 50020)
        {
            return BadRequest("Invalid tax year.");
        }
        catch (SqlException ex) when (ex.Number == 50022)
        {
            return Conflict("A request already exists for this citizen and tax year.");
        }
        catch (SqlException ex) when (ex.Number == 50030)
        {
            return BadRequest("National ID is required.");
        }
        catch (SqlException ex) when (ex.Number == 50031)
        {
            return BadRequest("Full name is required.");
        }
        catch (SqlException ex) when (ex.Number == 50032)
        {
            return BadRequest("Income rows contain invalid month or amount.");
        }
        catch (SqlException ex) when (ex.Number == 50033)
        {
            return BadRequest("At least 6 monthly incomes are required.");
        }
        catch (SqlException ex) when (ex.Number == 50034)
        {
            return BadRequest("Duplicate months are not allowed.");
        }
        catch (SqlException ex) when (ex.Number == 50035)
        {
            return Conflict("Income already exists for one or more months.");
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException sqlEx)
        {
            if (sqlEx.Number == 2601 || sqlEx.Number == 2627)
                return Conflict("A duplicate record already exists.");

            return Conflict("Database constraint violation.");
        }
    }
}