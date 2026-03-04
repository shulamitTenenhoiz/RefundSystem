using Microsoft.EntityFrameworkCore;
using RefundSystem.Api.Data.Entities;
using RefundSystem.Api.SpModels;

namespace RefundSystem.Api.Data;

public class RefundDbContext : DbContext
{
    public RefundDbContext(DbContextOptions<RefundDbContext> options) : base(options) { }

    public DbSet<Citizen> Citizens => Set<Citizen>();
    public DbSet<MonthlyIncome> MonthlyIncome => Set<MonthlyIncome>();
    public DbSet<MonthlyBudget> MonthlyBudget => Set<MonthlyBudget>();
    public DbSet<RefundRequest> RefundRequests => Set<RefundRequest>();
    public DbSet<CalcPreviewRow> CalcPreviewRows => Set<CalcPreviewRow>();
    public DbSet<CreateRequestRow> CreateRequestRows => Set<CreateRequestRow>();
    public DbSet<DecideResultRow> DecideResultRows => Set<DecideResultRow>();
    public DbSet<RegisterCitizenAndSubmitRow> RegisterCitizenAndSubmitRows => Set<RegisterCitizenAndSubmitRow>();
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Citizen>(e =>
        {
            e.ToTable("Citizens", "dbo");
            e.HasKey(x => x.CitizenId);
            e.Property(x => x.NationalId).HasMaxLength(20);
            e.Property(x => x.FullName).HasMaxLength(200);
            e.Property(x => x.CreatedAt).ValueGeneratedOnAdd();
            e.HasIndex(x => x.NationalId).IsUnique();
        });

        modelBuilder.Entity<MonthlyIncome>(e =>
        {
            e.ToTable("MonthlyIncome", "dbo");
            e.HasKey(x => x.MonthlyIncomeId); 
            e.Property(x => x.Amount).HasPrecision(18, 2);
            e.Property(x => x.CreatedAt).ValueGeneratedOnAdd();
            e.HasIndex(x => new { x.CitizenId, x.TaxYear, x.TaxMonth }).IsUnique();

            e.HasOne(x => x.Citizen)
                .WithMany(c => c.MonthlyIncome)
                .HasForeignKey(x => x.CitizenId);
        });

        modelBuilder.Entity<RefundRequest>(e =>
        {
            e.ToTable("RefundRequests", "dbo");
            e.HasKey(x => x.RequestId);
            e.Property(x => x.CreatedAt).ValueGeneratedOnAdd();
            e.Property(x => x.CalculatedAmount).HasPrecision(18, 2);
            e.Property(x => x.ApprovedAmount).HasPrecision(18, 2);

            e.HasOne(x => x.Citizen)
                .WithMany(c => c.RefundRequests)
                .HasForeignKey(x => x.CitizenId);
        });

        modelBuilder.Entity<MonthlyBudget>(e =>
        {
            e.ToTable("MonthlyBudget", "dbo");
            e.HasKey(x => x.BudgetMonth);
            e.Property(x => x.TotalAmount).HasPrecision(18, 2);
            e.Property(x => x.UsedAmount).HasPrecision(18, 2);
        });

        modelBuilder.Entity<CalcPreviewRow>(e =>
        {
            e.HasNoKey();
            e.ToView(null);
        });

        modelBuilder.Entity<CreateRequestRow>(e =>
        {
            e.HasNoKey();
            e.ToView(null);
        });

        modelBuilder.Entity<DecideResultRow>(e =>
        {
            e.HasNoKey();
            e.ToView(null);
        });

        modelBuilder.Entity<RegisterCitizenAndSubmitRow>(e =>
        {
            e.HasNoKey();
            e.ToView(null);
        });
    }
}