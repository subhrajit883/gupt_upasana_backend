export function isServicePackageActive(servicePackage, now = new Date()) {
  if (servicePackage.category !== "dynamic") return servicePackage.active;
  return Boolean(
    servicePackage.startDate &&
    servicePackage.endDate &&
    now >= servicePackage.startDate &&
    now <= servicePackage.endDate
  );
}

export function servicePackageAvailabilityFilter(now = new Date()) {
  return {
    $or: [
      { category: { $in: ["static", null] }, active: true },
      {
        category: "dynamic",
        startDate: { $lte: now },
        endDate: { $gte: now },
      },
    ],
  };
}
