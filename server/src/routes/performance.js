export function modulePerformance(
  estimatedHours,
  actualHours
) {
  const estimate = Number(estimatedHours);
  const actual = Number(actualHours);

  if (
    !Number.isFinite(estimate) ||
    estimate <= 0
  ) {
    throw new Error(
      "Module estimation must be greater than zero."
    );
  }

  if (
    !Number.isFinite(actual) ||
    actual <= 0
  ) {
    throw new Error(
      "A completed module must have actual working hours greater than zero."
    );
  }

  return Number(
    (
      ((estimate - actual) / estimate) *
      100
    ).toFixed(2)
  );
}

export function aggregatePerformance(
  completedModules = []
) {
  const valid = completedModules.filter(
    (item) =>
      String(item.status || "Complete").toLowerCase() === "complete" &&
      Number(item.estimated_hours) > 0 &&
      Number(item.actual_hours) > 0
  );

  const estimated = valid.reduce(
    (sum, item) =>
      sum + Number(item.estimated_hours),
    0
  );

  const actual = valid.reduce(
    (sum, item) =>
      sum + Number(item.actual_hours),
    0
  );

  const performance =
    estimated > 0
      ? Number(
          (
            ((estimated - actual) / estimated) *
            100
          ).toFixed(2)
        )
      : null;

  return {
    completed_modules: valid.length,

    total_estimated_hours: Number(
      estimated.toFixed(4)
    ),

    total_actual_hours: Number(
      actual.toFixed(4)
    ),

    performance,

    // Chart display is limited to -100% to +100%.
    // The raw performance value remains unchanged.
    chart_performance:
      performance === null
        ? null
        : Math.max(
            -100,
            Math.min(100, performance)
          ),
  };
}
