USE RefundSystemDb;
GO

-- 1) בדיקת כפילויות Pending
SELECT CitizenId, TaxYear, COUNT(*) AS Cnt
FROM dbo.RefundRequests
WHERE Status='Pending'
GROUP BY CitizenId, TaxYear
HAVING COUNT(*) > 1;
GO

-- 2) בדיקת כפילויות Approved
SELECT CitizenId, TaxYear, COUNT(*) AS Cnt
FROM dbo.RefundRequests
WHERE Status='Approved'
GROUP BY CitizenId, TaxYear
HAVING COUNT(*) > 1;
GO

-- 3) האם האינדקסים קיימים
SELECT name
FROM sys.indexes
WHERE name IN (
  'UX_RefundRequests_Citizen_TaxYear_Pending',
  'UX_RefundRequests_Citizen_TaxYear_Approved',
  'UX_Citizens_NationalId',
  'UX_MonthlyIncome_Citizen_Year_Month'
);
GO

-- 4) בדיקת תקציב לחודש הנוכחי
DECLARE @ThisMonth DATE = DATEFROMPARTS(YEAR(SYSUTCDATETIME()), MONTH(SYSUTCDATETIME()), 1);
SELECT BudgetMonth, TotalAmount, UsedAmount, (TotalAmount-UsedAmount) AS Available
FROM dbo.MonthlyBudget
WHERE BudgetMonth=@ThisMonth;
GO

-- 5) בדיקה מה יש לאזרח הדוגמה
SELECT c.FullName, c.NationalId, r.*
FROM dbo.Citizens c
LEFT JOIN dbo.RefundRequests r ON r.CitizenId = c.CitizenId
WHERE c.NationalId = N'123456789'
ORDER BY r.CreatedAt DESC;
GO
