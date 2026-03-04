USE RefundSystemDb;
GO

DECLARE @CitizenId INT;

SELECT @CitizenId = CitizenId
FROM dbo.Citizens
WHERE NationalId = N'123456789';

IF @CitizenId IS NULL
BEGIN
    INSERT INTO dbo.Citizens (NationalId, FullName)
    VALUES (N'123456789', N'Shulamit Test');

    SET @CitizenId = SCOPE_IDENTITY();
END

IF NOT EXISTS (
    SELECT 1 FROM dbo.MonthlyIncome WHERE CitizenId=@CitizenId AND TaxYear=2025
)
BEGIN
    INSERT INTO dbo.MonthlyIncome (CitizenId, TaxYear, TaxMonth, Amount)
    VALUES
    (@CitizenId, 2025, 1, 6000),
    (@CitizenId, 2025, 2, 7000),
    (@CitizenId, 2025, 3, 6500),
    (@CitizenId, 2025, 4, 7200),
    (@CitizenId, 2025, 5, 6800),
    (@CitizenId, 2025, 6, 7100),
    (@CitizenId, 2025, 7, 6900),
    (@CitizenId, 2025, 8, 7050);
END
GO

-- Budget current month
DECLARE @ThisMonth DATE = DATEFROMPARTS(YEAR(SYSUTCDATETIME()), MONTH(SYSUTCDATETIME()), 1);

IF NOT EXISTS (SELECT 1 FROM dbo.MonthlyBudget WHERE BudgetMonth=@ThisMonth)
BEGIN
    INSERT INTO dbo.MonthlyBudget (BudgetMonth, TotalAmount, UsedAmount)
    VALUES (@ThisMonth, 50000, 0);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM dbo.RefundRequests
    WHERE CitizenId=@CitizenId AND TaxYear=2025 AND Status='Pending'
)
BEGIN
    INSERT INTO dbo.RefundRequests (CitizenId, TaxYear, Status)
    VALUES (@CitizenId, 2025, 'Pending');
END
GO