USE RefundSystemDb;
GO

CREATE OR ALTER FUNCTION dbo.fn_CalcRefundAmount(@AvgIncome DECIMAL(18,2))
RETURNS DECIMAL(18,2)
AS
BEGIN
    DECLARE @r DECIMAL(18,2) = 0;

    IF @AvgIncome IS NULL OR @AvgIncome <= 0
        RETURN 0;

    -- מעל 9,000 אין החזר
    IF @AvgIncome > 9000
        RETURN 0;

    -- עד 5,000 => 15%
    SET @r += (CASE WHEN @AvgIncome >= 5000 THEN 5000 ELSE @AvgIncome END) * 0.15;

    -- 5,000..8,000 => 10% על החלק שמעל 5,000
    IF @AvgIncome > 5000
        SET @r += (CASE WHEN @AvgIncome >= 8000 THEN 8000 ELSE @AvgIncome END - 5000) * 0.10;

    -- 8,000..9,000 => 5% על החלק שמעל 8,000
    IF @AvgIncome > 8000
        SET @r += (CASE WHEN @AvgIncome >= 9000 THEN 9000 ELSE @AvgIncome END - 8000) * 0.05;

    RETURN ROUND(@r, 2);
END
GO
