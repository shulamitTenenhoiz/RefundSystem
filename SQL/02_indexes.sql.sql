USE RefundSystemDb;
GO

IF EXISTS (
    SELECT 1
    FROM dbo.RefundRequests
    GROUP BY CitizenId, TaxYear
    HAVING COUNT(*) > 1
)
BEGIN
    THROW 60001, 'Cannot create UX_RefundRequests_Citizen_TaxYear: duplicates exist for (CitizenId, TaxYear).', 1;
END
GO

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name='UX_RefundRequests_Citizen_TaxYear_Pending' AND object_id = OBJECT_ID('dbo.RefundRequests'))
BEGIN
    DROP INDEX UX_RefundRequests_Citizen_TaxYear_Pending ON dbo.RefundRequests;
END
GO

IF EXISTS (SELECT 1 FROM sys.indexes WHERE name='UX_RefundRequests_Citizen_TaxYear_Approved' AND object_id = OBJECT_ID('dbo.RefundRequests'))
BEGIN
    DROP INDEX UX_RefundRequests_Citizen_TaxYear_Approved ON dbo.RefundRequests;
END
GO

-- אינדקס ייחודי נכון לפי הדרישה: בקשה אחת לשנה לכל אזרח
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name='UX_RefundRequests_Citizen_TaxYear' AND object_id = OBJECT_ID('dbo.RefundRequests'))
BEGIN
    CREATE UNIQUE INDEX UX_RefundRequests_Citizen_TaxYear
    ON dbo.RefundRequests (CitizenId, TaxYear);
END
GO