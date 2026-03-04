USE RefundSystemDb;
GO

CREATE OR ALTER PROCEDURE dbo.sp_Refund_CalcPreview
    @RequestId INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE
        @CitizenId INT,
        @TaxYear INT,
        @Status NVARCHAR(20),
        @MonthsCount INT,
        @AvgIncome DECIMAL(18,2),
        @CalculatedAmount DECIMAL(18,2),
        @BudgetMonth DATE,
        @TotalBudget DECIMAL(18,2),
        @UsedBudget DECIMAL(18,2),
        @BudgetAvailable DECIMAL(18,2);

    SELECT
        @CitizenId = CitizenId,
        @TaxYear   = TaxYear,
        @Status    = Status
    FROM dbo.RefundRequests
    WHERE RequestId = @RequestId;

    IF @CitizenId IS NULL
        THROW 50001, 'Request not found.', 1;

    IF @Status <> 'Pending'
        THROW 50002, 'Only Pending requests can be calculated.', 1;

    IF EXISTS (
        SELECT 1
        FROM dbo.RefundRequests
        WHERE CitizenId = @CitizenId
          AND TaxYear = @TaxYear
          AND Status = 'Approved'
          AND RequestId <> @RequestId
    )
        THROW 50003, 'An approved request already exists for this citizen and tax year.', 1;

    SELECT
        @MonthsCount = COUNT(*),
        @AvgIncome = AVG(CAST(Amount AS DECIMAL(18,2)))
    FROM dbo.MonthlyIncome
    WHERE CitizenId = @CitizenId
      AND TaxYear = @TaxYear;

    IF @MonthsCount < 6
        THROW 50004, 'At least 6 months of income are required for the requested tax year.', 1;

    SET @CalculatedAmount = dbo.fn_CalcRefundAmount(@AvgIncome);

    UPDATE dbo.RefundRequests
    SET CalculatedAmount = @CalculatedAmount
    WHERE RequestId = @RequestId;

    SET @BudgetMonth = DATEFROMPARTS(YEAR(SYSUTCDATETIME()), MONTH(SYSUTCDATETIME()), 1);

    SELECT
        @TotalBudget = TotalAmount,
        @UsedBudget  = UsedAmount
    FROM dbo.MonthlyBudget
    WHERE BudgetMonth = @BudgetMonth;

    IF @TotalBudget IS NULL
        THROW 50005, 'Monthly budget row is missing for current month.', 1;

    SET @BudgetAvailable = @TotalBudget - @UsedBudget;

    SELECT
        @RequestId        AS RequestId,
        @CitizenId        AS CitizenId,
        @TaxYear          AS TaxYear,
        @MonthsCount      AS IncomeMonthsCount,
        @AvgIncome        AS AvgIncome,
        @CalculatedAmount AS CalculatedAmount,
        @BudgetMonth      AS BudgetMonth,
        @TotalBudget      AS BudgetTotal,
        @UsedBudget       AS BudgetUsed,
        @BudgetAvailable  AS BudgetAvailable;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_Refund_Decide
    @RequestId INT,
    @Decision NVARCHAR(10),              -- 'Approve' / 'Reject'
    @ApproveAmount DECIMAL(18,2) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE
        @CitizenId INT,
        @TaxYear INT,
        @Status NVARCHAR(20),
        @CalcAmount DECIMAL(18,2),
        @FinalApproveAmount DECIMAL(18,2),
        @BudgetMonth DATE,
        @TotalBudget DECIMAL(18,2),
        @UsedBudget DECIMAL(18,2),
        @Available DECIMAL(18,2);

    IF @Decision NOT IN ('Approve','Reject')
        THROW 50010, 'Decision must be Approve or Reject.', 1;

    SET @BudgetMonth = DATEFROMPARTS(YEAR(SYSUTCDATETIME()), MONTH(SYSUTCDATETIME()), 1);

    BEGIN TRAN;

    BEGIN TRY
        SELECT
            @CitizenId = CitizenId,
            @TaxYear = TaxYear,
            @Status = Status,
            @CalcAmount = CalculatedAmount
        FROM dbo.RefundRequests WITH (UPDLOCK, HOLDLOCK)
        WHERE RequestId = @RequestId;

        IF @CitizenId IS NULL
            THROW 50011, 'Request not found.', 1;

        IF @Status <> 'Pending'
            THROW 50012, 'Only Pending requests can be decided.', 1;

        IF @Decision = 'Reject'
        BEGIN
            UPDATE dbo.RefundRequests
            SET Status = 'Rejected',
                ApprovedAmount = NULL,
                DecidedAt = SYSUTCDATETIME()
            WHERE RequestId = @RequestId
              AND Status = 'Pending';

            IF @@ROWCOUNT = 0
                THROW 50018, 'Request status changed during decision.', 1;

            COMMIT;

            SELECT
                'Rejected' AS Result,
                @RequestId AS RequestId,
                CAST(NULL AS DECIMAL(18,2)) AS ApprovedAmount,
                CAST(NULL AS DATE) AS BudgetMonth,
                CAST(NULL AS DECIMAL(18,2)) AS BudgetAvailableAfter;

            RETURN;
        END

        IF @CalcAmount IS NULL
            THROW 50013, 'CalculatedAmount is NULL. Run sp_Refund_CalcPreview first.', 1;

        SET @FinalApproveAmount = ISNULL(@ApproveAmount, @CalcAmount);

        IF @FinalApproveAmount < 0
            THROW 50014, 'ApproveAmount cannot be negative.', 1;

        -- נועלים גם את שורת התקציב
        SELECT
            @TotalBudget = TotalAmount,
            @UsedBudget = UsedAmount
        FROM dbo.MonthlyBudget WITH (UPDLOCK, HOLDLOCK)
        WHERE BudgetMonth = @BudgetMonth;

        IF @TotalBudget IS NULL
            THROW 50016, 'Monthly budget row is missing for current month.', 1;

        SET @Available = @TotalBudget - @UsedBudget;

        IF @FinalApproveAmount > @Available
            THROW 50017, 'Insufficient monthly budget available for approval.', 1;

        UPDATE dbo.MonthlyBudget
        SET UsedAmount = UsedAmount + @FinalApproveAmount,
            UpdatedAt = SYSUTCDATETIME()
        WHERE BudgetMonth = @BudgetMonth;

        UPDATE dbo.RefundRequests
        SET Status = 'Approved',
            ApprovedAmount = @FinalApproveAmount,
            DecidedAt = SYSUTCDATETIME()
        WHERE RequestId = @RequestId
          AND Status = 'Pending';

        IF @@ROWCOUNT = 0
            THROW 50018, 'Request status changed during decision.', 1;

        COMMIT;

        SELECT
            'Approved' AS Result,
            @RequestId AS RequestId,
            @FinalApproveAmount AS ApprovedAmount,
            @BudgetMonth AS BudgetMonth,
            (@TotalBudget - (@UsedBudget + @FinalApproveAmount)) AS BudgetAvailableAfter;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK;
        THROW;
    END CATCH
END
GO
/* ============================================================
   sp_Refund_CreateRequest
   - Citizen submits request for tax year
   - Enforces "one request per year" (any status)
   - Creates Pending request
   ============================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_Refund_CreateRequest
    @NationalId NVARCHAR(20),
    @TaxYear INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @CitizenId INT;

    IF @TaxYear NOT BETWEEN 1900 AND 2100
        THROW 50020, 'Invalid tax year.', 1;

    SELECT @CitizenId = CitizenId
    FROM dbo.Citizens
    WHERE NationalId = @NationalId;

    IF @CitizenId IS NULL
        THROW 50021, 'Citizen not found.', 1;

    IF EXISTS (
        SELECT 1
        FROM dbo.RefundRequests
        WHERE CitizenId = @CitizenId
          AND TaxYear = @TaxYear
    )
        THROW 50022, 'A request already exists for this citizen and tax year.', 1;

    INSERT INTO dbo.RefundRequests (CitizenId, TaxYear, Status)
    VALUES (@CitizenId, @TaxYear, 'Pending');

    SELECT
    CAST(SCOPE_IDENTITY() AS INT) AS RequestId,
    @CitizenId AS CitizenId,
    @TaxYear AS TaxYear,
    'Pending' AS Status;;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_Refund_RegisterCitizenAndSubmit
    @NationalId NVARCHAR(20),
    @FullName NVARCHAR(200),
    @TaxYear INT,
    @Incomes dbo.MonthlyIncomeInputType READONLY
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @CitizenId INT;

    IF @NationalId IS NULL OR LTRIM(RTRIM(@NationalId)) = ''
        THROW 50030, 'National ID is required.', 1;

    IF @FullName IS NULL OR LTRIM(RTRIM(@FullName)) = ''
        THROW 50031, 'Full name is required.', 1;

    IF @TaxYear NOT BETWEEN 1900 AND 2100
        THROW 50020, 'Invalid tax year.', 1;

    IF EXISTS (
        SELECT 1
        FROM @Incomes
        WHERE TaxMonth NOT BETWEEN 1 AND 12
           OR Amount < 0
    )
        THROW 50032, 'Income rows contain invalid month or amount.', 1;

    IF (SELECT COUNT(*) FROM @Incomes) < 6
        THROW 50033, 'At least 6 monthly incomes are required.', 1;

    IF EXISTS (
        SELECT TaxMonth
        FROM @Incomes
        GROUP BY TaxMonth
        HAVING COUNT(*) > 1
    )
        THROW 50034, 'Duplicate months are not allowed.', 1;

    BEGIN TRAN;

    BEGIN TRY
        -- נועלים/מוצאים אזרח
        SELECT @CitizenId = CitizenId
        FROM dbo.Citizens WITH (UPDLOCK, HOLDLOCK)
        WHERE NationalId = @NationalId;

        IF @CitizenId IS NULL
        BEGIN
            INSERT INTO dbo.Citizens (NationalId, FullName)
            VALUES (@NationalId, @FullName);

            SET @CitizenId = CAST(SCOPE_IDENTITY() AS INT);
        END
        ELSE
        BEGIN
            UPDATE dbo.Citizens
            SET FullName = @FullName
            WHERE CitizenId = @CitizenId
              AND FullName <> @FullName;
        END

        IF EXISTS (
            SELECT 1
            FROM dbo.RefundRequests WITH (UPDLOCK, HOLDLOCK)
            WHERE CitizenId = @CitizenId
              AND TaxYear = @TaxYear
        )
            THROW 50022, 'A request already exists for this citizen and tax year.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.MonthlyIncome mi
            JOIN @Incomes i ON i.TaxMonth = mi.TaxMonth
            WHERE mi.CitizenId = @CitizenId
              AND mi.TaxYear = @TaxYear
        )
            THROW 50035, 'Income already exists for one or more months.', 1;

        INSERT INTO dbo.MonthlyIncome (CitizenId, TaxYear, TaxMonth, Amount)
        SELECT
            @CitizenId,
            @TaxYear,
            TaxMonth,
            Amount
        FROM @Incomes;

        INSERT INTO dbo.RefundRequests (CitizenId, TaxYear, Status)
        VALUES (@CitizenId, @TaxYear, 'Pending');

        DECLARE @RequestId INT = CAST(SCOPE_IDENTITY() AS INT);

        COMMIT;

        SELECT
            @CitizenId AS CitizenId,
            @RequestId AS RequestId,
            @NationalId AS NationalId,
            @FullName AS FullName,
            @TaxYear AS TaxYear,
            'Pending' AS Status;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK;
        THROW;
    END CATCH
END
GO

