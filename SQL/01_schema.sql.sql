USE RefundSystemDb;
GO

-- Citizens
IF OBJECT_ID('dbo.Citizens','U') IS NULL
BEGIN
    CREATE TABLE dbo.Citizens
    (
        CitizenId  INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Citizens PRIMARY KEY,
        NationalId NVARCHAR(20) NOT NULL,
        FullName   NVARCHAR(200) NOT NULL,
        CreatedAt  DATETIME2(3) NOT NULL CONSTRAINT DF_Citizens_CreatedAt DEFAULT SYSUTCDATETIME()
    );

    CREATE UNIQUE INDEX UX_Citizens_NationalId ON dbo.Citizens (NationalId);
END
GO

-- MonthlyIncome
IF OBJECT_ID('dbo.MonthlyIncome','U') IS NULL
BEGIN
    CREATE TABLE dbo.MonthlyIncome
    (
        MonthlyIncomeId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_MonthlyIncome PRIMARY KEY,
        CitizenId       INT NOT NULL,
        TaxYear         INT NOT NULL,
        TaxMonth        INT NOT NULL,
        Amount          DECIMAL(18,2) NOT NULL,
        CreatedAt       DATETIME2(3) NOT NULL CONSTRAINT DF_MonthlyIncome_CreatedAt DEFAULT SYSUTCDATETIME(),

        CONSTRAINT FK_MonthlyIncome_Citizens
            FOREIGN KEY (CitizenId) REFERENCES dbo.Citizens(CitizenId),

        CONSTRAINT CK_MonthlyIncome_TaxMonth CHECK (TaxMonth BETWEEN 1 AND 12),
        CONSTRAINT CK_MonthlyIncome_TaxYear CHECK (TaxYear BETWEEN 1900 AND 2100),
        CONSTRAINT CK_MonthlyIncome_Amount CHECK (Amount >= 0)
    );

    CREATE UNIQUE INDEX UX_MonthlyIncome_Citizen_Year_Month
    ON dbo.MonthlyIncome(CitizenId, TaxYear, TaxMonth);
END
GO

-- MonthlyBudget
IF OBJECT_ID('dbo.MonthlyBudget','U') IS NULL
BEGIN
    CREATE TABLE dbo.MonthlyBudget
    (
        BudgetMonth DATE NOT NULL CONSTRAINT PK_MonthlyBudget PRIMARY KEY,
        TotalAmount DECIMAL(18,2) NOT NULL,
        UsedAmount  DECIMAL(18,2) NOT NULL CONSTRAINT DF_MonthlyBudget_Used DEFAULT 0,
        UpdatedAt   DATETIME2(3) NOT NULL CONSTRAINT DF_MonthlyBudget_UpdatedAt DEFAULT SYSUTCDATETIME(),

        CONSTRAINT CK_MonthlyBudget_Total CHECK (TotalAmount >= 0),
        CONSTRAINT CK_MonthlyBudget_Used CHECK (UsedAmount >= 0)
    );
END
GO

-- RefundRequests
IF OBJECT_ID('dbo.RefundRequests','U') IS NULL
BEGIN
    CREATE TABLE dbo.RefundRequests
    (
        RequestId         INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_RefundRequests PRIMARY KEY,
        CitizenId         INT NOT NULL,
        TaxYear           INT NOT NULL,
        Status            NVARCHAR(20) NOT NULL, -- Pending / Approved / Rejected
        CalculatedAmount  DECIMAL(18,2) NULL,
        ApprovedAmount    DECIMAL(18,2) NULL,
        CreatedAt         DATETIME2(3) NOT NULL CONSTRAINT DF_RefundRequests_CreatedAt DEFAULT SYSUTCDATETIME(),
        DecidedAt         DATETIME2(3) NULL,

        CONSTRAINT FK_RefundRequests_Citizens
            FOREIGN KEY (CitizenId) REFERENCES dbo.Citizens(CitizenId),

        CONSTRAINT CK_RefundRequests_TaxYear CHECK (TaxYear BETWEEN 1900 AND 2100),
        CONSTRAINT CK_RefundRequests_Status CHECK (Status IN ('Pending','Approved','Rejected')),
        CONSTRAINT CK_RefundRequests_Amounts CHECK (
            (CalculatedAmount IS NULL OR CalculatedAmount >= 0) AND
            (ApprovedAmount IS NULL OR ApprovedAmount >= 0)
        )
    );

    CREATE INDEX IX_RefundRequests_Citizen_CreatedAt
    ON dbo.RefundRequests(CitizenId, CreatedAt DESC);
END
GO

-- TVP for monthly incomes
IF TYPE_ID(N'dbo.MonthlyIncomeInputType') IS NULL
BEGIN
    CREATE TYPE dbo.MonthlyIncomeInputType AS TABLE
    (
        TaxMonth INT NOT NULL,
        Amount DECIMAL(18,2) NOT NULL
    );
END
GO